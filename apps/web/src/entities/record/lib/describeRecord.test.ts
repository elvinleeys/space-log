import { describe, expect, it } from 'vitest';
import { describeRecord, sizeLabel } from './describeRecord';

const base = {
  title: null,
  source_url: null,
  information_content: null,
  files: [],
};

describe('기록 제목·종류 (시안 KIND·meta)', () => {
  it('파일 기록: 제목이 없으면 첫 파일 이름, 종류는 형식·나머지 개수·합친 크기', () => {
    expect(
      describeRecord({
        ...base,
        record_type: 'file',
        files: [
          {
            position: 2,
            original_name: 'b.png',
            file_type: 'png',
            file_size: 1024,
          },
          {
            position: 1,
            original_name: '보고서.pdf',
            file_type: 'pdf',
            file_size: 2 * 1024 * 1024,
          },
        ],
      }),
    ).toEqual({
      title: '보고서',
      label: '파일',
      kind: 'PDF 외 1개 · 2MB',
      firstFileType: 'pdf',
    });
  });

  it('이미지 파일은 이미지', () => {
    expect(
      describeRecord({
        ...base,
        record_type: 'file',
        files: [
          {
            position: 1,
            original_name: '다크.png',
            file_type: 'png',
            file_size: 1.2 * 1024 * 1024,
          },
        ],
      }),
    ).toMatchObject({ label: '이미지', kind: 'PNG · 1.2MB' });
  });

  it('챗봇 답 기록은 우주먼지 답변', () => {
    expect(
      describeRecord({
        ...base,
        record_type: 'chat',
        title: '우주먼지 답변 · 온보딩',
      }),
    ).toMatchObject({
      title: '우주먼지 답변 · 온보딩',
      label: '텍스트',
      kind: '우주먼지 답변',
    });
  });

  it('메모는 텍스트 · 글자 수, 제목이 비면 첫 줄', () => {
    expect(
      describeRecord({
        ...base,
        record_type: 'memo',
        information_content: '첫 줄\n둘째 줄',
      }),
    ).toMatchObject({ title: '첫 줄', label: '텍스트', kind: '텍스트 · 8자' });
  });

  it('링크는 도메인, 제목이 없으면 주소, 아무것도 없으면 제목 없음', () => {
    expect(
      describeRecord({
        ...base,
        record_type: 'url',
        source_url: 'https://www.are.na/x',
      }),
    ).toMatchObject({
      title: 'https://www.are.na/x',
      label: '링크',
      kind: 'are.na',
    });
    expect(describeRecord({ ...base, record_type: 'capture' }).title).toBe(
      '제목 없음',
    );
  });

  it('크기 표기', () => {
    expect(sizeLabel(820 * 1024)).toBe('820KB');
    expect(sizeLabel(18 * 1024 * 1024)).toBe('18MB');
    expect(sizeLabel(10)).toBe('1KB');
  });
});
