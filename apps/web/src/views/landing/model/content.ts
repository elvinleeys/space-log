// 랜딩 페이지 글과 주소 (시안 docs/design/spacelog-landing.html, 화면정의서 F-27)

const RELEASE =
  'https://github.com/elvinleeys/space-log/releases/latest/download';

/** 수집앱 설치 파일. 릴리스의 파일 이름을 고정해 두어 새 버전을 올려도 주소가 같다 */
export const DOWNLOADS = [
  {
    label: 'Mac (Apple 칩, M1 이후)',
    href: `${RELEASE}/Spacelog-mac-apple-silicon.dmg`,
  },
  { label: 'Mac (인텔)', href: `${RELEASE}/Spacelog-mac-intel.dmg` },
  { label: 'Windows (64비트)', href: `${RELEASE}/Spacelog-windows-setup.exe` },
] as const;

export const INSTALL_STEPS = [
  {
    os: 'Mac',
    steps: [
      '받은 파일을 열고 Spacelog를 응용 프로그램 폴더로 옮깁니다.',
      '처음 열 때 경고가 뜨면 시스템 설정 > 개인정보 보호 및 보안에서 "그래도 열기"를 누릅니다.',
      '키체인 접근을 묻는 창이 뜨면 "항상 허용"을 누릅니다. 로그인을 유지하는 데 씁니다.',
    ],
  },
  {
    os: 'Windows',
    steps: [
      '받은 파일을 실행합니다.',
      '"Windows의 PC 보호" 화면이 뜨면 "추가 정보" > "실행"을 누릅니다.',
    ],
  },
] as const;

export const INSTALL_NOTES = [
  '저장할 수 있는 파일은 PDF, 이미지(jpg, png, svg), 텍스트(txt, md, csv), HTML이고 파일 하나에 10MB까지입니다.',
  '링크와 영상은 주소만 저장하고, 원문 글과 영상 자체는 저장하지 않습니다.',
  '수집앱은 저장만 합니다. 찾아보기, 검색, AI 챗봇은 웹에서 합니다.',
  '시험판입니다. 자동 업데이트가 없어 새 버전은 다시 받아 설치합니다.',
] as const;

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
