'use client';

import { Plus, Upload, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatAction } from '@space-log/shared';
import type { GroupSummary } from '@/entities/group';
import {
  AddRecordDialog,
  seedFromTransfer,
  type AddSeed,
} from '@/features/add-record';
import { rememberView } from '@/features/switch-view';
import { useQueryUpdate } from '@/shared/lib/useQueryUpdate';
import { Toast } from '@/shared/ui/Toast';
import { ChatPanel, GuideOrb, type GuideSpot } from '@/widgets/chat-panel';
import { HOME_TOAST_EVENT } from '@/widgets/record-detail';
import {
  ASK_POS_KEY,
  clampOffset,
  isDrag,
  restoreOffset,
  type Offset,
} from '../lib/askDrag';
import { FOCUS_SEARCH_EVENT } from '../lib/homeEvents';

const TIP_OFF = 'spacelog:ask-tip-off';

const viewport = () => ({
  width: window.innerWidth,
  height: window.innerHeight,
});

const typing = (t: EventTarget | null) =>
  t instanceof HTMLElement &&
  (t.isContentEditable || !!t.closest('input, textarea, select'));

/**
 * 하단 버튼: + 기록 넣기, 물어보기 (시안 '웹에서 기록 넣기', '챗봇 버튼').
 * 화면에 파일·글을 끌어다 놓거나 붙여넣어도 기록 넣기 창이 2단계로 열린다 (입력칸에 있을 때는 가로채지 않는다)
 */
