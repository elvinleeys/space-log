'use client';

import {
  ANALYZABLE_RECORD_TYPES,
  canMoveAnalysisToMemo,
  canReanalyze,
  keyPoints,
  newMemoChars,
  REANALYZE_MIN_CHARS,
} from '@space-log/shared';
import {
  CircleAlert,
  CornerDownRight,
  Info,
  RotateCw,
  Sparkles,
  X,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { groupAccent, type GroupSummary } from '@/entities/group';
import type { RecordDetail } from '@/entities/record';
import { clearAnalysis, startAnalysis } from '@/features/analyze-record';
import { updateRecord } from '@/features/edit-record';

/** 분석이 끝나기를 기다리며 다시 읽는 간격 (2026-11-30 결정: 3초마다 상태 조회) */
const POLL_MS = 3000;
/** '지우기'를 한 번 더 누를 수 있는 시간 (시안 v3) */
const ARM_MS = 3000;
const AI_OFF =
  'AI를 활용한 기록 수집이 꺼져 있는 그룹이에요. 챗봇 설정에서 켤 수 있어요.';

const whenFmt = new Intl.DateTimeFormat('ko-KR', {
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'Asia/Seoul',
});
// 시안 aiWhen: '11월 27일 23:52'
const whenLabel = (iso: string) => {
  const p = Object.fromEntries(
    whenFmt.formatToParts(new Date(iso)).map((x) => [x.type, x.value]),
  );
  return `${p.month}월 ${p.day}일 ${p.hour}:${p.minute}`;
};

const chip =
  'flex h-8 items-center gap-1.5 rounded-full border border-[rgba(255,255,255,0.2)] px-3 text-tiny whitespace-nowrap transition-transform duration-200 ease-press active:scale-95';
const whiteBtn =
  'flex h-10 flex-none items-center justify-center gap-2 self-start rounded-full bg-fg px-[18px] text-caption font-semibold text-[#1d1d1f] transition-transform duration-200 ease-press active:scale-95 max-compact:h-11 max-compact:self-stretch';

/**
 * 기록 상세 'AI 분석' 영역 (screens/07-record-detail.md '버튼과 상태', 화면정의서 F-14, 시안 W-03).
 * 분석 전: 흰 'AI 분석하기' / 분석 중: 회색 줄(3초마다 다시 읽음) / 결과: 시각·핵심 1줄·요약 3개와 다시 분석·메모에 옮기기·지우기 / 실패: 다시 시도.
 * 'AI 활용 꺼짐' 그룹은 분석하기·다시 분석만 끈다 (이미 있는 분석은 보여 줌, 2026-11-30 결정)
 */
export function AnalysisArea({
  detail,
  memo,
  flushMemo,
  onMemoMoved,
  onToast,
  groups,
  onOpenRelated,
}: {
  detail: RecordDetail;
  /** 지금 칸에 쓴 메모 ('다시 분석' 판단은 저장 전 글로도 바로 한다) */
  memo: string;
  /** 서버가 저장된 메모로 판단하므로 분석·옮기기 전에 남은 메모를 먼저 저장한다 */
  flushMemo: () => Promise<void>;
  onMemoMoved: (memo: string) => void;
  onToast: (message: string) => void;
  /** 함께 볼 만한 기록의 그룹 색 점 */
  groups: GroupSummary[];
  /** 함께 볼 만한 기록을 누르면 그 기록 상세로 (지금 기록을 돌아가기 띠에 쌓는다) */
  onOpenRelated: (recordId: string) => void;
}) {
  const router = useRouter();
  const id = detail.record_id;
  // 요청 직후에는 서버를 다시 읽기 전이라 화면에서 먼저 바꾼다. 서버 값이 바뀌면 따라간다
  const [status, setStatus] = useState(detail.analysis_status);
  useEffect(
    () => setStatus(detail.analysis_status),
    [detail.analysis_status, detail.analyzed_at],
  );
  const [busy, setBusy] = useState(false);
  const [armed, setArmed] = useState(false);
  const armTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (armTimer.current) clearTimeout(armTimer.current);
    },
    [],
  );

  const analyzing = status === 'analyzing';
  useEffect(() => {
    if (!analyzing) return;
    const t = setInterval(() => router.refresh(), POLL_MS);
    return () => clearInterval(t);
  }, [analyzing, router]);

  // 챗봇 '기록으로 저장'으로 만든 기록은 답이 분석 칸에 들어 있다. 고칠 버튼(다시 분석·옮기기·지우기) 없이 보여만 준다
  const chat = detail.record_type === 'chat';
  if (!chat && !ANALYZABLE_RECORD_TYPES.includes(detail.record_type))
    return null;

  const fields = { ...detail, original_context: memo, analysis_status: status };
  const has =
    status === 'done' && (!!detail.summary || !!detail.summary_detail);
  const points = keyPoints(detail);
  const oneLine =
    (typeof detail.summary_detail?.one_line === 'string' &&
      detail.summary_detail.one_line) ||
    detail.summary ||
    '';
  const off = detail.ai_disabled;
  const reOk = !off && canReanalyze(fields);
  const moveOk = canMoveAnalysisToMemo(fields);

  const run = async () => {
    if (busy) return;
    setBusy(true);
    await flushMemo();
    const res = await startAnalysis(id);
    setBusy(false);
    if (!res.ok) return onToast(res.message);
    setStatus('analyzing');
    router.refresh();
  };
  const rerun = () => {
    if (off) return onToast(AI_OFF);
    if (!reOk) {
      const n = newMemoChars(fields);
      return onToast(
        `메모에 ${REANALYZE_MIN_CHARS}자 이상 새로 쓰면 다시 분석할 수 있어요${n ? ` (지금 ${n}자)` : ''}`,
      );
    }
    void run();
  };
  const move = async () => {
    if (!moveOk || busy) return;
    setBusy(true);
    await flushMemo();
    const res = await updateRecord(id, { move_analysis: true });
    setBusy(false);
    if (!res.ok) return onToast(res.message);
    onMemoMoved(res.record.original_context ?? '');
    onToast('분석 내용을 메모에 옮겼어요');
    router.refresh();
  };
  // 같은 자리에서 3초 안에 한 번 더 눌러야 지운다
  const clear = async () => {
    if (armTimer.current) clearTimeout(armTimer.current);
    if (!armed) {
      setArmed(true);
      armTimer.current = setTimeout(() => setArmed(false), ARM_MS);
      return;
    }
    setArmed(false);
    setBusy(true);
    const res = await clearAnalysis(id);
    setBusy(false);
    if (!res.ok) return onToast(res.message);
    setStatus('none');
    onToast('AI 분석을 지웠어요');
    router.refresh();
  };

  if (analyzing)
    return (
      <div
        aria-live="polite"
        aria-label="AI 분석 중"
        className="mb-6 flex flex-none flex-col gap-2"
      >
        <span className="text-caption font-semibold">AI 분석</span>
        <div className="flex flex-col gap-2.5 rounded-[11px] border border-card-divider bg-card-2 p-4">
          <i className="block h-3 w-[70%] rounded-[6px] bg-[rgba(255,255,255,0.1)]" />
          <i className="block h-3 w-[90%] rounded-[6px] bg-[rgba(255,255,255,0.08)]" />
          <i className="block h-3 w-[55%] rounded-[6px] bg-[rgba(255,255,255,0.08)]" />
        </div>
      </div>
    );

  if (!has) {
    // AI(MCP)로 저장한 기록은 'AI 분석하기' 버튼을 두지 않는다. 이미 있는 분석은 그대로 보여 준다 (2026-11-30 결정)
    if (detail.by_ai) return null;
    if (off)
      return (
        <div className="-mt-1 mb-6 flex flex-none flex-col gap-2">
          <button
            type="button"
            disabled
            aria-describedby="ai-off-note"
            className={`${whiteBtn} cursor-not-allowed opacity-[0.38]`}
          >
            <Sparkles aria-hidden="true" className="size-[15px]" />
            AI 분석하기
          </button>
          <span
            id="ai-off-note"
            className="flex items-center gap-1.5 text-caption text-fg-muted"
          >
            <Info
              aria-hidden="true"
              className="size-3.5 flex-none opacity-60"
            />
            {AI_OFF}
          </span>
        </div>
      );
    if (status === 'failed')
      return (
        <div
          role="alert"
          className="-mt-1 mb-6 flex flex-none flex-wrap items-center gap-3 rounded-[14px] border border-[rgba(255,255,255,0.14)] bg-card p-4"
        >
          <span className="flex min-w-[200px] flex-1 items-start gap-2 text-caption">
            <CircleAlert
              aria-hidden="true"
              className="mt-0.5 size-4 flex-none opacity-80"
            />
            분석하지 못했어요. 잠시 후 다시 시도해 주세요.
          </span>
          <button
            type="button"
            onClick={() => void run()}
            disabled={busy}
            className="flex h-9 flex-none items-center gap-1.5 rounded-full border border-field-line px-3.5 text-caption transition-transform duration-200 ease-press active:scale-95"
          >
            <RotateCw aria-hidden="true" className="size-[13px]" />
            다시 시도
          </button>
        </div>
      );
    return (
      <button
        type="button"
        onClick={() => void run()}
        disabled={busy}
        className={`${whiteBtn} -mt-1 mb-6 disabled:opacity-60`}
      >
        <Sparkles aria-hidden="true" className="size-[15px]" />
        {busy ? '분석 중…' : 'AI 분석하기'}
      </button>
    );
  }

  return (
    <section
      aria-label="AI 분석"
      className="mb-6 flex flex-none flex-col gap-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-baseline gap-2">
          <span className="text-caption font-semibold">AI 분석</span>
          {detail.analyzed_at && (
            <span className="text-tiny text-fg-muted">
              {whenLabel(detail.analyzed_at)}
            </span>
          )}
        </span>
        {!chat && (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={rerun}
              aria-disabled={!reOk}
              title={
                off
                  ? AI_OFF
                  : reOk
                    ? '바뀐 메모로 다시 분석해요'
                    : `메모에 ${REANALYZE_MIN_CHARS}자 이상 새로 쓰면 다시 분석할 수 있어요`
              }
              className={`${chip} ${reOk ? '' : 'cursor-not-allowed opacity-[0.38]'}`}
            >
              <RotateCw aria-hidden="true" className="size-3" />
              다시 분석
            </button>
            <button
              type="button"
              onClick={() => void move()}
              disabled={!moveOk || busy}
              title={moveOk ? undefined : '이 분석은 이미 메모에 옮겼어요'}
              className={`${chip} disabled:cursor-not-allowed disabled:opacity-[0.38]`}
            >
              <CornerDownRight aria-hidden="true" className="size-3" />
              메모에 옮기기
            </button>
            <button
              type="button"
              onClick={() => void clear()}
              disabled={busy}
              aria-live="polite"
              className={
                armed
                  ? `${chip} border-[#ff6b6b] bg-[rgba(255,107,107,0.14)] text-[#ff8a8a]`
                  : chip
              }
            >
              {!armed && <X aria-hidden="true" className="size-3" />}
              {armed ? '한 번 더 누르면 지워요' : '지우기'}
            </button>
          </div>
        )}
      </div>
      <div className="flex flex-col gap-3.5 rounded-[11px] border border-card-divider bg-card-2 p-4">
        {oneLine && (
          <p className="text-caption leading-[1.6] text-pretty">{oneLine}</p>
        )}
        {points.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <span className="text-tiny text-fg-muted">핵심 내용</span>
            <ul className="flex list-disc flex-col gap-1 pl-[18px]">
              {points.map((t, i) => (
                <li
                  key={i}
                  className="text-caption leading-[1.6] text-pretty text-[rgba(255,255,255,0.86)]"
                >
                  {t}
                </li>
              ))}
            </ul>
          </div>
        )}
        {detail.related.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <span className="text-tiny text-fg-muted">함께 볼 만한 기록</span>
            <div className="flex flex-wrap gap-1.5">
              {detail.related.map((r) => {
                const g = groups.find((x) => x.group_id === r.group_id);
                return (
                  <button
                    key={r.record_id}
                    type="button"
                    onClick={() => onOpenRelated(r.record_id)}
                    className="flex h-8 max-w-full items-center gap-1.5 rounded-full border border-[rgba(255,255,255,0.2)] px-3 text-tiny whitespace-nowrap transition-transform duration-200 ease-press hover:bg-hover"
                  >
                    <i
                      className={`block size-2 flex-none rounded-full ${g ? groupAccent(g.color, g.is_default).bg : 'bg-fg'}`}
                    />
                    <span className="truncate">{r.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <span className="text-tiny text-fg-muted">
          AI가 만든 내용이라 틀릴 수 있어요. 메모와는 따로 보관돼요.
        </span>
      </div>
    </section>
  );
}
