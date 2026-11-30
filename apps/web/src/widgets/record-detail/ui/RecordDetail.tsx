'use client';

import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CornerUpLeft,
  ExternalLink,
  Link2,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { GroupDot, groupAccent, type GroupSummary } from '@/entities/group';
import {
  AI_SAVED_LABEL,
  trashLeft,
  type RecordDetail as Detail,
} from '@/entities/record';
import {
  deleteRecords,
  purgeRecords,
  restoreTrash,
} from '@/features/delete-records';
import { updateRecord } from '@/features/edit-record';
import { NewGroupForm } from '@/features/manage-group';
import { moveRecords } from '@/features/move-records';
import { requestRecommendation } from '@/features/recommend-group';
import { addedMonthDay, daysAgo } from '@/shared/lib/period';
import { useQueryUpdate } from '@/shared/lib/useQueryUpdate';
import { LoadingDots } from '@/shared/ui/LoadingDots';
import { Toast } from '@/shared/ui/Toast';
import { AnalysisArea } from './AnalysisArea';

/** 상세를 닫은 뒤에도 보일 안내 (홈 하단 버튼 HomeActions가 받아 띄운다) */
export const HOME_TOAST_EVENT = 'spacelog:toast';

const PROCESSING = ['uploading', 'queued', 'processing'];
/** 입력을 멈추고 저장하기까지 (화면정의서 F-12) */
const MEMO_DELAY_MS = 700;

const pillBtn =
  'flex h-10 items-center gap-2 rounded-full border px-4 text-caption transition-transform duration-200 ease-press active:scale-95';

const domainOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

// 입력칸에서 친 키가 Space 비행·목록 단축키로 새지 않게 한다
const stopKeys = (e: React.KeyboardEvent) => e.stopPropagation();

type MemoState = 'idle' | 'saving' | 'saved' | 'error';

/**
 * 기록 상세 (screens/07-record-detail.md, 화면정의서 F-11~F-13·F-16, 시안 W-03).
 * List는 목록 자리에서 바뀌고(페이지가 길어짐), Space는 그룹 창 왼쪽 창(창 안 스크롤).
 * 부르는 쪽이 key={record_id}로 그려 기록마다 상태를 새로 시작한다.
 * shortcut: 이웃·함께 볼 만한 기록이 지금 기간 밖이면 기간을 넓히는 규칙(F-11)은 아직 없다, 목록과 상세를 오갈 때 불편하면 넣는다
 */
