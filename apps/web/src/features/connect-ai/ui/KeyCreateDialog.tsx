'use client';

import {
  Check,
  EyeOff,
  Folder,
  Monitor,
  Terminal,
  Trash2,
  TriangleAlert,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { createAiKey, type AiKeyItem } from '../api/keys';
import { AI_KEY_HEADER } from '@space-log/shared';
import { claudeCodeCommand, mcpServerUrl } from '../model/keys';
import { CopyField } from './CopyField';
import { dangerBtn, Dialog, primaryBtn, textBtn } from './Dialog';

const STEPS = 4;

function Num({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <span className="grid size-[22px] flex-none place-items-center rounded-full bg-secondary text-small font-semibold">
        {n}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 text-caption">
        {children}
      </div>
    </li>
  );
}

/**
 * AI 연결 키 만들기 4단계 (이미지 MCP연동 4~11): 1 안내·이름 → 2 키 복사(한 번만) → 3 Claude에 넣기 → 4 확인.
 * 1단계 [키 만들기]에서 서버가 키를 만든다. 실패하면 창 아래 붉은 박스로 알린다 (design.md 오류 규칙)
 */
export function KeyCreateDialog({
  onCreated,
  onClose,
}: {
  onCreated: (item: AiKeyItem) => void;
  onClose: () => void;
}) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  // 키를 복사하지 않고 닫거나 다음으로 넘어가려 할 때 창 안에서 한 번 더 묻는다
  const [confirm, setConfirm] = useState<'close' | 'next' | null>(null);
  const [tab, setTab] = useState<'claude' | 'code'>('claude');

  // 키를 복사하지 않고 닫으면 다시 볼 수 없으니 한 번 더 묻는다 (이미지 MCP연동 8)
  const close = () => (step === 2 && !copied ? setConfirm('close') : onClose());

  const tabBtn = (id: 'claude' | 'code', label: string, icon: ReactNode) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === id}
      onClick={() => setTab(id)}
      className={`flex h-8 items-center gap-1.5 rounded-full px-3 text-small ${tab === id ? 'bg-secondary font-semibold' : 'text-fg-muted'}`}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <Dialog title="AI 연결 키 만들기" onClose={close}>
      <div
        aria-label={`${STEPS}단계 중 ${step}단계`}
        className="flex items-center gap-1.5"
      >
        {Array.from({ length: STEPS }, (_, i) => (
          <i
            key={i}
            className={`block h-[3px] w-[18px] rounded-full ${i < step ? 'bg-fg' : 'bg-secondary'}`}
          />
        ))}
        <span className="ml-1 text-small text-fg-muted tabular-nums">
          {step} / {STEPS}
        </span>
      </div>

      {step === 1 && (
        <>
          <p className="text-caption">
            이 키를 Claude에 넣으면 Claude가 내 기록을 다룰 수 있어요.
          </p>
          <div className="flex flex-col gap-1.5">
            <span className="text-caption font-semibold">
              연결하면 할 수 있는 일
            </span>
            <span className="text-caption">찾기 · 저장 · 수정 · 삭제</span>
          </div>
          <ul className="flex flex-col gap-2.5 rounded-card bg-card-2 p-3.5 text-small">
            <li className="flex gap-2.5">
              <Folder aria-hidden="true" className="mt-0.5 size-4 flex-none" />
              그룹 이름을 말하면 그 그룹에 저장돼요. 없는 그룹이거나 말하지
              않으면 ‘분류 안 된 기록’에 들어가요.
            </li>
            <li className="flex gap-2.5">
              <EyeOff aria-hidden="true" className="mt-0.5 size-4 flex-none" />
              ‘챗봇이 읽지 않을 그룹’의 기록은 AI가 읽지도 저장하지도 못해요.
            </li>
            <li className="flex gap-2.5">
              <Trash2 aria-hidden="true" className="mt-0.5 size-4 flex-none" />
              AI가 지운 기록은 휴지통에 30일 동안 남아요.
            </li>
          </ul>
          <label className="flex flex-col gap-2 text-caption">
            <span>
              <b className="font-semibold">키 이름</b> (선택)
            </span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={20}
              placeholder="예: 회사 노트북"
              className="h-11 rounded-card border border-field-line bg-field px-3.5 placeholder:text-fg-out"
            />
          </label>
        </>
      )}

      {step === 2 && (
        <>
          <span className="text-body-lg font-semibold">키를 복사해 두세요</span>
          <CopyField
            value={key}
            onCopy={() => {
              setCopied(true);
              setConfirm(null);
            }}
          />
          <p className="flex gap-2.5 rounded-card border border-warn-line bg-warn-surface p-3.5 text-small font-semibold text-warn-text">
            <TriangleAlert
              aria-hidden="true"
              className="mt-0.5 size-4 flex-none text-warn"
            />
            이 창을 닫으면 키를 다시 볼 수 없어요. 키는 비밀번호처럼 다른
            사람에게 보여 주지 마세요.
          </p>
        </>
      )}

      {step === 3 && (
        <>
          <span className="text-body-lg font-semibold">Claude에 키 넣기</span>
          <div
            role="tablist"
            aria-label="연결할 곳"
            className="flex gap-1 self-start rounded-full border border-line-control p-1"
          >
            {tabBtn(
              'claude',
              'Claude (웹·데스크톱)',
              <Monitor aria-hidden="true" className="size-3.5" />,
            )}
            {tabBtn(
              'code',
              'Claude Code',
              <Terminal aria-hidden="true" className="size-3.5" />,
            )}
          </div>
          {tab === 'claude' ? (
            <>
              <ol className="flex flex-col gap-2.5">
                <Num n={1}>
                  <span>
                    Claude에서 커넥터 화면을 열고{' '}
                    <b className="font-semibold">
                      [+ 추가] → [커스텀 커넥터 추가]
                    </b>
                    를 눌러요.
                  </span>
                </Num>
                <Num n={2}>
                  이름에 Spacelog, 서버 주소에 아래 주소를 붙여 넣어요.
                  <CopyField value={mcpServerUrl()} />
                </Num>
                <Num n={3}>
                  {/* Claude 커넥터의 요청 헤더는 이름·값 칸이 나뉘어 있어 값 칸에는 키만 넣는다 */}
                  <span>
                    요청 헤더 이름은{' '}
                    <b className="font-mono font-semibold">{AI_KEY_HEADER}</b>를
                    고르고, 값에 아래 키를 붙여 넣은 뒤{' '}
                    <b className="font-semibold">[추가]</b>를 눌러요.
                  </span>
                  <CopyField value={key} />
                </Num>
              </ol>
              <p className="text-small text-fg-muted">
                Claude Free 요금제는 커스텀 커넥터를 1개만 추가할 수 있어요.
              </p>
            </>
          ) : (
            <ol className="flex flex-col gap-3">
              <Num n={1}>
                터미널에 아래 명령어를 붙여 넣어요.
                <CopyField multiline value={claudeCodeCommand(key)} />
              </Num>
              <Num n={2}>
                <span>
                  Claude Code에서 <b className="font-semibold">/mcp</b>를
                  입력하면 spacelog가 연결됐는지 볼 수 있어요.
                </span>
              </Num>
            </ol>
          )}
        </>
      )}

      {step === 4 && (
        <>
          <span className="grid size-11 place-items-center rounded-full bg-[rgba(48,209,88,0.16)] text-success">
            <Check aria-hidden="true" className="size-5" />
          </span>
          <span className="text-body-lg font-semibold">
            연결됐는지 확인해 보세요
          </span>
          <p className="text-caption">
            Claude에게 이렇게 물어보세요. 기록을 찾아 답하면 연결된 거예요.
          </p>
          <CopyField
            mono={false}
            value="Spacelog에서 지난주에 넣은 디자인 기록 찾아줘"
          />
          <p className="text-caption">
            키는 계정 설정의 ‘연결 키 관리’에서 언제든 폐기할 수 있어요.
          </p>
        </>
      )}

      <div className="mt-auto flex flex-col gap-3 pt-2">
        {error && step === 1 && (
          <p
            role="alert"
            className="flex gap-2 rounded-[12px] border border-error-line bg-error-surface px-3.5 py-3 text-small text-error"
          >
            <TriangleAlert
              aria-hidden="true"
              className="mt-0.5 size-4 flex-none"
            />
            {error}
          </p>
        )}
        {confirm && (
          <div
            role="alert"
            className="flex flex-col gap-2 rounded-card border border-line-control bg-card p-3.5 text-caption"
          >
            {confirm === 'close'
              ? '키를 복사하지 않았어요. 닫으면 이 키는 다시 볼 수 없어요.'
              : '키를 복사하지 않았어요. 이 창을 닫으면 키를 다시 볼 수 없으니 먼저 복사해 두세요.'}
            <div className="flex justify-end gap-1">
              <button
                type="button"
                onClick={() => setConfirm(null)}
                className="h-8 rounded-full px-3 text-small hover:bg-hover"
              >
                돌아가기
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirm === 'close') return onClose();
                  setConfirm(null);
                  setStep(3);
                }}
                className={dangerBtn}
              >
                {confirm === 'close' ? '닫기' : '그래도 다음'}
              </button>
            </div>
          </div>
        )}
        {!confirm && (
          <div className="flex justify-end gap-1">
            {step === 1 && (
              <button type="button" onClick={onClose} className={textBtn}>
                취소
              </button>
            )}
            {step === 3 && (
              <button
                type="button"
                onClick={() => setStep(2)}
                className={textBtn}
              >
                이전
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                if (step === STEPS) return onClose();
                // 복사하지 않고 넘어가려 하면 닫을 때처럼 한 번 더 묻는다
                if (step === 2 && !copied) return setConfirm('next');
                if (step === 1) {
                  setBusy(true);
                  setError(null);
                  const res = await createAiKey(name);
                  setBusy(false);
                  if (!res.ok) return setError(res.message);
                  setKey(res.key);
                  onCreated(res.item);
                }
                setStep(step + 1);
              }}
              className={`${primaryBtn} disabled:opacity-60`}
            >
              {step === 1 ? '키 만들기' : step === STEPS ? '완료' : '다음'}
            </button>
          </div>
        )}
      </div>
    </Dialog>
  );
}
