import {
  collectRecord,
  type ApiErrorBody,
  type CreateGroupResponse,
  type CreateRecordRequest,
  type ListGroupsResponse,
  type RecordStatus,
  type RecordStatusResponse,
} from '@space-log/shared';
import { accessToken, expireSession } from '../auth/token-store';
import { WEB_URL } from '../auth/web';
import { fetchTranscript } from './transcript';

/**
 * 기록을 실제 서버에 저장한다 (기록 생성 → 파일 업로드 → 업로드 완료 알림은 packages/shared의 collectRecord).
 * 웹 API에 CORS 설정이 없고 토큰이 main에만 있어서 화면(renderer)이 아니라 여기서 부른다.
 */
export async function saveRecord(
  request: CreateRecordRequest,
  files: Uint8Array[],
): Promise<{ recordId: string }> {
  const token = await accessToken();
  if (!token) throw new Error('로그인이 필요해요');
  // 영상 링크는 자막을 여기서 받아 함께 보낸다. 못 받으면 그냥 보낸다 (가공 서버가 링크만 저장)
  const transcript =
    request.record_type === 'video' && request.source_url
      ? await fetchTranscript(request.source_url)
      : null;
  const record = await collectRecord(
    transcript ? { ...request, transcript } : request,
    files.map((bytes) => new Blob([bytes as BlobPart])),
    { baseUrl: WEB_URL, accessToken: token },
  );
  return { recordId: record.record_id };
}

/** 토큰을 실어 웹 API를 부른다. 실패 응답이면 서버가 준 메시지로 던진다 */
async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await accessToken();
  if (!token) throw new Error('로그인이 필요해요');
  const res = await fetch(`${WEB_URL}${path}`, {
    ...init,
    headers: { ...init?.headers, Authorization: `Bearer ${token}` },
  });
  // 토큰이 남아 있어도 서버에서 로그인이 끊겼을 수 있다 (웹에서 로그아웃한 경우). 로그인 안내로 돌아간다
  if (res.status === 401) {
    expireSession();
    throw new Error('로그인이 필요해요');
  }
  const body = (await res.json().catch(() => null)) as T | ApiErrorBody | null;
  if (!res.ok || !body)
    throw new Error(
      (body as ApiErrorBody | null)?.error?.message ??
        '서버에 연결하지 못했어요',
    );
  return body as T;
}

export const listGroups = async () =>
  (await call<ListGroupsResponse>('/api/groups')).groups;

/** 화면에 보일 실패 메시지(같은 이름 등)는 던지지 않고 값으로 돌려준다: IPC를 건너면 오류 글자에 접두어가 붙는다 */
export async function createGroup(
  name: string,
): Promise<CreateGroupResponse | { error: string }> {
  try {
    return await call<CreateGroupResponse>('/api/groups', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export const getRecordStatus = async (
  recordId: string,
): Promise<RecordStatus> =>
  (
    await call<RecordStatusResponse>(
      `/api/records/${encodeURIComponent(recordId)}`,
    )
  ).record.status;
