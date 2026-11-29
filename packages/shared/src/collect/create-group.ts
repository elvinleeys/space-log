// POST /api/groups 요청·응답 약속. 웹 API와 수집앱이 같은 타입과 검사를 쓴다
import type { RecordGroup } from '../types/record';
import type { ApiErrorCode } from './create-record';

/** 그룹 이름 최대 글자 수 (앞뒤 공백을 뗀 뒤) */
export const GROUP_NAME_MAX = 30;

export interface CreateGroupRequest {
  name: string;
}

export interface CreateGroupResponse {
  group: Pick<
    RecordGroup,
    'group_id' | 'name' | 'color' | 'shape' | 'is_default'
  >;
}

/** GET /api/groups 응답. 만든 순서, '분류 안 된 기록'은 맨 아래 */
export interface ListGroupsResponse {
  groups: CreateGroupResponse['group'][];
}

/** 이름의 앞뒤 공백을 떼고 1~GROUP_NAME_MAX자인지 본다 */
export function validateGroupName(
  input: unknown,
):
  | { ok: true; name: string }
  | { ok: false; code: ApiErrorCode; message: string } {
  const name = typeof input === 'string' ? input.trim() : '';
  if (!name)
    return {
      ok: false,
      code: 'INVALID_INPUT',
      message: '그룹 이름을 적어 주세요',
    };
  if ([...name].length > GROUP_NAME_MAX)
    return {
      ok: false,
      code: 'INVALID_INPUT',
      message: `그룹 이름은 ${GROUP_NAME_MAX}자까지 쓸 수 있어요`,
    };
  return { ok: true, name };
}
