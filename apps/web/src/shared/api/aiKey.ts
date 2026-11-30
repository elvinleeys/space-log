import 'server-only';
import { createHash, randomInt } from 'node:crypto';
import { AI_KEY_PREFIX } from '@space-log/shared';

const ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
/** 키 본문 길이 (이미지 'sl_7Qm2vR9cXk4TzB8nWp3L': 영문·숫자 20자, 약 119비트) */
const BODY = 20;

/** 연결 키 해시 (DB에는 이것만 둔다) */
export const hashAiKey = (plain: string) =>
  createHash('sha256').update(plain).digest('hex');

/** 새 연결 키: 원문은 화면에 한 번만 보여 주고, DB에는 해시만 저장한다 */
export function generateAiKey(): { plain: string; hash: string } {
  let body = '';
  for (let i = 0; i < BODY; i += 1)
    body += ALPHABET[randomInt(ALPHABET.length)];
  const plain = `${AI_KEY_PREFIX}${body}`;
  return { plain, hash: hashAiKey(plain) };
}

/** 모양이 맞는 키인지 (DB를 찾기 전에 거른다) */
export const looksLikeAiKey = (v: string) =>
  new RegExp(`^${AI_KEY_PREFIX}[A-Za-z0-9]{${BODY}}$`).test(v);
