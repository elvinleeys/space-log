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
