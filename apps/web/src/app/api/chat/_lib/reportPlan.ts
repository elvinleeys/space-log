import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { buildReport, type ChatPeriod } from '@/entities/chat';
import { periodRange, toTimeRange } from '@/shared/lib/period';
import { fixed, type ChatGroup, type Plan } from './plan';
import {
  PERIOD_LIMIT,
  RECORD_COLS,
  toMaterial,
  usable,
  type ChatRecordRow,
} from './records';

const PERIOD_LABEL: Record<ChatPeriod, string> = {
  today: '오늘',
  week: '이번 주',
  month: '이번 달',
};

/**
 * 묶음 분석 보고서 ('이번 주 기록 분석해줘'·'제품 기획 그룹 정리해줘', 명세 08).
 * 기간·그룹의 기록(최근 40개)으로 개수·그룹별 목록·낱말을 계산하고, 요약·다음에 해 볼 것은 AI가 쓴다 (2026-11-30 결정)
 */
export async function reportPlan(
  supabase: SupabaseClient,
  intent: { period: ChatPeriod | null; group: string | null },
  groups: ChatGroup[],
): Promise<Plan> {
  const group = intent.group
    ? groups.find((g) => g.name === intent.group)
    : null;
  if (group?.ai_search_excluded)
    return fixed(
      `‘${group.name}’ 그룹은 챗봇이 읽지 않는 그룹이에요. 챗봇 설정에서 켤 수 있어요.`,
      'settings',
    );
  const when = intent.period ? PERIOD_LABEL[intent.period] : '';
  const label = [when, group && `‘${group.name}’ 그룹`]
    .filter(Boolean)
    .join(' ');

  let q = supabase
    .from('information_record')
    .select(RECORD_COLS)
    .neq('status', 'deleting')
    // 챗봇 답 기록은 보고서 재료에서 뺀다 (예전 답을 다시 정리하지 않게)
    .neq('record_type', 'chat')
    .order('created_at', { ascending: false })
    .limit(PERIOD_LIMIT);
  const range = intent.period && periodRange(intent.period, null);
  const time = range && toTimeRange(range);
  if (time) q = q.gte('created_at', time.start).lt('created_at', time.end);
  if (group) q = q.eq('group_id', group.group_id);
  const { data, error } = await q.returns<ChatRecordRow[]>();
  if (error) throw error;
  const rows = (data ?? []).filter(usable);
  if (!rows.length) return fixed(`${label}에 넣은 기록이 아직 없어요.`);

  const materials = rows.map(toMaterial);
  // 시안: 보고서 답에는 출처 카드가 없다 (그룹별 목록이 출처 역할)
  return {
    sources: [],
    text: null,
    materials,
    periodLabel: label,
    report: buildReport(
      materials.map((m) => ({
        title: m.title,
        group: m.group,
        memo: m.memo,
        body: m.body,
      })),
      { title: `${label} 기록 정리`, label },
    ),
    action: null,
  };
}