export function RecordDetail({
  detail,
  groups,
  variant,
  backText,
}: {
  detail: Detail;
  groups: GroupSummary[];
  variant: 'list' | 'space';
  /** 머리줄 왼쪽: List '목록으로', Space 그룹 이름 */
  backText: string;
}) {
  const update = useQueryUpdate();
  const id = detail.record_id;
  const group = groups.find((g) => g.group_id === detail.group_id);
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);
  const [pending, start] = useTransition();

  // ── 메모 자동 저장: 0.7초 멈춤 · 칸 밖 클릭 · 다른 기록으로 이동 · 닫기 ──
  const [memo, setMemo] = useState(detail.original_context ?? '');
  const [memoState, setMemoState] = useState<MemoState>('idle');
  const saved = useRef(detail.original_context ?? '');
  const latest = useRef(memo);
  latest.current = memo;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 저장은 한 번에 하나씩 차례로 보낸다. 겹쳐 보내면 먼저 보낸 옛 메모가 늦게 도착해 새 메모를 덮을 수 있다
  const queue = useRef<Promise<void>>(Promise.resolve());
  const saveMemo = useCallback(
    (keepalive = false) => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      queue.current = queue.current.then(async () => {
        // 보낼 때의 최신 메모를 읽는다 (기다리는 동안 더 쓴 글까지)
        const value = latest.current;
        if (value === saved.current) return;
        if (!keepalive) setMemoState('saving');
        const res = await updateRecord(
          id,
          { original_context: value },
          { keepalive },
        );
        if (res.ok) saved.current = value;
        if (keepalive) return;
        setMemoState(res.ok ? 'saved' : 'error');
      });
      return queue.current;
    },
    [id],
  );
  const onMemo = (v: string) => {
    setMemo(v);
    setMemoState('idle');
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void saveMemo(), MEMO_DELAY_MS);
  };
  // 상세가 사라질 때(닫기·이웃 기록) 남은 메모를 보낸다
  useEffect(() => () => void saveMemo(true), [saveMemo]);

  // ‹ ›·닫기는 지나온 기록(from)을 비운다 (F-15: 쌓지 않음)
  const go = (patch: Record<string, string | null>) => {
    void saveMemo(true);
    update({ from: null, ...patch });
  };
  const close = () => go({ record: null });

  // ── 함께 볼 만한 기록 · 돌아가기 띠 (F-15): 주소 from에 지나온 기록을 쉼표로 쌓는다 ──
  const params = useSearchParams();
  const fromList = (params.get('from') ?? '').split(',').filter(Boolean);
  const openRelated = (relatedId: string) =>
    go({ record: relatedId, from: [...fromList, id].slice(-10).join(',') });
  const goBack = () => {
    if (!detail.from) return;
    go({
      record: detail.from.record_id,
      from: fromList.slice(0, -1).join(',') || null,
    });
  };

  // Esc: 닫기 (입력칸 안에서는 입력칸이 먼저)
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const t = e.target;
      if (
        t instanceof HTMLElement &&
        t.closest('input, textarea, [role="dialog"]')
      )
        return;
      closeRef.current();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  // ── 이웃 기록 (같은 그룹, 목록과 같은 순서) ──
  const idx = detail.siblings.indexOf(id);
  const prev = idx > 0 ? detail.siblings[idx - 1] : null;
  const next =
    idx >= 0 && idx < detail.siblings.length - 1
      ? detail.siblings[idx + 1]
      : null;

  // ── 링크 ──
  const [url, setUrl] = useState(detail.source_url);
  const [urlEditing, setUrlEditing] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');
  const addUrl = () =>
    start(async () => {
      const res = await updateRecord(id, { source_url: urlDraft });
      if (!res.ok) return setToast(res.message);
      setUrl(res.record.source_url);
      setUrlEditing(false);
    });

  // ── 그룹 옮기기 ──
  const [moveOpen, setMoveOpen] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const moveRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!moveOpen && !newOpen) return;
    const down = (e: PointerEvent) => {
      if (!moveRef.current?.contains(e.target as Node)) {
        setMoveOpen(false);
        setNewOpen(false);
      }
    };
    document.addEventListener('pointerdown', down);
    return () => document.removeEventListener('pointerdown', down);
  }, [moveOpen, newOpen]);
  // ── 'AI 추천' (F-13, F3 1순위): '분류 안 된 기록'일 때만. 고른 그룹을 목록에 '✦ AI 추천'으로 표시하고 옮기지는 않는다 ──
  const [recBusy, setRecBusy] = useState(false);
  const [aiPick, setAiPick] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const recBlocked = detail.ai_disabled
    ? 'AI를 활용한 기록 수집이 꺼져 있는 그룹이에요. 챗봇 설정에서 켤 수 있어요.'
    : detail.status !== 'done'
      ? '정리가 끝나면 추천할 수 있어요'
      : null;
  const recommend = async () => {
    if (recBusy) return;
    if (recBlocked) return setToast(recBlocked);
    setRecBusy(true);
    setMoveOpen(false);
    setNewOpen(false);
    const res = await requestRecommendation(id);
    setRecBusy(false);
    if (!res.ok) return setToast(res.message);
    const pick = res.groupId && groups.find((g) => g.group_id === res.groupId);
    if (!pick || pick.group_id === detail.group_id)
      return setToast('알맞은 그룹을 찾지 못했어요. 직접 골라 주세요.');
    setAiPick(pick.group_id);
    setMoveOpen(true);
    // 펼친 목록이 보이게 (시안: 본문을 맨 아래로 부드럽게)
    requestAnimationFrame(() =>
      listRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }),
    );
  };

  const moveTo = (groupId: string) =>
    start(async () => {
      setMoveOpen(false);
      setNewOpen(false);
      if (groupId === detail.group_id) return;
      const res = await moveRecords([id], groupId);
      setToast(res.ok ? `‘${res.groupName}’ 그룹으로 옮겼어요` : res.message);
    });

  // ── 삭제: 보통 기록은 휴지통으로, 휴지통 기록은 완전 삭제 (2026-12-01) ──
  const trash = detail.trash;
  const [confirming, setConfirming] = useState(false);
  const leave = (message: string) => {
    saved.current = latest.current; // 떠난 기록에 메모를 보내지 않는다
    window.dispatchEvent(
      new CustomEvent(HOME_TOAST_EVENT, { detail: message }),
    );
    update({ record: null });
  };
  const remove = () =>
    start(async () => {
      const res = await (trash ? purgeRecords : deleteRecords)([id]);
      if (!res.ok) {
        setConfirming(false);
        return setToast(res.message);
      }
      leave(trash ? '완전히 지웠어요' : '휴지통으로 옮겼어요');
    });
  // 되살리면 원래 그룹(없어졌으면 '분류 안 된 기록')으로 돌아가고 휴지통 목록으로 돌아간다
  const restore = () =>
    start(async () => {
      const res = await restoreTrash([id]);
      if (!res.ok) return setToast(res.message);
      leave(res.message);
    });

  const ago = daysAgo(detail.created_at);
  const body =
    detail.record_type === 'memo' || detail.record_type === 'highlight'
      ? detail.information_content?.trim()
      : '';
  const space = variant === 'space';

  return (
    <section
      aria-label="기록 상세"
      className={
        space
          ? 'fixed top-6 right-[504px] bottom-4 left-[calc(max(24px,(100vw-1080px)/2)+16px)] z-40 flex flex-col overflow-hidden rounded-window border border-card-divider bg-panel max-compact:inset-x-0 max-compact:top-[72px] max-compact:bottom-0 max-compact:z-50 max-compact:rounded-b-none'
          : 'flex min-h-[520px] flex-col rounded-window border border-card-divider bg-panel'
      }
    >
      <header className="flex flex-none items-center gap-2 px-4 pt-4 pb-6">
        <button
          type="button"
          onClick={close}
          title="돌아가기 (Esc)"
          className="flex h-10 min-w-0 items-center gap-1.5 pr-1 text-body transition-transform duration-200 ease-press active:scale-95"
        >
          <ArrowLeft aria-hidden="true" className="size-5 flex-none" />
          <span className="truncate">{backText}</span>
        </button>
        <span className="flex-1" />
        <button
          type="button"
          onClick={() => prev && go({ record: prev })}
          disabled={!prev}
          aria-label="이전 기록 보기"
          title="이전 기록 보기"
          className="grid size-10 flex-none place-items-center rounded-full transition-transform duration-200 ease-press active:scale-95 disabled:opacity-30"
        >
          <ChevronLeft aria-hidden="true" className="size-5" />
        </button>
        <span className="flex h-10 min-w-[52px] items-center justify-center text-caption text-fg-muted tabular-nums">
          {idx >= 0 ? `${idx + 1} / ${detail.siblings.length}` : ''}
        </span>
        <button
          type="button"
          onClick={() => next && go({ record: next })}
          disabled={!next}
          aria-label="다음 기록 보기"
          title="다음 기록 보기"
          className="grid size-10 flex-none place-items-center rounded-full transition-transform duration-200 ease-press active:scale-95 disabled:opacity-30"
        >
          <ChevronRight aria-hidden="true" className="size-5" />
        </button>
      </header>

      <div
        className={`flex flex-col gap-4 px-4 pb-4 ${space ? 'min-h-0 flex-1 overflow-y-auto' : ''}`}
      >
        {trash && (
          <div
            role="status"
            className="flex min-h-14 flex-none flex-wrap items-center gap-2.5 rounded-[14px] border border-line-strong bg-card-2 py-2 pr-2 pl-4"
          >
            <Trash2
              aria-hidden="true"
              className="size-4 flex-none opacity-80"
            />
            <span className="min-w-0 flex-[1_1_240px] text-caption font-semibold text-pretty break-keep">
              휴지통에 있는 기록이에요.{' '}
              {trashLeft(trash.trashed_at).today
                ? '오늘 완전히 지워져요.'
                : `${trashLeft(trash.trashed_at).days}일 뒤 완전히 지워져요.`}{' '}
              되살리기 전에는 고칠 수 없어요.
            </span>
            <button
              type="button"
              onClick={restore}
              disabled={pending}
              className="ml-auto flex h-9 flex-none items-center gap-1.5 rounded-full bg-secondary px-3.5 text-caption font-semibold transition-transform duration-200 ease-press active:scale-95 disabled:opacity-60"
            >
              <RotateCcw aria-hidden="true" className="size-3.5" />
              되살리기
            </button>
          </div>
        )}
        {detail.from && (
          <button
            type="button"
            onClick={goBack}
            aria-label={`${detail.from.title}(으)로 돌아가기`}
            className="flex min-h-11 w-full flex-none items-center gap-2.5 rounded-full border border-line-strong bg-field py-1 pr-1 pl-3.5 text-left transition-[background-color,transform] duration-150 ease-press hover:bg-[rgba(255,255,255,0.1)] active:scale-[0.99]"
          >
            <CornerUpLeft
              aria-hidden="true"
              className="size-3.5 flex-none opacity-70"
            />
            <span className="min-w-0 flex-1 truncate text-caption text-fg-muted">
              <strong className="font-semibold text-fg">
                {detail.from.title}
              </strong>
              에서 왔어요
            </span>
            <span
              aria-hidden="true"
              className="flex h-9 flex-none items-center px-3.5 text-caption font-semibold whitespace-nowrap"
            >
              돌아가기
            </span>
          </button>
        )}
        <div className="flex flex-col gap-1">
          <h2 className="text-tagline font-semibold [overflow-wrap:anywhere]">
            {detail.title}
          </h2>
          <span className="text-caption text-fg-muted">
            {detail.label} · {detail.kind} ·{' '}
            {/* 오늘이 아니면 그룹 색 굵은 글씨 + 'n일 전' (시안 addedColor·addedAgo) */}
            <span
              className={ago > 0 ? `font-semibold ${groupText(group)}` : ''}
            >
              {addedMonthDay(detail.created_at)} 넣음
              {ago > 0 && ` · ${ago}일 전`}
            </span>
            {detail.by_ai && ` · ${AI_SAVED_LABEL}`}
            {PROCESSING.includes(detail.status) && (
              <span className="text-fg-faint"> · 정리 중</span>
            )}
            {detail.status === 'failed' && (
              <span className="text-error"> · 처리 실패</span>
            )}
          </span>
        </div>

        <div className={`mb-4 flex flex-wrap gap-2 ${trash ? 'hidden' : ''}`}>
          {url ? (
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              title={url}
              className={`${pillBtn} max-w-full border-[rgba(255,255,255,0.2)] text-fg no-underline`}
            >
              <ExternalLink
                aria-hidden="true"
                className="size-3.5 flex-none opacity-85"
              />
              <span className="flex-none">링크 열기</span>
              <span className="min-w-0 truncate text-tiny text-fg-muted">
                {domainOf(url)}
              </span>
            </a>
          ) : urlEditing ? (
            <div className="flex min-w-0 flex-1 items-center gap-1.5">
              <input
                autoFocus
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                onKeyDown={(e) => {
                  stopKeys(e);
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing) addUrl();
                  if (e.key === 'Escape') setUrlEditing(false);
                }}
                placeholder="https://"
                aria-label="링크 주소"
                className="h-10 min-w-0 flex-1 rounded-full border border-link bg-transparent px-3.5 text-caption outline-none"
              />
              <button
                type="button"
                onClick={() => setUrlEditing(false)}
                className="h-10 flex-none rounded-full border border-line-control px-3.5 text-caption"
              >
                취소
              </button>
              <button
                type="button"
                onClick={addUrl}
                disabled={!urlDraft.trim() || pending}
                className="h-10 flex-none rounded-full bg-accent px-4 text-caption font-semibold disabled:opacity-40"
              >
                추가
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setUrlDraft('');
                setUrlEditing(true);
              }}
              className={`${pillBtn} border-dashed border-field-line`}
            >
              <Link2 aria-hidden="true" className="size-3.5 opacity-85" />
              링크 추가하기
            </button>
          )}
        </div>

        {body && (
          <section
            aria-label="담은 글"
            className="mb-6 flex flex-none flex-col gap-2"
          >
            <span className="text-caption font-semibold">담은 글</span>
            <div className="max-h-[240px] overflow-auto rounded-[11px] border border-line-strong bg-card-2 px-4 py-3.5 text-caption leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap text-[#e5e5e5]">
              {body}
            </div>
          </section>
        )}

        {!trash && (
          <AnalysisArea
            detail={detail}
            memo={memo}
            flushMemo={() => saveMemo()}
            onMemoMoved={(m) => {
              if (timer.current) clearTimeout(timer.current);
              saved.current = m;
              setMemo(m);
              setMemoState('saved');
            }}
            onToast={setToast}
            groups={groups}
            onOpenRelated={openRelated}
          />
        )}

        <label className="flex flex-col gap-2">
          <span className="flex justify-between">
            <span className="text-caption font-semibold">메모</span>
            <span
              className={`text-tiny ${memoState === 'error' ? 'text-error' : 'text-fg-muted'}`}
            >
              {memoState === 'saving'
                ? '저장 중…'
                : memoState === 'saved'
                  ? '자동 저장됨'
                  : ''}
              {memoState === 'error' && (
                <button
                  type="button"
                  onClick={() => void saveMemo()}
                  className="underline"
                >
                  저장하지 못했어요 · 다시 시도
                </button>
              )}
            </span>
          </span>
          <textarea
            value={memo}
            readOnly={!!trash}
            aria-disabled={!!trash}
            onChange={(e) => onMemo(e.target.value)}
            onKeyDown={stopKeys}
            onBlur={() => void saveMemo()}
            placeholder="이 기록에 대한 메모를 남겨 보세요"
            rows={3}
            className={`resize-y rounded-[11px] border border-field-line bg-field px-3.5 py-3 text-caption leading-normal outline-none placeholder:text-placeholder focus:border-link ${space ? 'min-h-[168px]' : 'min-h-[84px]'} ${trash ? 'cursor-not-allowed opacity-60 focus:border-field-line' : ''}`}
          />
        </label>

        <div ref={moveRef} className="relative mt-4 flex flex-col gap-2">
          <span className="flex flex-wrap items-baseline gap-2">
            <span className="text-caption font-semibold">그룹</span>
            <span className="text-tiny text-fg-muted">
              스페이스에서도 반영돼요.
            </span>
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={moveOpen}
              disabled={!!trash}
              onClick={() => {
                setNewOpen(false);
                setMoveOpen((v) => !v);
              }}
              className="flex h-11 items-center gap-2.5 self-start rounded-full border border-line-control pr-3.5 pl-2 transition-transform duration-200 ease-press active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100"
            >
              <span className="mx-1.5 grid place-items-center">
                <GroupDot
                  color={group?.color ?? null}
                  isDefault={group?.is_default ?? false}
                />
              </span>
              <span className="text-caption">{group?.name ?? '그룹'}</span>
              <span className="text-tiny text-fg-muted">옮기기</span>
              <ChevronDown
                aria-hidden="true"
                className={`size-3.5 opacity-70 transition-transform duration-200 ${moveOpen ? 'rotate-180' : ''}`}
              />
            </button>
            {group?.is_default && !trash && (
              <button
                type="button"
                onClick={() => void recommend()}
                disabled={recBusy}
                aria-busy={recBusy}
                aria-disabled={!!recBlocked}
                title={recBlocked ?? 'AI가 알맞은 그룹을 찾아 목록에 표시해요'}
                className={`flex h-11 items-center gap-1.5 rounded-full border border-field-line px-4 text-caption font-semibold whitespace-nowrap transition-transform duration-200 ease-press active:scale-95 ${recBlocked ? 'cursor-not-allowed opacity-[0.38]' : ''}`}
              >
                <Sparkles aria-hidden="true" className="size-3.5" />
                {recBusy ? 'AI 추천 중' : 'AI 추천'}
                {recBusy && <LoadingDots className="bg-fg" />}
              </button>
            )}
          </div>
          {moveOpen && (
            <div
              ref={listRef}
              role="listbox"
              aria-label="옮길 그룹"
              className="absolute bottom-[calc(100%-22px)] left-0 z-10 flex max-h-[350px] w-60 flex-col gap-0.5 overflow-y-auto rounded-window border border-card-divider bg-dialog p-1.5 shadow-float"
            >
              <button
                type="button"
                onClick={() => {
                  setMoveOpen(false);
                  setNewOpen(true);
                }}
                className="flex h-10 flex-none items-center gap-2.5 rounded-[11px] px-2.5 text-left text-caption hover:bg-hover"
              >
                <Plus
                  aria-hidden="true"
                  className="mx-px size-3.5 opacity-80"
                />
                새 그룹으로 옮기기
              </button>
              {groups.map((g) => {
                const on = g.group_id === detail.group_id;
                return (
                  <button
                    key={g.group_id}
                    type="button"
                    role="option"
                    aria-selected={on}
                    onClick={() => moveTo(g.group_id)}
                    className={`flex h-10 flex-none items-center gap-2.5 rounded-[11px] px-2.5 text-left text-caption hover:bg-hover ${on ? 'bg-hover' : ''}`}
                  >
                    <span className="mx-1 grid place-items-center">
                      <GroupDot
                        color={g.color}
                        isDefault={g.is_default}
                        size="sm"
                      />
                    </span>
                    <span className="min-w-0 flex-1 truncate">{g.name}</span>
                    {aiPick === g.group_id && !on && (
                      <span className="flex h-6 flex-none items-center gap-1 rounded-full bg-[rgba(255,255,255,0.1)] px-2 text-tiny whitespace-nowrap">
                        <Sparkles aria-hidden="true" className="size-3" />
                        AI 추천
                      </span>
                    )}
                    {on && (
                      <span className="text-tiny text-fg-muted">현재</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
          {newOpen && (
            <div className="absolute bottom-[calc(100%-22px)] left-0 z-10 w-[300px] max-w-full">
              <NewGroupForm
                cta="만들고 옮기기"
                className="rounded-window border border-card-divider bg-dialog shadow-float"
                onClose={() => setNewOpen(false)}
                onDone={(m, groupId) =>
                  groupId ? moveTo(groupId) : setToast(m)
                }
              />
            </div>
          )}
        </div>
      </div>

      <footer className="mt-auto flex flex-none flex-col gap-3 border-t border-line px-4 py-3.5">
        {confirming ? (
          <div className="flex flex-wrap items-center gap-3 rounded-[11px] border border-line-strong bg-card-2 p-3.5">
            <span className="min-w-0 flex-[1_1_260px] text-caption">
              {trash
                ? '이 기록과 보관함의 원본 복사본을 함께 지웁니다. 되돌릴 수 없어요.'
                : '이 기록을 휴지통으로 옮겨요. 30일 안에 되살릴 수 있어요.'}
            </span>
            <div className="ml-auto flex flex-none justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="h-9 rounded-full border border-field-line px-[18px] text-caption transition-transform duration-200 ease-press active:scale-95"
              >
                취소
              </button>
              <button
                type="button"
                onClick={remove}
                disabled={pending}
                className="h-9 rounded-full bg-fg px-[18px] text-caption text-ink transition-transform duration-200 ease-press active:scale-95 disabled:opacity-40"
              >
                {trash ? '완전히 지우기' : '지우기'}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="flex h-9 items-center gap-1.5 rounded-full border border-line-control px-3.5 text-caption text-fg-muted"
            >
              <Trash2 aria-hidden="true" className="size-[13px] opacity-70" />
              {trash ? '완전 삭제' : '삭제'}
            </button>
          </div>
        )}
      </footer>
      <Toast message={toast} onDone={clearToast} />
    </section>
  );
}

// 넣은 날이 오늘이 아니면 그룹 색 (화면정의서 F-11)
function groupText(g: GroupSummary | undefined) {
  return g ? groupAccent(g.color, g.is_default).text : '';
}
