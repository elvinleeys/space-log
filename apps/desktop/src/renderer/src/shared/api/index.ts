import { mockApi } from './mock';
import { saveRecord } from './real';
import type { CollectorApi } from './types';

// VITE_SPACELOG_REAL_API=1로 실행하면 저장만 실제 서버로 보낸다 (개발용). 기본은 전부 가짜 응답
// shortcut: 그룹 목록·그룹 만들기·기록 상태 조회는 웹 API가 없어 실제로 바꾸지 못했다, API가 생기면 real.ts에 더하고 이 스위치를 없앤다
export const api: CollectorApi =
  import.meta.env.VITE_SPACELOG_REAL_API === '1'
    ? {
        ...mockApi,
        saveRecord,
        // 상태를 알 수 없으므로 가짜로 '저장했어요'를 띄우지 않는다
        getRecordStatus: async () => 'processing',
      }
    : mockApi;

export type { CollectorApi } from './types';
export {
  MOCK_SCENARIOS,
  getMockScenario,
  setMockScenario,
  type MockScenario,
} from './mock';
