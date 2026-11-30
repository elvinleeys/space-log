import 'server-only';
import { ANALYZABLE_RECORD_TYPES, canReanalyze } from '@space-log/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  AI_OFF_MESSAGE,
  ANALYSIS_COLS,
  startAnalysis,
  type AnalysisRow,
} from '@/shared/api/startAnalysis';
import { fixed, type Plan } from './plan';
import { loadRecords, toSource } from './records';

/** 분석 결과를 기다리는 시간과 간격 (2026-11-30 결정: 끝날 때까지 기다려 보여 준다) */
export const ANALYZE_WAIT_MS = 60_000;
export const ANALYZE_POLL_MS = 2_000;
/** 따옴표 없이 물었을 때 제목을 찾아볼 최근 기록 수 */
const TITLE_SCAN = 300;

type Row = AnalysisRow & { title: string | null };

/** AI 분석 칸을 답 글로: 핵심 1줄 + '· ' 요약 */
export function analysisText(detail: Record<string, unknown> | null): string {
  if (!detail) return '';
  const one = typeof detail.one_line === 'string' ? detail.one_line : '';
  const pts = Array.isArray(detail.key_points)
    ? detail.key_points.filter((x): x is string => typeof x === 'string')
    : [];
  return [one, ...pts.map((p) => `· ${p}`)].filter(Boolean).join('\n');
}

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(t);
      resolve();
    });
  });

/**
 * 어느 기록인지 찾는다: 따옴표 안 제목 → '이 기록'(직전 답의 출처가 하나일 때) → 질문에 들어 있는 기록 제목(가장 긴 것).
 * 못 찾으면 null (따옴표나 '이 기록'으로 물었는데 못 찾으면 안내, 아니면 일반 검색으로 넘긴다)
 */
async function findTarget(
  supabase: SupabaseClient,
  question: string,
  intent: { title: string | null; refers: boolean },
  lastSources: string[],
): Promise<string | null> {
  if (intent.title) {
    const { data, error } = await supabase
      .from('information_record')
      .select('record_id, title')
      .ilike('title', `%${intent.title.replace(/[%_]/g, '')}%`)
      .neq('status', 'deleting')
      .order('created_at', { ascending: false })
      .limit(5)
      .returns<{ record_id: string; title: string | null }[]>();
    if (error) throw error;
    const rows = data ?? [];
    return (
      rows.find((r) => r.title === intent.title)?.record_id ??
      rows[0]?.record_id ??
      null
    );
  }
  if (intent.refers) return lastSources.length === 1 ? lastSources[0] : null;
  const { data, error } = await supabase
    .from('information_record')
    .select('record_id, title')
    .neq('status', 'deleting')
    .not('title', 'is', null)
    .order('created_at', { ascending: false })
    .limit(TITLE_SCAN)
    .returns<{ record_id: string; title: string }[]>();
  if (error) throw error;
  return (
    (data ?? [])
      .filter(
        (r) => r.title.trim().length >= 2 && question.includes(r.title.trim()),
      )
      .sort((a, b) => b.title.length - a.title.length)[0]?.record_id ?? null
  );
}

/**
 * 기록 하나 분석 ('‘제목’ 분석해줘'·'이 기록 분석해줘', 명세 08): 기록 상세 'AI 분석하기'와 같은 규칙으로 시작하고
 * 끝날 때까지(최대 60초) 기다려 결과를 답으로 보여 준다. null이면 대상 기록을 몰라 일반 검색으로 넘긴다
 */
export async function analyzePlan(
  supabase: SupabaseClient,
  question: string,
  intent: { title: string | null; refers: boolean },
  lastSources: string[],
): Promise<Plan | null> {
  const id = await findTarget(supabase, question, intent, lastSources);
  if (!id) {
    if (intent.title)
      return fixed(
        `‘${intent.title}’ 기록을 찾지 못했어요. 제목을 다시 확인해 주세요.`,
      );
    if (intent.refers)
      return fixed(
        '어느 기록인지 알려 주세요. ‘기록 제목’처럼 따옴표 안에 제목을 적어 물어봐 주세요.',
      );
    return null;
  }
  const { data: row, error } = await supabase
    .from('information_record')
    .select(`${ANALYSIS_COLS}, title`)
    .eq('record_id', id)
    .maybeSingle<Row>();
  if (error) throw error;
  if (!row) return null;
  // 조사는 '기록'에 맞춘다 (제목 끝 글자와 상관없이 은·을)
  const name = row.title ? `‘${row.title}’ 기록` : '이 기록';
  // 카드: 꺼진 그룹이면 loadRecords가 빼므로 카드 없이 안내만
  const sources = (await loadRecords(supabase, [id])).map(toSource);

  if (!ANALYZABLE_RECORD_TYPES.includes(row.record_type))
    return fixed(
      `${name}은 메모·하이라이트·챗봇 답이라 AI 분석을 하지 않아요. 링크·영상·파일·캡처 기록을 분석할 수 있어요.`,
      null,
      sources,
    );
  if (row.record_group?.ai_search_excluded)
    return fixed(AI_OFF_MESSAGE, 'settings');
  // 이미 분석했고 메모를 충분히 고치지 않았으면 있는 분석을 그대로 보여 준다 (다시 분석 규칙)
  if (row.analysis_status === 'done' && !canReanalyze(row))
    return fixed(
      `${name}은 이미 분석했어요. 메모에 10자 이상 새로 쓰면 다시 분석할 수 있어요.\n\n${analysisText(row.summary_detail) || row.summary || ''}`.trim(),
      null,
      sources,
    );

  if (row.analysis_status !== 'analyzing') {
    const started = await startAnalysis(supabase, row);
    if (!started.ok && started.code !== 'ANALYSIS_IN_PROGRESS')
      return fixed(started.message, null, sources);
  }

  return {
    sources,
    text: null,
    materials: [],
    action: null,
    stream: async function* (signal) {
      yield `${name}을 분석하고 있어요.\n\n`;
      const until = Date.now() + ANALYZE_WAIT_MS;
      while (Date.now() < until && !signal.aborted) {
        await sleep(ANALYZE_POLL_MS, signal);
        const { data } = await supabase
          .from('information_record')
          .select('analysis_status, summary, summary_detail')
          .eq('record_id', id)
          .maybeSingle<
            Pick<AnalysisRow, 'analysis_status' | 'summary' | 'summary_detail'>
          >();
        if (data?.analysis_status === 'done') {
          yield analysisText(data.summary_detail) || data.summary || '';
          return;
        }
        if (data?.analysis_status === 'failed' || !data) {
          yield '분석하지 못했어요. 잠시 후 기록 상세에서 다시 시도해 주세요.';
          return;
        }
      }
      yield '분석에 시간이 걸리고 있어요. 끝나면 기록 상세에서 볼 수 있어요.';
    },
  };
}
