import 'server-only';
import {
  defaultTitle,
  validateCreateRecordRequest,
  validateUpdateRecordRequest,
  type RecordType,
} from '@space-log/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import { describeRecord } from '@/entities/record';
import { embedText } from '@/shared/api/ai/embed';
import { searchRecords, setRecordVectorsGroup } from '@/shared/api/qdrant';
import { createAdminClient } from '@/shared/api/supabase/server';
import { requestProcessing } from '@/shared/api/worker';
import { classifyLink } from '@/shared/lib/classifyLink';
import { addedMonthDay } from '@/shared/lib/period';

// AI 연결(MCP) 도구가 쓰는 데이터 (F10). MCP 요청에는 로그인 세션이 없어 서버 비밀키로 읽고 쓰므로
// RLS 대신 이 파일의 모든 조회가 owner_id를 직접 건다. 'AI 활용 꺼짐' 그룹의 기록은 읽지도 저장하지도 않고,
// AI가 지운 기록(trashed_at)과 지우는 중(deleting)인 기록은 없는 것처럼 다룬다

export interface McpGroup {
  group_id: string;
  name: string;
  is_default: boolean;
  ai_search_excluded: boolean;
}

/** 도구가 돌려주는 기록 한 개 */
export interface McpRecord {
  record_id: string;
  title: string;
  kind: string;
  group: string;
  added: string;
  /** AI 분석 핵심 1줄 + 요약 */
  summary: string | null;
  memo: string | null;
  /** 메모·하이라이트 본문 */
  text: string | null;
  url: string | null;
  /** 웹에서 여는 주소 */
  link: string;
}

/** 도구 실패: 무엇이 안 됐는지 + 할 일 (AI가 사용자에게 그대로 전한다) */
export class McpError extends Error {}

export const OFF_GROUP =
  '이 그룹은 ‘챗봇이 읽지 않을 그룹’이라 AI가 읽거나 저장할 수 없어요. Spacelog 챗봇 설정에서 켤 수 있어요.';
const NOT_FOUND =
  '그 기록을 찾지 못했어요. 찾기로 record_id를 다시 확인해 주세요.';

const COLS =
  'record_id, record_type, title, source_url, information_content, original_context, summary, summary_detail, status, created_at, group_id, record_file(position, original_name, file_type, file_size)';

interface Row {
  record_id: string;
  record_type: RecordType;
  title: string | null;
  source_url: string | null;
  information_content: string | null;
  original_context: string | null;
  summary: string | null;
  summary_detail: Record<string, unknown> | null;
  status: string;
  created_at: string;
  group_id: string;
  record_file: Parameters<typeof describeRecord>[0]['files'];
}

const summaryText = (r: Row) => {
  const d = r.summary_detail;
  const one = typeof d?.one_line === 'string' ? d.one_line : r.summary;
  const pts = Array.isArray(d?.key_points)
    ? d.key_points.filter((x): x is string => typeof x === 'string')
    : [];
  return [one, ...pts].filter(Boolean).join(' / ') || null;
};

