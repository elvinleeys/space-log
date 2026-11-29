import type { AddSeed } from '../model/addSeed';

/** 끌어다 놓거나 붙여넣은 글·주소 (파일이 아닐 때) */
export const textFromTransfer = (d: DataTransfer | null) =>
  (d?.getData('text/plain') || d?.getData('text/uri-list') || '').trim();

/** 파일이나 글을 담아 창을 연다. 넣을 게 없으면 null */
export function seedFromTransfer(d: DataTransfer | null): AddSeed | null {
  const files = [...(d?.files ?? [])];
  const text = files.length ? '' : textFromTransfer(d);
  return files.length || text ? { step: 'form', files, text } : null;
}
