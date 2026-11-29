import { describe, expect, it } from 'vitest';
import { describeRecord } from './describeRecord';

const base = {
  title: null,
  source_url: null,
  information_content: null,
  files: [],
};

describe('기록 표 제목·종류', () => {
  it('제목 없는 파일 기록은 첫 파일 이름, 종류는 형식과 나머지 개수', () => {
    expect(
      describeRecord({
        ...base,
        record_type: 'file',
        files: [
          { position: 2, original_name: 'b.png', file_type: 'png' },
          { position: 1, original_name: '보고서.pdf', file_type: 'pdf' },
        ],
      }),
    ).toEqual({ title: '보고서', kind: 'PDF 외 1개', firstFileType: 'pdf' });
  });

  it('메모는 글자 수, 제목이 비면 첫 줄', () => {
    expect(
      describeRecord({
        ...base,
        record_type: 'memo',
        information_content: '첫 줄\n둘째 줄',
      }),
    ).toMatchObject({ title: '첫 줄', kind: '메모 · 8자' });
  });

  it('링크는 제목이 없으면 주소, 아무것도 없으면 제목 없음', () => {
    expect(
      describeRecord({
        ...base,
        record_type: 'url',
        source_url: 'https://a.b',
      }),
    ).toMatchObject({ title: 'https://a.b', kind: '링크' });
    expect(describeRecord({ ...base, record_type: 'capture' }).title).toBe(
      '제목 없음',
    );
  });
});
