import 'server-only';
import { AI_KEY_HEADER } from '@space-log/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import { hashAiKey, looksLikeAiKey } from '@/shared/api/aiKey';
import { createAdminClient } from '@/shared/api/supabase/server';

/**
 * 요청에서 연결 키 꺼내기. Claude 커넥터에 넣는 방식이 사람마다 달라 너그럽게 읽는다:
 * - `x-api-key: sl_…` (기본) / `Authorization: Bearer sl_…`
 * - 값 칸에 `x-api-key: sl_…` 한 줄을 통째로 붙여 넣은 경우·따옴표·'Bearer '가 붙은 경우는 떼고 읽는다
 * 키 모양(sl_ + 20자)이 아닌 값만 있으면 'invalid', 아무 값도 없으면 'missing'
 */
export function keyFromRequest(
  request: Request,
): { key: string } | { error: 'missing' | 'invalid' } {
  const raw = [
    request.headers.get(AI_KEY_HEADER),
    request.headers.get('authorization'),
  ].filter((v): v is string => !!v?.trim());
  if (!raw.length) return { error: 'missing' };
  for (const value of raw) {
    let v = value.trim().replace(/^["']|["']$/g, '');
    // 접두어가 여러 겹 붙어 와도 (예: 'Bearer x-api-key: sl_…') 모두 뗀다
    for (let i = 0; i < 3; i += 1)
      v = v
        .replace(/^x-api-key\s*:\s*/i, '')
        .replace(/^bearer\s+/i, '')
        .trim();
    if (looksLikeAiKey(v)) return { key: v };
  }
  return { error: 'invalid' };
}

/**
 * 연결 키 확인: 키를 해시로 찾아 주인을 돌려주고 마지막 사용 시각을 남긴다.
 * 키가 없으면 'missing', 모양이 다르거나 없는 키·폐기한 키(행이 지워짐)면 'invalid'
 */
export async function ownerOfKey(
  request: Request,
  db: SupabaseClient = createAdminClient(),
): Promise<{ ownerId: string } | { error: 'missing' | 'invalid' }> {
  const found = keyFromRequest(request);
  if ('error' in found) return found;
  const { data, error } = await db
    .from('ai_connect_key')
    .select('key_id, owner_id')
    .eq('key_hash', hashAiKey(found.key))
    .maybeSingle<{ key_id: string; owner_id: string }>();
  if (error) {
    console.error('[mcp] 키 조회 실패:', error.message);
    return { error: 'invalid' };
  }
  if (!data) return { error: 'invalid' };
  const { error: useError } = await db
    .from('ai_connect_key')
    .update({ last_used_at: new Date().toISOString() })
    .eq('key_id', data.key_id);
  if (useError) console.error('[mcp] 사용 시각 저장 실패:', useError.message);
  return { ownerId: data.owner_id };
}
