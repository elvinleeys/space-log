'use server';

import { AI_KEY_LIMIT, type AiConnectKey } from '@space-log/shared';
import { generateAiKey } from '@/shared/api/aiKey';
import { createSessionClient } from '@/shared/api/supabase/server';

export type AiKeyItem = Pick<
  AiConnectKey,
  'key_id' | 'name' | 'created_at' | 'last_used_at'
>;

const COLS = 'key_id, name, created_at, last_used_at';
const NAME_MAX = 20;

/** 내 연결 키 목록 (새 키부터). 읽지 못하면 null */
export async function listAiKeys(): Promise<AiKeyItem[] | null> {
  const supabase = await createSessionClient();
  const { data, error } = await supabase
    .from('ai_connect_key')
    .select(COLS)
    .order('created_at', { ascending: false })
    .returns<AiKeyItem[]>();
  if (error) {
    console.error('[listAiKeys] 조회 실패:', error.message);
    return null;
  }
  return data ?? [];
}

/**
 * 연결 키 만들기 (AI 연결 1/4 '키 만들기'). 5개까지, 이름을 비우면 '연결 키 n'.
 * 원문 키는 이 응답에서 한 번만 돌려주고 DB에는 해시만 남긴다
 */
export async function createAiKey(
  rawName: unknown,
): Promise<
  { ok: true; key: string; item: AiKeyItem } | { ok: false; message: string }
> {
  const supabase = await createSessionClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, message: '다시 로그인해 주세요.' };
  const { count, error: countError } = await supabase
    .from('ai_connect_key')
    .select('key_id', { count: 'exact', head: true });
  if (countError) {
    console.error('[createAiKey] 개수 확인 실패:', countError.message);
    return {
      ok: false,
      message: '키를 만들지 못했어요. 잠시 후 다시 시도해 주세요.',
    };
  }
  const n = count ?? 0;
  if (n >= AI_KEY_LIMIT)
    return {
      ok: false,
      message: `키는 ${AI_KEY_LIMIT}개까지 만들 수 있어요. 쓰지 않는 키를 폐기한 뒤 만들어 주세요.`,
    };
  const name =
    (typeof rawName === 'string' ? rawName.trim().slice(0, NAME_MAX) : '') ||
    `연결 키 ${n + 1}`;
  const { plain, hash } = generateAiKey();
  const { data, error } = await supabase
    .from('ai_connect_key')
    .insert({ owner_id: auth.user.id, name, key_hash: hash })
    .select(COLS)
    .single<AiKeyItem>();
  if (error || !data) {
    console.error('[createAiKey] 저장 실패:', error?.message);
    return {
      ok: false,
      message: '키를 만들지 못했어요. 잠시 후 다시 시도해 주세요.',
    };
  }
  return { ok: true, key: plain, item: data };
}

/** 키 폐기: 행을 지운다. 그 키로 연결한 AI는 다음 요청부터 바로 거절된다 */
export async function revokeAiKey(id: unknown): Promise<boolean> {
  if (typeof id !== 'string') return false;
  const supabase = await createSessionClient();
  const { error } = await supabase
    .from('ai_connect_key')
    .delete()
    .eq('key_id', id);
  if (error) console.error('[revokeAiKey] 폐기 실패:', error.message);
  return !error;
}
