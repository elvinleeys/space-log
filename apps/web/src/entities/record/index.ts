export { kindIcon, RecordRow } from './ui/RecordRow';
export { describeRecord } from './lib/describeRecord';
export {
  TRASH_DAYS,
  trashedByLabel,
  trashLeft,
  trashLeftLabel,
} from './lib/trash';

/** AI 연결(MCP)로 저장한 기록 표시 (이미지 AI기록저장시: List·Space 그룹 창·기록 상세 종류 줄 끝) */
export const AI_SAVED_LABEL = 'AI로 저장';
export type {
  RecordBrief,
  RecordDetail,
  RecordListItem,
  TrashItem,
} from './model/types';
