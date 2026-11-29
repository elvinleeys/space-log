import { validateCreateRecordRequest } from '@space-log/shared';
import { describe, expect, it } from 'vitest';
import {
  buildRequest,
  classifyLink,
  fileProblem,
  itemProblems,
  splitText,
  type Item,
} from './buildRequest';

const MB = 1024 * 1024;
const draft = (
  patch: { memo?: string; title?: string; items?: Item[] } = {},
) => ({
  title: '',
  memo: '',
  items: [],
  groupId: '',
  ...patch,
});
const file = (name: string, size = 10): Item => ({
  kind: 'file',
  file: { name, size },
});
const ok = (req: unknown) => validateCreateRecordRequest(req).ok;

describe('기록 넣기 요청 만들기', () => {
  it('비어 있으면 넣을 수 없다', () => {
    expect(buildRequest(draft({ memo: '   ' }))).toBeNull();
  });

  it('항목 없이 메모만 쓰면 memo (주소여도 메모)', () => {
    const req = buildRequest(draft({ memo: ' 생각 \n둘째 줄' }));
    expect(req).toMatchObject({
      record_type: 'memo',
      information_content: '생각 \n둘째 줄',
    });
    expect(ok(req)).toBe(true);
    expect(buildRequest(draft({ memo: 'https://a.com' }))?.record_type).toBe(
      'memo',
    );
  });

  it('파일만 있으면 file, 메모는 original_context', () => {
    const g = '0b6f3c1e-1c2d-4e5f-8a9b-0c1d2e3f4a5b';
    const req = buildRequest(
      draft({
        memo: '읽을 것',
        title: '자료',
        items: [file('a.PDF'), file('b.txt')],
      }),
    );
    expect(req).toMatchObject({
      record_type: 'file',
      title: '자료',
      original_context: '읽을 것',
      files: [
        { name: 'a.PDF', size: 10 },
        { name: 'b.txt', size: 10 },
      ],
    });
    expect(ok(req)).toBe(true);
    expect(
      buildRequest({ ...draft({ items: [file('a.md')] }), groupId: g }),
    ).toMatchObject({ group_id: g });
  });

  it('링크 하나면 url, 유튜브면 video', () => {
    const req = buildRequest(
      draft({
        memo: '나중에',
        items: [{ kind: 'link', url: 'https://a.com/x' }],
      }),
    );
    expect(req).toMatchObject({
      record_type: 'url',
      source_url: 'https://a.com/x',
      original_context: '나중에',
    });
    expect(ok(req)).toBe(true);
    expect(
      buildRequest(
        draft({
          items: [{ kind: 'link', url: 'https://m.youtube.com/watch?v=1' }],
        }),
      )?.record_type,
    ).toBe('video');
    expect(classifyLink('ftp://a.com')).toBeNull();
  });

  it('글 하나면 그 글이 본문인 memo', () => {
    const req = buildRequest(
      draft({
        memo: '왜 남김',
        items: [{ kind: 'text', text: '복사한 문장' }],
      }),
    );
    expect(req).toMatchObject({
      record_type: 'memo',
      information_content: '복사한 문장',
      original_context: '왜 남김',
    });
    expect(ok(req)).toBe(true);
  });

  it('붙여넣은 글은 링크와 나머지 글로 나뉜다', () => {
    expect(splitText('참고 https://a.com/x 그리고 https://b.com')).toEqual([
      { kind: 'link', url: 'https://a.com/x' },
      { kind: 'link', url: 'https://b.com' },
      { kind: 'text', text: '참고  그리고' },
    ]);
    expect(splitText('https://a.com')).toEqual([
      { kind: 'link', url: 'https://a.com' },
    ]);
    expect(splitText('그냥 글')).toEqual([{ kind: 'text', text: '그냥 글' }]);
  });

  it('섞이거나 링크·글이 여러 개면 그 항목에 이유를 보이고 막는다', () => {
    const mixed: Item[] = [
      file('a.txt'),
      { kind: 'link', url: 'https://a.com' },
    ];
    expect(itemProblems(mixed)).toEqual([null, '파일과 따로 넣어 주세요']);
    expect(buildRequest(draft({ items: mixed }))).toBeNull();
    const two: Item[] = [
      { kind: 'link', url: 'https://a.com' },
      { kind: 'text', text: '글' },
    ];
    expect(itemProblems(two)).toEqual([
      '링크·글은 하나씩 넣어 주세요',
      '링크·글은 하나씩 넣어 주세요',
    ]);
    expect(buildRequest(draft({ items: two }))).toBeNull();
  });

  it('형식·크기·개수·합계가 맞지 않는 파일이 있으면 막는다', () => {
    expect(fileProblem({ name: 'a.exe', size: 1 })).toBe(
      '지원하지 않는 형식이에요',
    );
    expect(fileProblem({ name: 'a.pdf', size: 11 * MB })).toBe('10MB를 넘어요');
    expect(buildRequest(draft({ items: [file('a.exe')] }))).toBeNull();
    const many = Array.from({ length: 11 }, (_, i) => file(`${i}.txt`));
    expect(buildRequest(draft({ items: many }))).toBeNull();
    const big = Array.from({ length: 6 }, (_, i) => file(`${i}.pdf`, 9 * MB));
    expect(buildRequest(draft({ items: big }))).toBeNull();
  });
});
