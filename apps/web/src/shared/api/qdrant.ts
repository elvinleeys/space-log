// 웹 서버 코드 전용 Qdrant 연결 (키가 필요해 서버에서만, CLAUDE.md 데이터 원칙).
// 컬렉션·payload 규칙은 가공 서버(apps/worker/index/qdrant.py)와 같다: 컬렉션 하나(records), payload의 record_id·group_id
// 여기서는 기록 삭제·그룹 이동 때 벡터를 맞추는 일만 한다. 챗봇 검색은 이 위에 더한다
import 'server-only';
import { QdrantClient } from '@qdrant/js-client-rest';

/** 가공 서버 config.QDRANT_COLLECTION과 같은 이름 */
export const QDRANT_COLLECTION = 'records';

let client: QdrantClient | null | undefined;

/** QDRANT_URL이 없으면 null (로컬 개발에서 Qdrant 없이 띄울 때) */
function getClient(): QdrantClient | null {
  if (client !== undefined) return client;
  const url = process.env.QDRANT_URL;
  client = url
    ? new QdrantClient({ url, apiKey: process.env.QDRANT_API_KEY || undefined })
    : null;
  if (!client) console.warn('[qdrant] QDRANT_URL이 없어 벡터 정리를 건너뜀');
  return client;
}

const byRecords = (recordIds: string[]) => ({
  must: [{ key: 'record_id', match: { any: recordIds } }],
});

/** 가공 서버가 아직 컬렉션을 만들기 전이면(404) 지울 벡터도 없다 */
const isMissingCollection = (e: unknown) =>
  typeof e === 'object' && e !== null && 'status' in e && e.status === 404;

/** 기록들의 벡터(요약본·원문 조각)를 모두 지운다. 실패하면 throw (삭제 절차: 부르는 쪽이 deleting으로 남긴다) */
export async function deleteRecordVectors(recordIds: string[]): Promise<void> {
  const qdrant = getClient();
  if (!qdrant || recordIds.length === 0) return;
  try {
    await qdrant.delete(QDRANT_COLLECTION, {
      wait: true,
      filter: byRecords(recordIds),
    });
  } catch (e) {
    if (!isMissingCollection(e)) throw e;
  }
}

/** 기록 하나의 요약본 벡터(vector_kind summary)만 지운다. AI 분석 '지우기' (원문 조각 벡터는 남아 챗봇 검색은 계속된다) */
export async function deleteSummaryVectors(recordId: string): Promise<void> {
  const qdrant = getClient();
  if (!qdrant) return;
  try {
    await qdrant.delete(QDRANT_COLLECTION, {
      wait: true,
      filter: {
        must: [
          { key: 'record_id', match: { value: recordId } },
          { key: 'vector_kind', match: { value: 'summary' } },
        ],
      },
    });
  } catch (e) {
    if (!isMissingCollection(e)) throw e;
  }
}

/** '함께 볼 만한 기록' 유사도 기준과 개수 (명세: 0.8 이상 상위 3개, 2026-11-28 결정) */
export const RELATED_MIN_SCORE = 0.8;
export const RELATED_LIMIT = 3;

/**
 * 이 기록의 요약본 벡터와 비슷한 다른 기록의 record_id (유사도 높은 순).
 * 요약본 벡터는 AI 분석 때만 생긴다. 검색은 같은 사용자(user_id)의 요약본 벡터 안에서만 한다.
 * Qdrant가 없거나 실패하면 빈 목록 (상세는 그대로 연다). 부르는 쪽이 DB에서 다시 확인한다 (지운 기록 등)
 */
export async function findRelatedRecords(recordId: string): Promise<string[]> {
  const qdrant = getClient();
  if (!qdrant) return [];
  try {
    const { points } = await qdrant.scroll(QDRANT_COLLECTION, {
      filter: {
        must: [
          { key: 'record_id', match: { value: recordId } },
          { key: 'vector_kind', match: { value: 'summary' } },
        ],
      },
      limit: 1,
      with_vector: true,
      with_payload: ['user_id'],
    });
    const own = points[0];
    const userId = own?.payload?.user_id;
    if (!own || !Array.isArray(own.vector) || typeof userId !== 'string')
      return [];
    const { points: hits } = await qdrant.query(QDRANT_COLLECTION, {
      query: own.vector as number[],
      filter: {
        must: [
          { key: 'user_id', match: { value: userId } },
          { key: 'vector_kind', match: { value: 'summary' } },
        ],
        must_not: [{ key: 'record_id', match: { value: recordId } }],
      },
      score_threshold: RELATED_MIN_SCORE,
      limit: RELATED_LIMIT,
      with_payload: ['record_id'],
    });
    return hits
      .map((h) => h.payload?.record_id)
      .filter((id): id is string => typeof id === 'string');
  } catch (e) {
    if (!isMissingCollection(e))
      console.error('[qdrant] 함께 볼 만한 기록 검색 실패:', e);
    return [];
  }
}

/** 챗봇 검색: 한 번에 가져오는 벡터 수와 최소 유사도 (요약본·원문 조각 모두) */
export const CHAT_SEARCH_LIMIT = 24;
/**
 * shortcut: 0.35는 text-embedding-3-small에서 관련 없는 글(대략 0.1~0.25)을 거르는 어림값이다,
 * 실제 질문으로 '찾지 못했어요'가 잦거나 엉뚱한 기록이 잡히면 조정한다
 */
export const CHAT_MIN_SCORE = 0.35;

/**
 * 챗봇 질문 벡터로 이 사용자의 기록을 찾는다 (F9). user_id 필터 필수, 'AI 활용 꺼짐' 그룹은 group_id로 뺀다.
 * 같은 기록의 벡터 여러 개(원문 조각·요약본)는 가장 가까운 것 하나로 묶어 record_id를 가까운 순으로 돌려준다.
 * Qdrant가 없으면 빈 목록. 실패하면 throw (부르는 쪽이 오류 답을 보낸다)
 */
export async function searchRecords(
  vector: number[],
  userId: string,
  excludedGroupIds: string[],
): Promise<string[]> {
  const qdrant = getClient();
  if (!qdrant) return [];
  try {
    const { points } = await qdrant.query(QDRANT_COLLECTION, {
      query: vector,
      filter: {
        must: [{ key: 'user_id', match: { value: userId } }],
        ...(excludedGroupIds.length
          ? {
              must_not: [
                { key: 'group_id', match: { any: excludedGroupIds } },
              ],
            }
          : {}),
      },
      score_threshold: CHAT_MIN_SCORE,
      limit: CHAT_SEARCH_LIMIT,
      with_payload: ['record_id'],
    });
    const ids: string[] = [];
    for (const p of points) {
      const id = p.payload?.record_id;
      if (typeof id === 'string' && !ids.includes(id)) ids.push(id);
    }
    return ids;
  } catch (e) {
    if (isMissingCollection(e)) return [];
    throw e;
  }
}

/** 기록들의 벡터 group_id를 바꾼다 (그룹 이동). 챗봇·MCP 검색 제외가 group_id로 걸러지기 때문 */
export async function setRecordVectorsGroup(
  recordIds: string[],
  groupId: string,
): Promise<void> {
  const qdrant = getClient();
  if (!qdrant || recordIds.length === 0) return;
  try {
    await qdrant.setPayload(QDRANT_COLLECTION, {
      wait: true,
      payload: { group_id: groupId },
      filter: byRecords(recordIds),
    });
  } catch (e) {
    if (!isMissingCollection(e)) throw e;
  }
}
