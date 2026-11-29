// GET /api/groups — 내 그룹 목록 (수집앱 저장 창의 그룹 선택)
// POST /api/groups — 그룹 만들기 (수집앱 저장 창의 '새 그룹 만들기')
// 만들기는 이름만 받는다. 색은 '새 그룹으로 옮기기'와 같은 규칙으로 돌려 쓴다 (색·모양 고르기는 그룹 관리 화면 B7)
import {
  API_ERROR_STATUS,
  validateGroupName,
  type ApiErrorBody,
  type ApiErrorCode,
  type CreateGroupResponse,
  type ListGroupsResponse,
} from '@space-log/shared';
import { nextGroupColor } from '@/entities/group';
import { getAuthedClient } from '@/shared/api/supabase/server';

const errorResponse = (code: ApiErrorCode, message: string) =>
  Response.json({ error: { code, message } } satisfies ApiErrorBody, {
    status: API_ERROR_STATUS[code],
  });

export async function GET(request: Request) {
  const authed = await getAuthedClient(request);
  if (!authed) return errorResponse('UNAUTHORIZED', '로그인이 필요해요');

  // RLS로 본인 그룹만 조회된다. 열과 정렬은 웹 홈(views/home/api/listGroups.ts)과 같게 둔다
  const { data, error } = await authed.supabase
    .from('record_group')
    .select('group_id, name, color, shape, is_default')
    .order('created_at')
    .returns<ListGroupsResponse['groups']>();
  if (error || !data)
    return internalError('그룹 목록 조회', error, '그룹을 불러오지 못했어요');

  // 만든 순서, '분류 안 된 기록'은 맨 아래
  const groups = [...data].sort(
    (a, b) => Number(a.is_default) - Number(b.is_default),
  );
  return Response.json({ groups } satisfies ListGroupsResponse);
}

export async function POST(request: Request) {
  const authed = await getAuthedClient(request);
  if (!authed) return errorResponse('UNAUTHORIZED', '로그인이 필요해요');
  const { supabase, user } = authed;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse('INVALID_INPUT', '요청 본문이 JSON이 아니에요');
  }
  const checked = validateGroupName((body as { name?: unknown } | null)?.name);
  if (!checked.ok) return errorResponse(checked.code, checked.message);

  // RLS로 본인 그룹만 조회된다. '분류 안 된 기록'도 같은 이름 검사에 걸린다
  const { data: groups, error: listError } = await supabase
    .from('record_group')
    .select('name, is_default')
    .returns<{ name: string; is_default: boolean }[]>();
  if (listError || !groups) return internalError('그룹 조회', listError);
  // shortcut: DB에 이름 중복 제약이 없어 동시에 온 같은 이름 요청은 둘 다 만들어질 수 있다, 그룹 관리(B7)에서 제약을 넣으면 그 오류를 409로 바꾼다
  if (groups.some((g) => g.name.trim() === checked.name))
    return errorResponse('GROUP_NAME_TAKEN', '같은 이름의 그룹이 이미 있어요');

  const { data: group, error } = await supabase
    .from('record_group')
    .insert({
      owner_id: user.id,
      name: checked.name,
      color: nextGroupColor(groups.filter((g) => !g.is_default).length),
      is_default: false,
    })
    .select('group_id, name, color, shape, is_default')
    .single<CreateGroupResponse['group']>();
  if (error || !group) return internalError('그룹 만들기', error);

  return Response.json({ group } satisfies CreateGroupResponse, {
    status: 201,
  });
}

function internalError(
  step: string,
  error: unknown,
  message = '그룹을 만들지 못했어요',
) {
  console.error(`[/api/groups] ${step} 실패:`, error);
  return errorResponse(
    'INTERNAL_ERROR',
    `${message}. 잠시 후 다시 시도해 주세요`,
  );
}
