'use client';

import { Check, Monitor, Terminal } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { claudeCodeCommand, mcpServerUrl } from '../model/mcpServer';
import { AiAbilities } from './AiAbilities';
import { CopyField } from './CopyField';
import { Dialog, primaryBtn, textBtn } from './Dialog';

const STEPS = 3;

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
 * AI 연결 3단계: 1 안내 → 2 Claude에 서버 주소 넣기 → 3 확인.
 * 키 없이 OAuth로 연결한다: Claude에서 [연결]을 누르면 Spacelog 로그인·동의 화면(/oauth/consent)이 열린다
 */
export function ConnectDialog({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(1);
  const [tab, setTab] = useState<'claude' | 'code'>('claude');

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
    <Dialog title="AI 연결하기" onClose={onClose}>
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
            Claude에 Spacelog를 연결하면 Claude가 내 기록을 다룰 수 있어요.
          </p>
          <AiAbilities />
        </>
      )}

      {step === 2 && (
        <>
          <span className="text-body-lg font-semibold">Claude에 연결하기</span>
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
              <ol className="flex flex-col gap-3">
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
                  <span>
                    이름에 Spacelog, 서버 주소에 아래 주소를 붙여 넣고{' '}
                    <b className="font-semibold">[추가]</b>를 눌러요.
                  </span>
                  <CopyField value={mcpServerUrl()} />
                </Num>
                <Num n={3}>
                  <span>
                    <b className="font-semibold">[연결]</b>을 누르면 Spacelog
                    화면이 열려요. 로그인하고{' '}
                    <b className="font-semibold">[허용]</b>을 눌러요.
                  </span>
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
                <CopyField multiline value={claudeCodeCommand()} />
              </Num>
              <Num n={2}>
                <span>
                  Claude Code에서 <b className="font-semibold">/mcp</b>를
                  입력하고 spacelog를 골라 로그인해요. 열리는 Spacelog 화면에서{' '}
                  <b className="font-semibold">[허용]</b>을 눌러요.
                </span>
              </Num>
            </ol>
          )}
        </>
      )}

      {step === 3 && (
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
            연결은 계정 설정의 ‘연결된 앱’에서 언제든 끊을 수 있어요.
          </p>
        </>
      )}

      <div className="mt-auto flex justify-end gap-1 pt-2">
        {step === 1 && (
          <button type="button" onClick={onClose} className={textBtn}>
            취소
          </button>
        )}
        {step > 1 && step < STEPS && (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            className={textBtn}
          >
            이전
          </button>
        )}
        <button
          type="button"
          onClick={() => (step === STEPS ? onClose() : setStep(step + 1))}
          className={primaryBtn}
        >
          {step === STEPS ? '완료' : '다음'}
        </button>
      </div>
    </Dialog>
  );
}
