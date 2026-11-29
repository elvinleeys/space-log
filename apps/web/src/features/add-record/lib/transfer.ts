/** 끌어다 놓거나 붙여넣은 글·주소 (파일이 아닐 때) */
export const textFromTransfer = (d: DataTransfer | null) =>
  (d?.getData('text/plain') || d?.getData('text/uri-list') || '').trim();

/** 파일 → 2단계, 글·주소 → 메모 칸에 담아 2단계. 넣을 게 없으면 null */
export function seedFromTransfer(d: DataTransfer | null) {
  const files = [...(d?.files ?? [])];
  if (files.length) return { step: 'form' as const, files, memo: '' };
  const memo = textFromTransfer(d);
  return memo ? { step: 'form' as const, files: [], memo } : null;
}
