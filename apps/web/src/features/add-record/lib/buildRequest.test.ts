import { validateCreateRecordRequest } from '@space-log/shared';
import { describe, expect, it } from 'vitest';
import { buildRequest, classifyLink, fileProblem } from './buildRequest';

const MB = 1024 * 1024;
const draft = (patch = {}) => ({
  title: '',
  memo: '',
  files: [],
  groupId: '',
  ...patch,
});

describe('기록 넣기 요청 만들기', () => {
  it('비어 있으면 넣을 수 없다', () => {
    expect(buildRequest(draft({ memo: '   ' }))).toBeNull();
  });

  it('글만 쓰면 memo', () => {
    const req = buildRequest(draft({ memo: ' 생각 \n둘째 줄', title: ' ' }));
    expect(req).toEqual({
      collected_from: 'web',
      record_type: 'memo',
      information_content: '생각 \n둘째 줄',
      title: undefined,
      group_id: undefined,
    });
    expect(validateCreateRecordRequest(req).ok).toBe(true);
  });

  it('주소 하나면 url, 유튜브면 video', () => {
    expect(buildRequest(draft({ memo: 'https://a.com/x' }))).toMatchObject({
      record_type: 'url',
      source_url: 'https://a.com/x',
    });
    expect(
      buildRequest(draft({ memo: 'https://m.youtube.com/watch?v=1' })),
    ).toMatchObject({ record_type: 'video' });
    // 주소와 글이 함께 있으면 메모
    expect(classifyLink('https://a.com 참고')).toBeNull();
    expect(classifyLink('ftp://a.com')).toBeNull();
  });

  it('파일이 있으면 file, 메모는 original_context', () => {
    const g = '0b6f3c1e-1c2d-4e5f-8a9b-0c1d2e3f4a5b';
    const req = buildRequest(
      draft({
        memo: '읽을 것',
        title: '자료',
        groupId: g,
        files: [{ name: 'a.PDF', size: 10 }],
      }),
    );
    expect(req).toMatchObject({
      record_type: 'file',
      title: '자료',
      group_id: g,
      original_context: '읽을 것',
      files: [{ name: 'a.PDF', size: 10 }],
    });
    expect(validateCreateRecordRequest(req).ok).toBe(true);
  });

  it('형식·크기·개수·합계가 맞지 않는 파일이 있으면 막는다', () => {
    expect(fileProblem({ name: 'a.exe', size: 1 })).toBe(
      '지원하지 않는 형식이에요',
    );
    expect(fileProblem({ name: 'a.pdf', size: 11 * MB })).toBe('10MB를 넘어요');
    // 줄이고도 10MB를 넘는 이미지
    expect(fileProblem({ name: 'a.png', size: 11 * MB })).toBe('10MB를 넘어요');
    expect(
      buildRequest(draft({ files: [{ name: 'a.exe', size: 1 }] })),
    ).toBeNull();
    const many = Array.from({ length: 11 }, (_, i) => ({
      name: `${i}.txt`,
      size: 1,
    }));
    expect(buildRequest(draft({ files: many }))).toBeNull();
    const big = Array.from({ length: 6 }, (_, i) => ({
      name: `${i}.pdf`,
      size: 9 * MB,
    }));
    expect(buildRequest(draft({ files: big }))).toBeNull();
  });
});