/** 사용자 한 명의 MCP 데이터. 만들 때 받은 owner_id 밖으로 나가지 않는다 */
export function mcpStore(
  ownerId: string,
  origin: string,
  db: SupabaseClient = createAdminClient(),
  /** 휴지통 '지운 곳'에 남길 AI 앱 이름 (OAuth 클라이언트 이름, 예: Claude). 지울 때만 묻는다 */
  aiName: () => Promise<string> = async () => 'AI',
) {
  const toRecord = (r: Row, groups: McpGroup[]): McpRecord => {
    const d = describeRecord({ ...r, files: r.record_file });
    return {
      record_id: r.record_id,
      title: d.title,
      kind: `${d.label} · ${d.kind}`,
      group: groups.find((g) => g.group_id === r.group_id)?.name ?? '',
      added: addedMonthDay(r.created_at),
      summary: summaryText(r),
      memo: r.original_context,
      text:
        r.record_type === 'memo' || r.record_type === 'highlight'
          ? r.information_content
          : null,
      url: r.source_url,
      link: `${origin}/?record=${r.record_id}`,
    };
  };

  const groups = async (): Promise<McpGroup[]> => {
    const { data, error } = await db
      .from('record_group')
      .select('group_id, name, is_default, ai_search_excluded')
      .eq('owner_id', ownerId)
      .order('created_at')
      .returns<McpGroup[]>();
    if (error) throw error;
    return data ?? [];
  };

  /** 보이는 기록만 (내 것, 지우지 않음, 지우는 중 아님) */
  const visible = () =>
    db
      .from('information_record')
      .select(COLS)
      .eq('owner_id', ownerId)
      .is('trashed_at', null)
      .neq('status', 'deleting');

  const one = async (id: string): Promise<Row> => {
    const { data, error } = await visible()
      .eq('record_id', id)
      .maybeSingle<Row>();
    if (error) throw error;
    if (!data) throw new McpError(NOT_FOUND);
    return data;
  };

  const usable = (r: Row, gs: McpGroup[]) =>
    !gs.find((g) => g.group_id === r.group_id)?.ai_search_excluded;

  /** 그룹 이름으로 고르기. 이름이 없거나 없는 그룹이면 '분류 안 된 기록' (strict면 없는 그룹은 오류) */
  const pickGroup = (
    gs: McpGroup[],
    name: string | undefined,
    strict = false,
  ) => {
    const n = name?.trim().toLowerCase();
    const hit = n ? gs.find((g) => g.name.trim().toLowerCase() === n) : null;
    if (n && !hit && strict)
      throw new McpError(
        `‘${name}’ 그룹이 없어요. 있는 그룹: ${gs.map((g) => `‘${g.name}’`).join(', ')}`,
      );
    const group = hit ?? gs.find((g) => g.is_default);
    if (!group) throw new McpError('분류 안 된 기록 그룹을 찾지 못했어요.');
    if (group.ai_search_excluded) throw new McpError(OFF_GROUP);
    return group;
  };

  return {
    /** 그룹 목록 (꺼진 그룹은 표시만) */
    async listGroups() {
      return (await groups()).map((g) => ({
        name: g.name,
        is_default: g.is_default,
        ai_off: g.ai_search_excluded,
      }));
    },

    /** 찾기: 챗봇과 같은 의미 검색 + 아직 색인되지 않은 기록을 위해 제목·메모·본문 글자 검색 */
    async search(query: string, limit = 5): Promise<McpRecord[]> {
      const gs = await groups();
      const off = gs.filter((g) => g.ai_search_excluded).map((g) => g.group_id);
      const ids = await searchRecords(
        await embedText(query),
        ownerId,
        off,
      ).catch(() => [] as string[]);
      const byMeaning = ids.length
        ? ((await visible().in('record_id', ids).returns<Row[]>()).data ?? [])
        : [];
      // PostgREST 필터 문법에 쓰이는 글자는 뺀다
      const word = query
        .replace(/[,()*%\\.:]/g, ' ')
        .trim()
        .slice(0, 60);
      const byText = word
        ? ((
            await visible()
              .or(
                `title.ilike.%${word}%,original_context.ilike.%${word}%,information_content.ilike.%${word}%`,
              )
              .order('created_at', { ascending: false })
              .limit(limit)
              .returns<Row[]>()
          ).data ?? [])
        : [];
      const order = new Map(ids.map((id, i) => [id, i]));
      const rows = [
        ...byMeaning.sort(
          (a, b) =>
            (order.get(a.record_id) ?? 0) - (order.get(b.record_id) ?? 0),
        ),
        ...byText,
      ];
      const seen = new Set<string>();
      return rows
        .filter(
          (r) =>
            usable(r, gs) && !seen.has(r.record_id) && seen.add(r.record_id),
        )
        .slice(0, Math.min(Math.max(limit, 1), 10))
        .map((r) => toRecord(r, gs));
    },

    async get(id: string): Promise<McpRecord> {
      const [r, gs] = await Promise.all([one(id), groups()]);
      if (!usable(r, gs)) throw new McpError(OFF_GROUP);
      return toRecord(r, gs);
    },

    /** 저장: 글(메모) 또는 링크. 웹 수집과 같은 검사를 거쳐 바로 가공을 요청한다 */
    async save(input: {
      text?: string;
      url?: string;
      title?: string;
      memo?: string;
      group?: string;
    }): Promise<McpRecord> {
      const gs = await groups();
      const group = pickGroup(gs, input.group);
      const link = input.url ? classifyLink(input.url) : null;
      if (input.url && !link)
        throw new McpError('http나 https로 시작하는 주소 하나를 보내 주세요.');
      if (!link && !input.text?.trim())
        throw new McpError('저장할 글(text)이나 주소(url)를 보내 주세요.');
      const checked = validateCreateRecordRequest({
        record_type: link ? link.kind : 'memo',
        title: input.title?.trim() || undefined,
        information_content: link ? undefined : input.text,
        source_url: link?.url,
        original_context: input.memo?.trim() || undefined,
        // 그룹은 위에서 이름으로 골랐다
        collected_from: 'mcp',
      });
      if (!checked.ok) throw new McpError(checked.message);
      const req = checked.value;
      const recordId = crypto.randomUUID();
      const { error } = await db.from('information_record').insert({
        record_id: recordId,
        owner_id: ownerId,
        group_id: group.group_id,
        record_type: req.record_type,
        title: defaultTitle(req) ?? null,
        information_content: req.information_content ?? null,
        source_url: req.source_url ?? null,
        original_context: req.original_context ?? null,
        status: 'queued',
        collected_from: 'mcp',
      });
      if (error) throw error;
      requestProcessing(recordId);
      return toRecord(await one(recordId), gs);
    },

    /** 수정: 제목·메모·그룹(이름). 꺼진 그룹의 기록이나 꺼진 그룹으로는 못 옮긴다 */
    async update(
      id: string,
      input: { title?: string; memo?: string; group?: string },
    ): Promise<McpRecord> {
      const [r, gs] = await Promise.all([one(id), groups()]);
      if (!usable(r, gs)) throw new McpError(OFF_GROUP);
      const patch: Record<string, unknown> = {};
      if (input.title !== undefined) {
        const t = input.title.trim();
        if (t.length > 200)
          throw new McpError('제목은 200자까지 쓸 수 있어요.');
        patch.title = t || null;
      }
      if (input.memo !== undefined) {
        const checked = validateUpdateRecordRequest({
          original_context: input.memo,
        });
        if (!checked.ok) throw new McpError(checked.message);
        patch.original_context = checked.value.original_context ?? null;
      }
      const target =
        input.group !== undefined ? pickGroup(gs, input.group, true) : null;
      if (target && target.group_id !== r.group_id) {
        patch.group_id = target.group_id;
        patch.suggested_group_id = null;
      }
      if (!Object.keys(patch).length)
        throw new McpError(
          '바꿀 제목(title)·메모(memo)·그룹(group)을 보내 주세요.',
        );
      const { error } = await db
        .from('information_record')
        .update(patch)
        .eq('record_id', id)
        .eq('owner_id', ownerId);
      if (error) throw error;
      // 챗봇·MCP 검색 제외가 group_id로 걸러지므로 벡터의 그룹도 같이 바꾼다
      if (patch.group_id) await setRecordVectorsGroup([id], target!.group_id);
      return toRecord(await one(id), gs);
    },

    /** 삭제: 휴지통으로 (30일 보관, 화면·검색·챗봇에서는 바로 사라진다. 지운 곳은 AI 앱 이름) */
    async trash(id: string): Promise<{ title: string }> {
      const [r, gs] = await Promise.all([one(id), groups()]);
      if (!usable(r, gs)) throw new McpError(OFF_GROUP);
      const { error } = await db
        .from('information_record')
        .update({
          trashed_at: new Date().toISOString(),
          trashed_by: await aiName(),
        })
        .eq('record_id', id)
        .eq('owner_id', ownerId);
      if (error) throw error;
      return { title: toRecord(r, gs).title };
    },
  };
}
