import { collectRecord, type CreateRecordRequest } from '@space-log/shared';
import { accessToken } from '../auth/token-store';
import { WEB_URL } from '../auth/web';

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
  const record = await collectRecord(
    request,
    files.map((bytes) => new Blob([bytes as BlobPart])),
    { baseUrl: WEB_URL, accessToken: token },
  );
  return { recordId: record.record_id };
}
