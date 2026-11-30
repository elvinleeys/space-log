import 'server-only';
import { AI_KEY_HEADER } from '@space-log/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import { hashAiKey, looksLikeAiKey } from '@/shared/api/aiKey';
import { createAdminClient } from '@/shared/api/supabase/server';

/**
 * 연결 키 확인: 요청 헤더 x-api-key의 키를 해시로 찾아 주인을 돌려주고 마지막 사용 시각을 남긴다.
 * 없는 키·폐기한 키(행이 지워짐)·모양이 다른 값은 null (401)
 */
export async function ownerOfKey(
  request: Request,
  db: SupabaseClient = createAdminClient(),
): Promise<string | null> {
  const plain = request.headers.get(AI_KEY_HEADER)?.trim() ?? '';
  if (!looksLikeAiKey(plain)) return null;
  const { data, error } = await db
    .from('ai_connect_key')
    .select('key_id, owner_id')
    .eq('key_hash', hashAiKey(plain))
    .maybeSingle<{ key_id: string; owner_id: string }>();
  if (error) {
    console.error('[mcp] 키 조회 실패:', error.message);
    return null;
  }
  if (!data) return null;
  const { error: useError } = await db
    .from('ai_connect_key')
    .update({ last_used_at: new Date().toISOString() })
    .eq('key_id', data.key_id);
  if (useError) console.error('[mcp] 사용 시각 저장 실패:', useError.message);
  return data.owner_id;
}
