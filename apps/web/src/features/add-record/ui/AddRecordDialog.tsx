'use client';

import {
  collectRecord,
  compressImageIfNeeded,
  fileExtension,
  MAX_FILES_PER_RECORD,
} from '@space-log/shared';
import {
  Check,
  ChevronDown,
  FileText,
  Link2,
  Paperclip,
  PenLine,
  Sparkles,
  StickyNote,
  Upload,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { GroupDot, type GroupSummary } from '@/entities/group';
import { Toast } from '@/shared/ui/Toast';
import {
  buildRequest,
  classifyLink,
  filesProblem,
  itemProblems,
  splitText,
  type Item,
} from '../lib/buildRequest';
import { textFromTransfer } from '../lib/transfer';
import type { AddSeed } from '../model/addSeed';

const FAIL = '기록을 저장하지 못했어요. 넣은 내용은 그대로 있어요.';
// 파일을 담자마자 끝나도 준비 화면이 깜빡이지 않게 이만큼은 보여 준다
const MIN_PREPARE_MS = 500;
const DOT_DELAYS = [
  '[animation-delay:0s]',
  '[animation-delay:0.16s]',
  '[animation-delay:0.32s]',
];
const pill =
  'flex h-10 flex-none items-center rounded-full text-caption transition-transform duration-200 ease-press active:scale-95';

const sizeText = (n: number) =>
  n >= 1024 * 1024
    ? `${(n / 1024 / 1024).toFixed(1)}MB`
    : `${Math.max(1, Math.round(n / 1024))}KB`;

/** 10MB를 넘는 jpg·png는 담을 때 줄인다 (원본은 사용자 컴퓨터에 남는다). 줄이지 못하면 원래 파일로 두고 목록에서 막는다 */
async function prepare(list: File[]) {
  const done = await Promise.all(
    list.map(async (f) => {
      const r = await compressImageIfNeeded(f).catch(() => null);
      return r?.ok ? r.file : f;
    }),
  );
  return done;
}

const count = (files: File[], text: string) => {
  const parts = text ? splitText(text) : [];
  return {
    files: files.length,
    links: parts.filter((p) => p.kind === 'link').length,
    texts: parts.filter((p) => p.kind === 'text').length,
  };
};

/** 준비 화면 둘째 줄 (시안: '파일 n개를 읽고 있어요', '링크 1개를…', '글 1개를…') */
function readingText(files: File[], text: string) {
  const c = count(files, text);
  const n = c.files + c.links + c.texts;
  const what =
    c.files === n
      ? '파일'
      : c.links === n
        ? '링크'
        : c.texts === n
          ? '글'
          : '내용';
  return `${what} ${n}개를 읽고 있어요`;
}

/** 항목 오른쪽 작은 글자: 'TXT · 1KB', '링크 · youtube.com', '텍스트 · 27자' */
function itemMeta(it: Item<File>) {
  if (it.kind === 'file')
    return `${fileExtension(it.file.name).toUpperCase()} · ${sizeText(it.file.size)}`;
  if (it.kind === 'link') return `링크 · ${classifyLink(it.url)?.host ?? ''}`;
  return `텍스트 · ${[...it.text].length}자`;
}

/** 넣을 내용 머리글 (시안) */
function listHeader(items: Item<File>[]) {
  const files = items.flatMap((i) => (i.kind === 'file' ? [i.file] : []));
  if (files.length === items.length) {
    const total = files.reduce((s, f) => s + f.size, 0);
    return `파일 ${files.length}/${MAX_FILES_PER_RECORD} · ${sizeText(total)} / 50MB${files.length > 1 ? ' · 한 기록으로 묶어 넣어요' : ''}`;
  }
  if (items.length === 1)
    return `${items[0].kind === 'link' ? '링크' : '글'} 1개 · 메모는 위 칸에 따로 남겨요`;
  return `넣을 내용 ${items.length}개`;
}

/** 메모 칸 안내 (시안) */
function memoPlaceholder(items: Item<File>[]) {
  if (!items.length) return '이 기록에 남길 메모를 적어 보세요';
  const allFiles = items.every((i) => i.kind === 'file');
  if (items.length > 1)
    return `묶은 ${allFiles ? '파일' : '기록'}들에 대한 메모를 남겨 보세요 (없어도 Enter로 넣어요)`;
  return `이 ${allFiles ? '파일' : '기록'}에 대한 메모를 남겨 보세요 (없어도 Enter로 넣어요)`;
}

/**
 * 기록 넣기 창 (screens/05-add-record.md, 시안 '웹에서 기록 넣기').
 * 1단계 '무엇을 넣을까요?'에서 [파일 올리기] / [메모 쓰기]를 고르고, 파일을 담는 동안 준비 화면, 2단계에서 제목·메모·파일·그룹을 확인해 '넣기'로 저장한다.
 * shortcut: AI 그룹 추천(2순위)은 아직 없다. 붙이면 준비 화면 문구를 시안('알맞은 그룹을 찾고 있어요')으로 바꾸고 추천 그룹을 미리 고른다
 */
export function AddRecordDialog({
  seed,
  groups,
  defaultGroupId,
  hint,
  onClose,
  onSaved,
}: {
  seed: AddSeed;
  groups: GroupSummary[];
  defaultGroupId: string;
  /** 넣기 버튼 옆 안내 (예: '제품 기획 그룹에 넣어요') */
  hint?: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [step, setStep] = useState<'pick' | 'prepare' | 'form'>(
    seed.files.length || seed.text ? 'prepare' : seed.step,
  );
  const [items, setItems] = useState<Item<File>[]>([]);
  // 준비 화면 둘째 줄 ('파일 2개를 읽고 있어요')
  const [reading, setReading] = useState(readingText(seed.files, seed.text));
  const [memo, setMemo] = useState('');
  const [title, setTitle] = useState('');
  const [groupId, setGroupId] = useState(defaultGroupId);
  const [groupOpen, setGroupOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);
  const picker = useRef<HTMLInputElement>(null);
  const memoRef = useRef<HTMLTextAreaElement>(null);
  const titleId = useId();

  // 파일·붙여넣은 글을 담는다: 준비 화면을 거쳐 '넣을 내용' 목록에 붙는다 (시안 F-17 ④)
  const add = useCallback(async (files: File[], text = '') => {
    if (!files.length && !text) return;
    setReading(readingText(files, text));
    setStep('prepare');
    const [ready] = await Promise.all([
      prepare(files),
      new Promise((r) => setTimeout(r, MIN_PREPARE_MS)),
    ]);
    setItems((v) => [
      ...v,
      ...ready.map((file) => ({ kind: 'file' as const, file })),
      ...(text ? (splitText(text) as Item<File>[]) : []),
    ]);
    setStep('form');
  }, []);

  // 끌어다 놓기·붙여넣기로 연 내용도 준비 화면을 거친다 (개발 모드의 effect 두 번 실행에도 한 번만)
  const seeded = useRef(false);
  useEffect(() => {
    if (seeded.current) return;
    seeded.current = true;
    void add(seed.files, seed.text);
  }, [add, seed.files, seed.text]);

  // 2단계가 열리면 메모 칸에 포커스
  useEffect(() => {
    if (step === 'form') memoRef.current?.focus();
  }, [step]);

  // 창이 열려 있는 동안 붙여넣기: 파일·글 모두 '넣을 내용'에 담는다 (입력칸 안에 붙인 글은 그 칸에 둔다)
  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      const list = [...(e.clipboardData?.files ?? [])];
      if (list.length) {
        e.preventDefault();
        void add(list);
        return;
      }
      const t = e.target as HTMLElement | null;
      if (t?.closest('input, textarea')) return;
      const text = e.clipboardData?.getData('text/plain').trim();
      if (text) {
        e.preventDefault();
        void add([], text);
      }
    };
    const key = (e: KeyboardEvent) =>
      e.key === 'Escape' && !saving && onClose();
    document.addEventListener('paste', paste);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('paste', paste);
      document.removeEventListener('keydown', key);
    };
  }, [add, onClose, saving]);

  const request = buildRequest({ title, memo, items, groupId });
  const files = items.flatMap((i) => (i.kind === 'file' ? [i.file] : []));
  const problems = itemProblems(items);
  const listProblem = filesProblem(files);
  const group = groups.find((g) => g.group_id === groupId);

  const save = async () => {
    if (!request || saving) return;
    setSaving(true);
    try {
      await collectRecord(request, files, {
        baseUrl: window.location.origin,
      });
      onSaved();
    } catch (e) {
      console.warn('[add-record] 저장 실패:', e);
      setToast(FAIL);
      setSaving(false);
    }
  };

  // Enter로 넣기, Shift+Enter로 줄바꿈 (한글 조합 중 Enter는 넘긴다)
  const enter = (e: ReactKeyboardEvent) => {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return;
    e.preventDefault();
    void save();
  };
  const close = () => !saving && onClose();
  // 창 밖(덮개)에 놓아도 받는다. 막지 않으면 브라우저가 파일을 열어 버린다
  const dropProps = {
    onDragOver: (e: DragEvent<HTMLElement>) => e.preventDefault(),
    onDrop: (e: DragEvent<HTMLElement>) => {
      e.preventDefault();
      const list = [...e.dataTransfer.files];
      void add(list, list.length ? '' : textFromTransfer(e.dataTransfer));
    },
  };

  return (
    <>
      {/* 뒤 덮개 (시안: 검정 40% + 흐림 4px). 누르면 닫는다 */}
      <div
        aria-hidden="true"
        onClick={close}
        {...dropProps}
        className="fixed inset-0 z-40 bg-overlay backdrop-blur-[4px]"
      />
      {/* 창은 하단 버튼(기록 넣기·물어보기) 바로 위 가운데에 붙는다. 760px 미만은 화면 가득 */}
      <div
        className="pointer-events-none fixed inset-x-6 top-6 bottom-safe-[84px] z-50 flex items-end justify-center max-compact:inset-0"
        {...dropProps}
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="pointer-events-auto flex h-[560px] max-h-full w-[440px] max-w-full [scrollbar-width:none] flex-col gap-3 overflow-y-auto rounded-window border border-line-strong bg-panel p-4 shadow-float max-wide:w-[400px] max-compact:size-full max-compact:max-h-none max-compact:rounded-none max-compact:border-0 max-compact:px-4 max-compact:pt-[max(20px,env(safe-area-inset-top))] max-compact:pb-[max(20px,env(safe-area-inset-bottom))]"
        >
          <div className="flex flex-none items-center gap-2">
            <h2 id={titleId} className="flex-1 text-caption font-semibold">
              기록 넣기
            </h2>
            <button
              type="button"
              onClick={close}
              aria-label="닫기"
              className="grid size-8 flex-none place-items-center rounded-full hover:bg-hover"
            >
              <X aria-hidden="true" className="size-3.5 opacity-80" />
            </button>
          </div>

          <input
            ref={picker}
            type="file"
            multiple
            hidden
            aria-label="기록으로 넣을 파일"
            accept=".csv,.txt,.md,.jpeg,.jpg,.png,.svg,.html,.pdf"
            onChange={(e) => {
              void add([...(e.target.files ?? [])]);
              e.target.value = '';
            }}
          />

          {step === 'pick' && (
            <>
              <div className="flex flex-none flex-col gap-1 px-1 pt-1 pb-2">
                <p className="text-tagline font-semibold">무엇을 넣을까요?</p>
                <p className="text-caption text-fg-muted">
                  파일을 넣으면 AI가 알맞은 그룹을 찾아요
                </p>
              </div>
              <button
                type="button"
                onClick={() => picker.current?.click()}
                className="flex min-h-[120px] flex-1 items-center gap-4 rounded-card-lg border-[1.5px] border-dashed border-field-line bg-card p-5 text-left transition-colors hover:bg-hover"
              >
                <span className="grid size-12 flex-none place-items-center rounded-full bg-accent">
                  <Upload aria-hidden="true" className="size-5" />
                </span>
                <span className="flex flex-col gap-1">
                  <span className="text-body-lg font-semibold">
                    파일 올리기
                  </span>
                  <span className="text-caption text-fg-muted">
                    끌어다 놓기 · 눌러서 고르기 · 붙여넣기
                    <br />
                    최대 10개 · 파일당 10MB · 합계 50MB
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => setStep('form')}
                className="flex min-h-[120px] flex-1 items-center gap-4 rounded-card-lg border border-selected bg-card-2 p-5 text-left transition-colors hover:bg-hover"
              >
                <span className="grid size-12 flex-none place-items-center rounded-full bg-selected">
                  <PenLine aria-hidden="true" className="size-5" />
                </span>
                <span className="flex flex-col gap-1">
                  <span className="text-body-lg font-semibold">메모 쓰기</span>
                  <span className="text-caption text-fg-muted">
                    파일 없이 메모만 남겨요
                  </span>
                </span>
              </button>
            </>
          )}

          {step === 'prepare' && (
            // 시안 '기록 넣기 · 추천 중' 모양. 추천이 붙기 전에는 파일을 준비(큰 이미지 줄이기)하는 동안만 보인다
            <div
              role="status"
              aria-live="polite"
              className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 text-center"
            >
              <span className="grid size-14 place-items-center rounded-full bg-tile">
                <Sparkles aria-hidden="true" className="size-[22px]" />
              </span>
              <span className="text-body font-semibold">
                파일을 준비하고 있어요
              </span>
              <span className="text-caption text-fg-muted">{reading}</span>
              <span aria-hidden="true" className="inline-flex gap-1">
                {DOT_DELAYS.map((d) => (
                  <i
                    key={d}
                    className={`block size-1.5 animate-dot-bounce rounded-full bg-fg ${d}`}
                  />
                ))}
              </span>
            </div>
          )}

          {step === 'form' && (
            <>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={enter}
                maxLength={60}
                aria-label="기록 제목"
                placeholder="제목 (비우면 첫 줄이나 파일 이름으로)"
                className="h-11 w-full flex-none rounded-card border border-line-control bg-transparent px-3.5 text-caption outline-none placeholder:text-placeholder focus:border-link max-compact:text-body"
              />
              <textarea
                ref={memoRef}
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                onKeyDown={enter}
                aria-label="메모"
                placeholder={memoPlaceholder(items)}
                className="h-[84px] min-h-[84px] w-full flex-none resize-none rounded-card-lg border-[1.5px] border-dashed border-field-line bg-transparent px-3.5 py-3 text-caption leading-normal outline-none placeholder:text-placeholder focus:border-solid focus:border-link max-compact:h-auto max-compact:min-h-[200px] max-compact:flex-auto max-compact:text-body"
              />

              {items.length > 0 && (
                <div
                  role="list"
                  aria-label="넣을 내용"
                  className="flex flex-none flex-col gap-1"
                >
                  <span
                    className={`px-1 pb-0.5 text-tiny ${listProblem ? 'text-error' : 'text-fg-muted'}`}
                  >
                    {listProblem ?? listHeader(items)}
                  </span>
                  {items.map((it, i) => {
                    const problem = problems[i];
                    const Icon =
                      it.kind === 'file'
                        ? FileText
                        : it.kind === 'link'
                          ? Link2
                          : StickyNote;
                    const label =
                      it.kind === 'file'
                        ? it.file.name
                        : it.kind === 'link'
                          ? it.url
                          : it.text.split('\n')[0];
                    return (
                      <div
                        role="listitem"
                        key={i}
                        className="flex h-11 flex-none items-center gap-2.5 rounded-card bg-field pr-1.5 pl-3"
                      >
                        <Icon
                          aria-hidden="true"
                          className="size-[15px] flex-none opacity-80"
                        />
                        <span className="min-w-0 flex-1 truncate text-caption">
                          {label}
                        </span>
                        <span
                          className={`text-tiny whitespace-nowrap ${problem ? 'text-error' : 'text-fg-muted'}`}
                        >
                          {problem ?? itemMeta(it)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setItems((v) => v.filter((_, j) => j !== i))
                          }
                          aria-label={`${label} 빼기`}
                          title="빼기"
                          className="-my-1.5 -mr-2 grid size-11 flex-none place-items-center rounded-full hover:bg-selected"
                        >
                          <X
                            aria-hidden="true"
                            className="size-[13px] opacity-75"
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-none flex-col gap-1.5">
                <button
                  type="button"
                  aria-expanded={groupOpen}
                  aria-label="넣을 그룹 고르기"
                  onClick={() => setGroupOpen((v) => !v)}
                  className="flex h-11 w-full min-w-0 items-center gap-2.5 rounded-card border border-line-control pr-3 pl-3.5 text-left text-caption"
                >
                  <span className="flex-none text-tiny text-fg-muted">
                    그룹
                  </span>
                  {group && (
                    <>
                      <GroupDot
                        color={group.color}
                        isDefault={group.is_default}
                      />
                      <span className="min-w-0 flex-1 truncate font-semibold">
                        {group.name}
                      </span>
                    </>
                  )}
                  <ChevronDown
                    aria-hidden="true"
                    className={`ml-auto size-4 flex-none opacity-70 transition-transform duration-200 ${groupOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {/* 시안: 펼친 목록은 떠 있지 않고 선택 줄 아래 창 안에 끼워 넣는다 */}
                {groupOpen && (
                  <div
                    role="listbox"
                    aria-label="그룹"
                    className="flex max-h-[176px] [scrollbar-width:none] flex-col gap-0.5 overflow-y-auto rounded-card border border-line-strong p-1"
                  >
                    {groups.map((g) => {
                      const on = g.group_id === groupId;
                      return (
                        <button
                          type="button"
                          role="option"
                          aria-selected={on}
                          key={g.group_id}
                          onClick={() => {
                            setGroupId(g.group_id);
                            setGroupOpen(false);
                          }}
                          className={`flex h-9 min-w-0 flex-none items-center gap-2 rounded-chip px-2.5 text-left text-caption hover:bg-selected ${on ? 'bg-selected font-semibold' : ''}`}
                        >
                          <GroupDot
                            color={g.color}
                            isDefault={g.is_default}
                            size="sm"
                          />
                          <span className="min-w-0 flex-1 truncate">
                            {g.name}
                          </span>
                          {on && (
                            <Check aria-hidden="true" className="size-3.5" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex flex-none flex-wrap items-center gap-2 max-compact:mt-auto">
                <button
                  type="button"
                  onClick={() => picker.current?.click()}
                  className={`${pill} gap-2 border border-line-control px-3.5 hover:bg-hover`}
                >
                  <Paperclip aria-hidden="true" className="size-3.5" />
                  파일 고르기
                </button>
                <span className="min-w-0 flex-1 text-tiny text-fg-muted">
                  {hint}
                </span>
                <button
                  type="button"
                  onClick={() => void save()}
                  disabled={!request || saving}
                  className={`${pill} bg-accent px-[18px] disabled:opacity-40`}
                >
                  {saving ? '넣는 중' : '넣기'}
                </button>
              </div>
            </>
          )}
        </section>
      </div>
      <Toast message={toast} onDone={clearToast} />
    </>
  );
}
