// 랜딩 페이지 글 (시안 docs/design/spacelog-landing.html, 화면정의서 F-27). 설치 안내 글은 features/install-desktop

export const SERVICE_NOTE =
  '수집앱은 저장만 합니다. 찾아보기, 검색, AI 챗봇은 웹에서 합니다.';

export type CardKey = 'save' | 'find' | 'ask';

export interface LandingCard {
  key: CardKey;
  /** 어디서 쓰는 기능인지 */
  where: string;
  title: string;
  body: string;
  /** 장면 그림(/landing/{key}-{n}.jpg)과 이름표 */
  scenes: string[];
}

export const CARDS: LandingCard[] = [
  {
    key: 'save',
    where: '수집앱 & 웹',
    title: '쉽게 저장',
    body: '링크·파일·복사한 글을 우주인이나 웹에 끌어다 놓거나 붙여넣으면 AI가 분류 추천을 해줘요.',
    scenes: [
      '우주인을 눌러 메뉴 열기',
      '메모 쓰기',
      '그룹 골라 저장',
      '웹에서는 붙여넣기',
    ],
  },
  {
    key: 'find',
    where: '웹',
    title: '쉽게 찾기',
    body: '저장한 기록을 웹에서 List·Space로 보고, 기간과 검색으로 찾아요.',
    scenes: ['기간으로 보기', '검색으로 찾기'],
  },
  {
    key: 'ask',
    where: '웹',
    title: '물어보기',
    body: '내 기록을 빠르게 찾고 싶다면 웹 공간의 AI 챗봇에게 물어봐요.',
    scenes: ['내 기록에 대해 묻기', '내 기록 안에서 답해요'],
  },
];