export function HomeActions({
  noRecords,
  groups,
  groupId,
}: {
  /** 기록이 하나도 없음 (N1·N3): 물어보기 말풍선이 '기능을 안내해요' */
  noRecords: boolean;
  groups: GroupSummary[];
  /** 목록 창에서 고른 그룹. 있으면 넣을 그룹의 기본값 */
  groupId: string | null;
}) {
  const router = useRouter();
  const update = useQueryUpdate();
  const [seed, setSeed] = useState<AddSeed | null>(null);
  const saved = useRef(false);
  // 뒤로 가기 때 Next가 먼저 화면을 다시 그리며 update가 바뀌어도 popstate 등록이 풀리지 않게 ref로 읽는다
  const afterSave = useRef(() => {});
  afterSave.current = () => {
    // 넣으면 첫 진입 규칙('오늘')으로 돌아가 새 기록을 보여 준다 (N7)
    update({ period: null, from: null, to: null });
    router.refresh();
  };

  // 창을 열 때 방문 기록을 하나 쌓아 휴대폰 뒤로 가기로 닫히게 한다 (주소는 그대로). 닫기·넣기도 뒤로 가기로 닫는다
  const open = useCallback((next: AddSeed) => {
    window.history.pushState({ ...window.history.state, addRecord: true }, '');
    setSeed(next);
  }, []);
  const close = () => {
    if (window.history.state?.addRecord) window.history.back();
    else setSeed(null);
  };
  useEffect(() => {
    if (!seed) return;
    const pop = () => {
      setSeed(null);
      if (!saved.current) return;
      saved.current = false;
      afterSave.current();
    };
    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  }, [seed]);
  // 물어보기 말풍선: X로 닫으면 이 기기에서는 다시 띄우지 않는다 (F-18). 저장소를 못 쓰면 이번만 닫힌다
  const [tip, setTip] = useState(false);
  useEffect(() => {
    let off = false;
    try {
      off = localStorage.getItem(TIP_OFF) === '1';
    } catch {
      // 저장소를 못 쓰면 띄운다
    }
    setTip(!off);
  }, []);
  const closeTip = () => {
    setTip(false);
    try {
      localStorage.setItem(TIP_OFF, '1');
    } catch {
      // 저장하지 못해도 이번에는 닫힌다
    }
  };
  const [dragging, setDragging] = useState(false);
  const [chat, setChat] = useState(false);
  // 우주먼지 길잡이 자리 (챗봇 답의 바로가기가 가리키는 버튼 옆). 챗봇을 닫으면 물어보기 버튼으로 돌아온다
  const [guide, setGuide] = useState<GuideSpot | null>(null);
  const closeChat = useCallback(() => {
    setChat(false);
    setGuide(null);
  }, []);

  // 물어보기 버튼 끌어 옮기기 (시안 '챗봇 버튼', F-18): 위치는 ref로 transform만 바꾼다
  const askWrap = useRef<HTMLDivElement>(null);
  const askBtn = useRef<HTMLButtonElement>(null);
  const offset = useRef<Offset>({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; base: Offset } | null>(null);
  const moved = useRef(false);
  const applyOffset = useCallback((o: Offset) => {
    offset.current = o;
    if (askWrap.current)
      askWrap.current.style.transform =
        o.x || o.y ? `translate(${o.x}px, ${o.y}px)` : '';
  }, []);
  /** 옮기기 전 제자리 사각형 */
  const homeBox = useCallback(() => {
    const r = askWrap.current?.getBoundingClientRect();
    if (!r) return null;
    const { x, y } = offset.current;
    return {
      left: r.left - x,
      top: r.top - y,
      right: r.right - x,
      bottom: r.bottom - y,
    };
  }, []);
  const resetAsk = useCallback(() => {
    applyOffset({ x: 0, y: 0 });
    try {
      localStorage.removeItem(ASK_POS_KEY);
    } catch {
      // 저장소를 못 쓰면 이번만 제자리
    }
  }, [applyOffset]);
  // 기억한 자리로 시작하고, 화면이 줄어 밖으로 나가면 제자리 (시안)
  useEffect(() => {
    const check = (raw: string | null) => {
      const home = homeBox();
      if (!home) return;
      const o = restoreOffset(raw, home, viewport());
      if (o) applyOffset(o);
      else if (raw) resetAsk();
    };
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(ASK_POS_KEY);
    } catch {
      // 저장소를 못 쓰면 제자리
    }
    check(raw);
    const resize = () => {
      const { x, y } = offset.current;
      if (x || y) check(JSON.stringify(offset.current));
    };
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [applyOffset, homeBox, resetAsk]);
  const askHome = useCallback(() => {
    const r = askBtn.current?.getBoundingClientRect();
    return r ? { x: (r.left + r.right) / 2, y: r.top + 24 } : null;
  }, []);

  // 챗봇 바로가기: 챗봇을 닫고 그 기능을 연다 (시안 acts)
  const shortcut = (action: Exclude<ChatAction, 'settings'>) => {
    closeChat();
    if (action === 'add') open({ step: 'pick', files: [], text: '' });
    else if (action === 'search')
      window.dispatchEvent(new Event(FOCUS_SEARCH_EVENT));
    else if (action === 'unsorted') {
      // List '분류 안 된 기록' 그룹 → 빠른 분류 카드에서 옮긴다
      const home = groups.find((g) => g.is_default);
      rememberView('list');
      update({
        view: 'list',
        group: home?.group_id ?? null,
        period: 'all',
        from: null,
        to: null,
      });
    } else if (action === 'space') {
      rememberView('space');
      update({ view: 'space' });
    } else update({ period: action, from: null, to: null });
  };

  // 화면이 바뀌어 사라진 곳(기록 상세 지우기 등)이 남기는 안내
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);
  useEffect(() => {
    const show = (e: Event) => setToast((e as CustomEvent<string>).detail);
    window.addEventListener(HOME_TOAST_EVENT, show);
    return () => window.removeEventListener(HOME_TOAST_EVENT, show);
  }, []);

  // 그룹 창의 '기록 추가하기' (빈 그룹): 지금 보던 그룹을 고른 채로 1단계를 연다
  useEffect(() => {
    const add = () => open({ step: 'pick', files: [], text: '' });
    window.addEventListener('spacelog:add-record', add);
    return () => window.removeEventListener('spacelog:add-record', add);
  }, [open]);

  useEffect(() => {
    if (seed) return; // 열린 창이 직접 받는다
    // 화면 안에서 시작한 끌기(글자 선택 등)는 받지 않는다
    let local = false;
    let depth = 0;
    const accepts = (e: DragEvent) => {
      const types = [...(e.dataTransfer?.types ?? [])];
      return (
        types.includes('Files') ||
        types.includes('text/uri-list') ||
        (types.includes('text/plain') && !local)
      );
    };
    const start = () => (local = true);
    const end = () => (local = false);
    const enter = (e: DragEvent) => {
      if (!accepts(e)) return;
      depth += 1;
      setDragging(true);
    };
    const leave = () => {
      depth = Math.max(0, depth - 1);
      if (!depth) setDragging(false);
    };
    const paste = (e: ClipboardEvent) => {
      if (typing(e.target)) return;
      const next = seedFromTransfer(e.clipboardData);
      if (next) {
        e.preventDefault();
        open(next);
      }
    };
    const over = (e: DragEvent) => {
      if (accepts(e)) e.preventDefault();
    };
    const drop = (e: DragEvent) => {
      depth = 0;
      setDragging(false);
      if (!accepts(e)) return;
      e.preventDefault();
      const next = seedFromTransfer(e.dataTransfer);
      if (next) open(next);
    };
    const on = [
      ['paste', paste],
      ['dragstart', start],
      ['dragend', end],
      ['dragenter', enter],
      ['dragleave', leave],
      ['dragover', over],
      ['drop', drop],
    ] as const;
    for (const [k, f] of on) document.addEventListener(k, f as EventListener);
    return () => {
      for (const [k, f] of on)
        document.removeEventListener(k, f as EventListener);
      setDragging(false);
    };
  }, [seed, open]);

  const fallback =
    groups.find((g) => g.is_default)?.group_id ?? groups[0]?.group_id ?? '';
  const current = groupId ? groups.find((g) => g.group_id === groupId) : null;
  const defaultGroupId = current?.group_id ?? fallback;

  return (
    <>
      {/* 끌어다 놓는 중 (시안: 화면 가장자리 16px 안쪽 점선 틀, 검정 72%) */}
      {dragging && (
        <div className="pointer-events-none fixed inset-4 z-40 flex flex-col items-center justify-center gap-2.5 rounded-window border-2 border-dashed border-link bg-[rgba(0,0,0,0.72)] px-4 text-center break-keep">
          <Upload aria-hidden="true" className="size-7" />
          <span className="text-[28px] leading-[1.2] font-semibold">
            놓으면 기록 넣기 창이 열려요
          </span>
          <span className="text-caption text-fg-muted">
            {current
              ? `${current.name} 그룹으로 넣을 준비를 해요`
              : '제목과 메모를 적고, 그룹을 고를 수 있어요'}
          </span>
        </div>
      )}
      {/* 모바일 사이드바를 열면 숨긴다 (F-25) */}
      {/* 물어보기 창이 열리면 덮개 위로 올리고, 760px 미만(창이 전체 화면)에서는 숨긴다 */}
      <div
        className={`fixed bottom-safe-[24px] left-1/2 flex -translate-x-1/2 gap-3 group-data-drawer/shell:hidden ${chat ? 'z-[43] max-compact:hidden' : 'z-20'}`}
      >
        <button
          type="button"
          data-guide="add"
          onClick={() => open({ step: 'pick', files: [], text: '' })}
          className={`flex h-11 items-center gap-2 rounded-full bg-accent px-[18px] text-caption whitespace-nowrap transition-transform duration-200 ease-press active:scale-95 ${chat && guide?.action !== 'add' ? 'invisible' : ''}`}
        >
          <Plus aria-hidden="true" className="size-4" />
          <span className="font-semibold">기록 넣기</span>
          <span className="text-tiny opacity-80 max-compact:hidden">
            끌어다 놓기 · 붙여넣기
          </span>
        </button>
        <div ref={askWrap} className="relative">
          <button
            ref={askBtn}
            type="button"
            aria-expanded={chat}
            title="눌러서 물어보기 · 끌어서 옮기기 · 두 번 눌러 제자리로"
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              drag.current = {
                x: e.clientX,
                y: e.clientY,
                base: offset.current,
              };
              moved.current = false;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d) return;
              const dx = e.clientX - d.x;
              const dy = e.clientY - d.y;
              if (!moved.current && !isDrag(dx, dy)) return;
              moved.current = true;
              const home = homeBox();
              if (home)
                applyOffset(
                  clampOffset(
                    { x: d.base.x + dx, y: d.base.y + dy },
                    home,
                    viewport(),
                  ),
                );
            }}
            onPointerUp={() => {
              drag.current = null;
              if (!moved.current) return;
              try {
                localStorage.setItem(
                  ASK_POS_KEY,
                  JSON.stringify(offset.current),
                );
              } catch {
                // 저장하지 못해도 이번에는 옮긴 자리
              }
            }}
            onPointerCancel={() => {
              drag.current = null;
            }}
            onClick={() => {
              // 끈 뒤의 클릭은 챗봇을 열지 않는다
              if (moved.current) {
                moved.current = false;
                return;
              }
              if (chat) closeChat();
              else setChat(true);
            }}
            onDoubleClick={resetAsk}
            className="flex h-11 cursor-grab touch-none items-center gap-1.5 rounded-full border border-line-control bg-table pr-[18px] pl-1 text-caption whitespace-nowrap transition-transform duration-200 ease-press select-none active:scale-95 active:cursor-grabbing"
          >
            <span
              aria-hidden="true"
              className="size-9 rounded-full bg-[radial-gradient(circle,#fff_0%,rgba(255,255,255,0.35)_30%,transparent_70%)]"
            />
            물어보기
          </button>
          {/* 물어보기 위 말풍선 (시안 '물어보기 안내 말풍선'). 기록이 없으면 기능 안내, 있으면 기록 찾기 */}
          {tip && !chat && (
            <div
              role="status"
              data-ask-tip
              className="absolute bottom-14 left-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded-[11px] bg-tip py-1 pr-1 pl-3 whitespace-nowrap"
            >
              <span className="text-small leading-[1.3] font-semibold text-ink">
                {noRecords ? '기능을 안내해요' : '기록을 찾아봐요'}
              </span>
              <button
                type="button"
                onClick={closeTip}
                aria-label="안내 닫기"
                className="grid size-7 place-items-center rounded-full text-ink hover:bg-[rgba(0,0,0,0.06)]"
              >
                <X aria-hidden="true" className="size-3.5 opacity-70" />
              </button>
              <i
                aria-hidden="true"
                className="absolute -bottom-1 left-1/2 block size-[9px] -translate-x-1/2 rotate-45 bg-tip"
              />
            </div>
          )}
        </div>
      </div>

      {seed && (
        <AddRecordDialog
          seed={seed}
          groups={groups}
          defaultGroupId={defaultGroupId}
          hint={current ? `${current.name} 그룹에 넣어요` : undefined}
          onClose={close}
          onSaved={() => {
            saved.current = true;
            if (window.history.state?.addRecord) window.history.back();
            else {
              setSeed(null);
              saved.current = false;
              afterSave.current();
            }
          }}
        />
      )}
      {chat && (
        <ChatPanel
          groups={groups}
          onClose={closeChat}
          onShortcut={shortcut}
          onToast={setToast}
          guide={guide}
          onGuide={setGuide}
        />
      )}
      <GuideOrb spot={guide} home={askHome} />
      <Toast message={toast} onDone={clearToast} />
    </>
  );
}
