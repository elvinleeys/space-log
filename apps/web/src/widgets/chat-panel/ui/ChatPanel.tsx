'use client';

import type { ChatAction, ConversationListResponse } from '@space-log/shared';
import {
  ArrowLeft,
  ArrowUp,
  CircleHelp,
  MessagesSquare,
  Settings,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { GroupSummary } from '@/entities/group';
import {
  askChat,
  fetchConversation,
  fetchConversations,
  removeConversation,
  saveAnswer,
  unsaveAnswer,
} from '@/features/ask-chat';
import { useQueryUpdate } from '@/shared/lib/useQueryUpdate';
import { guideSpot, GUIDE_TARGET } from '../lib/guide';
import { GUIDE_LINE, type ChatBubble, type GuideSpot } from '../model/types';
import { ChatSettings } from './ChatSettings';
import { ChatThread } from './ChatThread';
import { ReportWindow } from './ReportWindow';
import { ConversationList } from './ConversationList';
import { FaqView } from './FaqView';

type View = 'thread' | 'list' | 'faq' | 'settings';
type Conversation = ConversationListResponse['conversations'][number];

const FAILED = '답을 만들지 못했어요. 잠시 후 다시 시도해 주세요.';
let seq = 0;
const keyOf = () => `b${++seq}`;

/**
 * 물어보기 창 (시안 '챗봇 우주먼지', 화면 08). 아래 탭 FAQ · 대화 · 설정.
 * 나눈 대화가 있으면 목록부터, 없으면 새 대화. 답은 받는 대로 말풍선이 채워진다.
 * 바로가기가 붙은 답이 오면 가리키는 버튼이 챗봇 창에 가려지지 않았을 때 우주먼지가 그 옆으로 날아간다 (guide)
 */
export function ChatPanel({
  groups,
  onClose,
  onShortcut,
  onToast,
  guide,
  onGuide,
}: {
  groups: GroupSummary[];
  onClose: () => void;
  /** 챗봇 밖 기능으로 가는 바로가기 (챗봇 설정은 여기서 탭만 바꾼다) */
  onShortcut: (action: Exclude<ChatAction, 'settings'>) => void;
  onToast: (message: string) => void;
  guide: GuideSpot | null;
  onGuide: (spot: GuideSpot | null) => void;
}) {
  const update = useQueryUpdate();
  const [view, setView] = useState<View>('thread');
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [bubbles, setBubbles] = useState<ChatBubble[]>([]);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState('');
  const abort = useRef<AbortController | null>(null);
  // 창을 연 뒤 목록을 받기 전에 이미 묻거나 새 대화를 시작했으면, 늦게 온 목록이 화면을 목록으로 바꾸지 않게 한다
  const touched = useRef(false);
  const body = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const panel = useRef<HTMLElement>(null);
  const dim = useRef<HTMLDivElement>(null);
  const saving = useRef(new Set<string>());
  // 긴 답 새 창으로 보고 있는 말풍선
  const [reading, setReading] = useState<string | null>(null);
  const readingRef = useRef(reading);
  readingRef.current = reading;
  const chatBox = useCallback(
    () => panel.current?.getBoundingClientRect() ?? null,
    [],
  );

  // 길잡이가 나가 있으면 뒤 덮개에 그 자리만 구멍을 내고 클릭을 통과시킨다 (시안 spotlight)
  useEffect(() => {
    const s = dim.current?.style;
    if (!s) return;
    const mask = guide
      ? `radial-gradient(ellipse 170px 150px at ${guide.x}px ${guide.y}px, transparent 35%, rgba(0,0,0,0.55) 70%, #000 100%)`
      : '';
    s.maskImage = mask;
    s.setProperty('-webkit-mask-image', mask);
    s.pointerEvents = guide ? 'none' : '';
  }, [guide]);

  /** 바로가기가 가리키는 버튼이 보이고 챗봇 창에 가려지지 않으면 길잡이를 보낸다 */
  const fly = (action: ChatAction): boolean => {
    const key = GUIDE_TARGET[action];
    if (!key) return false;
    const target = [
      ...document.querySelectorAll<HTMLElement>(`[data-guide="${key}"]`),
    ]
      .map((el) => el.getBoundingClientRect())
      .find((r) => r.width > 0 && r.height > 0);
    const spot =
      target &&
      guideSpot(target, panel.current?.getBoundingClientRect() ?? null, {
        width: window.innerWidth,
        height: window.innerHeight,
      });
    if (!spot) return false;
    onGuide({ action, ...spot });
    return true;
  };

  const loadList = async () => {
    const list = await fetchConversations();
    setConversations(list);
    return list;
  };
  useEffect(() => {
    let live = true;
    fetchConversations().then((list) => {
      if (!live) return;
      setConversations(list);
      if (list.length)
        setView((v) => (v === 'thread' && !touched.current ? 'list' : v));
    });
    return () => {
      live = false;
      abort.current?.abort();
    };
  }, []);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (readingRef.current) setReading(null);
      else onClose();
    };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  // 새 글이 오면 맨 아래로
  useEffect(() => {
    if (view === 'thread')
      body.current?.scrollTo({ top: body.current.scrollHeight });
  }, [bubbles, busy, view]);

  const patchLast = (f: (b: ChatBubble) => ChatBubble) =>
    setBubbles((all) =>
      all.at(-1)?.role === 'assistant'
        ? [...all.slice(0, -1), f(all.at(-1) as ChatBubble)]
        : all,
    );

  const ask = async (raw: string) => {
    const q = raw.trim();
    if (!q || busy) return;
    touched.current = true;
    setView('thread');
    setText('');
    setBusy(true);
    onGuide(null);
    setBubbles((all) => [
      ...all,
      { key: keyOf(), role: 'user', text: q, sources: [], action: null },
      {
        key: keyOf(),
        role: 'assistant',
        text: '',
        sources: [],
        action: null,
        streaming: true,
      },
    ]);
    const ctrl = new AbortController();
    abort.current = ctrl;
    await askChat(
      q,
      conversationId,
      (e) => {
        if (e.type === 'meta') {
          setConversationId(e.conversation_id);
          patchLast((b) => ({ ...b, sources: e.sources }));
        } else if (e.type === 'delta')
          patchLast((b) => ({ ...b, text: b.text + e.text }));
        else if (e.type === 'done') {
          const flew = !!e.action && fly(e.action);
          patchLast((b) => ({
            ...b,
            streaming: false,
            action: e.action,
            messageId: e.message_id,
            report: e.report ?? null,
            text: flew ? b.text + GUIDE_LINE : b.text,
          }));
        } else
          patchLast((b) => ({
            ...b,
            text: b.text ? `${b.text}\n\n${e.message}` : e.message || FAILED,
            streaming: false,
            failed: true,
          }));
      },
      ctrl.signal,
    );
    if (ctrl.signal.aborted) return;
    // 끝 신호 없이 끊긴 경우
    patchLast((b) =>
      b.streaming
        ? { ...b, streaming: false, failed: !b.text, text: b.text || FAILED }
        : b,
    );
    setBusy(false);
    input.current?.focus();
  };

  const startNew = () => {
    touched.current = true;
    abort.current?.abort();
    setBusy(false);
    setConversationId(null);
    setBubbles([]);
    setView('thread');
  };
  const toList = () => {
    abort.current?.abort();
    setBusy(false);
    void loadList();
    setView('list');
  };
  const openConversation = async (id: string) => {
    const c = await fetchConversation(id);
    if (!c) {
      onToast('대화를 불러오지 못했어요. 다시 시도해 주세요.');
      void loadList();
      return;
    }
    setConversationId(c.conversation_id);
    setBubbles(
      c.messages.map((m) => ({
        key: m.message_id,
        role: m.role,
        text: m.content,
        sources: m.sources,
        action: null,
        messageId: m.role === 'assistant' ? m.message_id : null,
        savedRecordId: m.saved_record_id,
        report: m.report,
      })),
    );
    setView('thread');
  };
  const remove = async (id: string) => {
    setConversations((all) => all.filter((c) => c.conversation_id !== id));
    if (id === conversationId) {
      setConversationId(null);
      setBubbles([]);
    }
    if (!(await removeConversation(id))) void loadList();
  };
  const setSaved = (key: string, id: string | null) =>
    setBubbles((all) =>
      all.map((b) => (b.key === key ? { ...b, savedRecordId: id } : b)),
    );
  /** '기록으로 저장' ↔ 저장 취소. 같은 답을 겹쳐 누르면 무시한다 */
  const toggleSave = async (key: string) => {
    const b = bubbles.find((x) => x.key === key);
    if (!b?.messageId || saving.current.has(key)) return;
    saving.current.add(key);
    if (b.savedRecordId) {
      if (await unsaveAnswer(b.messageId)) {
        setSaved(key, null);
        onToast('저장을 취소했어요');
      } else onToast('저장을 취소하지 못했어요');
    } else {
      const res = await saveAnswer(b.messageId);
      if (res.ok) setSaved(key, res.recordId);
      else onToast(res.message);
    }
    saving.current.delete(key);
  };
  const shortcut = (action: ChatAction) =>
    action === 'settings' ? setView('settings') : onShortcut(action);

  const openRecord = (recordId: string) => {
    update({ record: recordId });
    onClose();
  };
  const chatTab = () =>
    bubbles.length || !conversations.length ? setView('thread') : toList();

  const firstQuestion = bubbles.find((b) => b.role === 'user')?.text;
  const title =
    view === 'settings'
      ? '설정'
      : view === 'faq'
        ? '자주 묻는 질문'
        : view === 'list'
          ? '대화'
          : (firstQuestion ?? '우주먼지');
  const tabs = [
    {
      key: 'faq',
      label: 'FAQ',
      Icon: CircleHelp,
      on: view === 'faq',
      go: () => setView('faq'),
    },
    {
      key: 'chat',
      label: '대화',
      Icon: MessagesSquare,
      on: view === 'thread' || view === 'list',
      go: chatTab,
    },
    {
      key: 'settings',
      label: '설정',
      Icon: Settings,
      on: view === 'settings',
      go: () => setView('settings'),
    },
  ];
  const canSend = !!text.trim() && !busy;
  const readingBubble = reading
    ? bubbles.find((b) => b.key === reading)
    : undefined;
  // 시안: 말풍선이 있는 대화만 뒤로 버튼, 새 대화·목록은 우주먼지 점, FAQ·설정은 제목만
  const back = view === 'thread' && bubbles.length > 0;
  const orb = !back && (view === 'thread' || view === 'list');

  return (
    <>
      <div
        ref={dim}
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 z-[41] bg-[rgba(0,0,0,0.4)] backdrop-blur-[4px] max-compact:hidden"
      />
      <section
        ref={panel}
        role="dialog"
        aria-label="우주먼지에게 물어보기"
        className={`fixed bottom-[84px] left-1/2 z-[42] flex max-h-[calc(100dvh-108px)] w-[440px] max-w-[calc(100%-48px)] -translate-x-1/2 flex-col overflow-hidden rounded-window border border-[rgba(255,255,255,0.14)] bg-chat shadow-float max-wide:w-[400px] max-compact:inset-0 max-compact:z-[70] max-compact:h-dvh max-compact:max-h-none max-compact:w-full max-compact:max-w-none max-compact:translate-x-0 max-compact:rounded-none max-compact:border-0 ${view === 'faq' ? 'h-auto' : 'h-[560px]'}`}
      >
        <header className="flex flex-none items-center gap-2.5 border-b border-[rgba(255,255,255,0.1)] p-3">
          {/* 시안: 새 대화(말풍선 없음)는 뒤로 버튼 대신 우주먼지 점 */}
          {back && (
            <button
              type="button"
              aria-label="대화 목록"
              onClick={toList}
              className="grid size-10 flex-none place-items-center rounded-[12px] border border-line-control bg-field"
            >
              <ArrowLeft aria-hidden="true" className="size-4" />
            </button>
          )}
          {orb && (
            <span
              aria-hidden="true"
              className="size-7 flex-none rounded-full bg-[radial-gradient(circle,#fff_0%,rgba(255,255,255,0.35)_30%,transparent_70%)]"
            />
          )}
          <span className="min-w-0 flex-1 truncate text-[17px] font-semibold">
            {title}
          </span>
          <button
            type="button"
            aria-label="챗봇 닫기"
            onClick={onClose}
            className="grid size-8 flex-none place-items-center rounded-full hover:bg-hover"
          >
            {/* 시안 x.svg는 14px 칸을 꽉 채운 모양이라 lucide 아이콘을 두 배로 그린다 */}
            <X
              aria-hidden="true"
              strokeWidth={1.5}
              className="size-7 opacity-80"
            />
          </button>
        </header>

        {view === 'thread' && (
          <>
            <div
              ref={body}
              aria-live="polite"
              className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-4"
            >
              <ChatThread
                bubbles={bubbles}
                busy={busy}
                onAsk={ask}
                onOpenRecord={openRecord}
                onOpenFaq={() => setView('faq')}
                onAction={shortcut}
                onToggleSave={(key) => void toggleSave(key)}
                onRead={setReading}
              />
            </div>
            <form
              className="relative flex-none p-3"
              onSubmit={(e) => {
                e.preventDefault();
                void ask(text);
              }}
            >
              <textarea
                ref={input}
                rows={1}
                maxLength={400}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  // 한글 조합 중 Enter는 글자 확정이라 보내지 않는다
                  if (
                    e.key === 'Enter' &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    void ask(text);
                  }
                }}
                placeholder="기록이나 사용법을 물어보세요"
                aria-label="우주먼지에게 물어보기"
                className="block [field-sizing:content] max-h-28 min-h-[52px] w-full resize-none rounded-[26px] border border-[rgba(255,255,255,0.18)] bg-field py-[15px] pr-14 pl-4 text-caption placeholder:text-placeholder focus:border-link focus:outline-none"
              />
              <button
                type="submit"
                aria-label="묻기"
                disabled={!canSend}
                className={`absolute right-5 bottom-5 grid size-9 place-items-center rounded-full ${canSend ? 'bg-[rgba(255,255,255,0.16)]' : 'bg-transparent'}`}
              >
                <ArrowUp
                  aria-hidden="true"
                  className={`size-4 ${canSend ? '' : 'opacity-40'}`}
                />
              </button>
            </form>
          </>
        )}
        {view === 'faq' && <FaqView onBack={chatTab} onAction={shortcut} />}
        {view === 'list' && (
          <ConversationList
            items={conversations}
            onOpen={openConversation}
            onRemove={remove}
            onNew={startNew}
          />
        )}
        {view === 'settings' && <ChatSettings groups={groups} />}

        <nav className="grid flex-none grid-cols-3 gap-1.5 border-t border-[rgba(255,255,255,0.1)] px-2 py-1.5">
          {tabs.map(({ key, label, Icon, on, go }) => (
            <button
              key={key}
              type="button"
              aria-current={on ? 'page' : undefined}
              onClick={go}
              className={`flex h-11 items-center justify-center gap-1.5 rounded-full text-caption font-semibold ${on ? 'bg-[rgba(255,255,255,0.12)] text-fg' : 'text-[rgba(255,255,255,0.6)] hover:text-fg'}`}
            >
              <Icon aria-hidden="true" className="size-4" />
              {label}
            </button>
          ))}
        </nav>
      </section>
      {readingBubble?.report && (
        <ReportWindow
          report={readingBubble.report}
          saved={!!readingBubble.savedRecordId}
          chatBox={chatBox}
          onToggleSave={() => void toggleSave(readingBubble.key)}
          onToast={onToast}
          onClose={() => setReading(null)}
        />
      )}
    </>
  );
}
