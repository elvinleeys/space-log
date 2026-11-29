import type {
  CreateGroupResponse,
  CreateRecordRequest,
  ListGroupsResponse,
  RecordStatus,
} from '@space-log/shared';
// IPC 채널 이름과 주고받는 값은 이 파일에서만 정의한다 (main, preload, renderer가 함께 쓴다).

export const IPC = {
  authLogin: 'auth:login',
  authCancel: 'auth:cancel',
  authStatus: 'auth:status',
  authLogout: 'auth:logout',
  authRequest: 'auth:request',
  clipboardRead: 'clipboard:read',
  captureStart: 'capture:start',
  captureImage: 'capture:image',
  captureSelect: 'capture:select',
  filePick: 'file:pick',
  fileRead: 'file:read',
  recordSave: 'record:save',
  recordStatus: 'record:status',
  groupList: 'group:list',
  groupCreate: 'group:create',
  webOpen: 'web:open',
  appQuit: 'app:quit',
  windowResize: 'window:resize',
  windowMove: 'window:move',
  windowSide: 'window:side',
} as const;

export type LoginResult =
  { ok: true } | { ok: false; reason: 'timeout' | 'cancelled' | 'failed' };

export interface ClipboardContent {
  text?: string;
  image?: { dataUrl: string; size: number };
  /** 크롬 계열 브라우저에서 복사했을 때만 들어온다 */
  sourceUrl?: string;
}

export type CaptureResult =
  | { ok: true; dataUrl: string; size: number }
  | { ok: false; reason: 'cancelled' | 'unavailable' };

/** 덮개 창 안에서 고른 영역 (CSS 픽셀) */
export interface CaptureRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** 내용 크기와, 그 안에서 캐릭터 칸(우주인이 보이는 부분)의 오른쪽 아래 모서리 자리·크기 (CSS 픽셀) */
export interface WindowLayout {
  width: number;
  height: number;
  anchorX: number;
  anchorY: number;
  baseWidth: number;
  baseHeight: number;
  /** 내용 둘레의 투명한 여백 */
  pad: number;
}

/** 메뉴·저장 창이 열리는 방향. 캐릭터가 화면 왼쪽·위쪽 절반에 있으면 true */
export interface PanelSide {
  left: boolean;
  top: boolean;
}

export type PickedFile = { name: string; size: number; path: string };

/** preload가 window.spacelog 로 노출하는 것. renderer는 이것만 쓴다 */
export interface SpacelogBridge {
  login(): Promise<LoginResult>;
  cancelLogin(): void;
  authStatus(): Promise<{ loggedIn: boolean }>;
  logout(): Promise<void>;
  /** 트레이 메뉴에서 로그인·로그아웃을 고르면 불린다. 돌려주는 함수로 그만 듣는다 */
  onAuthRequest(listener: (action: 'login' | 'logout') => void): () => void;
  readClipboard(): Promise<ClipboardContent>;
  startCapture(): Promise<CaptureResult>;
  captureImage(): Promise<string | null>;
  captureSelect(rect: CaptureRect | null): void;
  /** 고른 파일들. 취소하면 빈 배열 */
  pickFile(): Promise<PickedFile[]>;
  /** 파일선택으로 고른 파일의 내용. 고르지 않은 경로는 거절한다 */
  readPickedFile(path: string): Promise<Uint8Array>;
  /** 기록을 실제 서버에 저장한다. files는 request.files와 같은 순서의 파일 내용 */
  saveRecord(
    request: CreateRecordRequest,
    files: Uint8Array[],
  ): Promise<{ recordId: string }>;
  /** 저장한 기록의 처리 상태 */
  getRecordStatus(recordId: string): Promise<RecordStatus>;
  /** 내 그룹. 만든 순서, '분류 안 된 기록'은 맨 아래 */
  listGroups(): Promise<ListGroupsResponse['groups']>;
  /** 그룹을 만든다. 실패하면 화면에 보일 메시지를 error로 준다 */
  createGroup(name: string): Promise<CreateGroupResponse | { error: string }>;
  openWeb(): void;
  quit(): void;
  resizeWindow(layout: WindowLayout): void;
  /** 창이 열리는 방향이 정해질 때마다 불린다. 돌려주는 함수로 그만 듣는다 */
  onPanelSide(listener: (side: PanelSide) => void): () => void;
  moveWindow(dx: number, dy: number): void;
  pathForFile(file: File): string;
}
