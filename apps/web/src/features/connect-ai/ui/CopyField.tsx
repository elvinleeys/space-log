'use client';

import { Check, Copy } from 'lucide-react';
import { useState, type ReactNode } from 'react';

/**
 * 복사할 글 한 칸 + [복사] 버튼. 누르면 '복사했어요'로 바뀐다 (이미지 MCP연동 7).
 * 버튼 글자가 길어져도 창 높이가 바뀌지 않게(창에 스크롤이 생기지 않게, 이슈 #261):
 * 한 줄 값(키·주소)은 줄바꿈 없이 옆으로만 넘기고, 여러 줄 값(명령어)은 버튼 자리를 '복사했어요' 폭으로 미리 잡는다
 */
export function CopyField({
  value,
  mono = true,
  multiline = false,
  suffix,
  onCopy,
}: {
  value: string;
  /** 키·주소·명령어는 고정폭, 예시 질문은 보통 글자 */
  mono?: boolean;
  /** 명령어처럼 여러 줄로 감싸 보여 줄 값 */
  multiline?: boolean;
  /** 복사되지 않는 덧붙임 (예: '(예시)') */
  suffix?: ReactNode;
  onCopy?: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // 복사 권한이 없으면 글을 직접 골라 복사할 수 있게 그대로 둔다
      return;
    }
    setCopied(true);
    onCopy?.();
  };
  return (
    <div className="flex items-center gap-3 rounded-card bg-card-2 py-2 pr-2 pl-3.5">
      <span
        title={multiline ? undefined : value}
        className={`min-w-0 flex-1 select-all ${multiline ? 'break-all' : '[scrollbar-width:none] overflow-x-auto whitespace-nowrap [&::-webkit-scrollbar]:hidden'} ${mono ? 'font-mono text-small' : 'text-caption font-semibold'}`}
      >
        {value}
        {suffix && (
          <span className="ml-2 font-sans text-fg-muted select-none">
            {suffix}
          </span>
        )}
      </span>
      <button
        type="button"
        onClick={copy}
        className="grid h-8 flex-none rounded-full bg-secondary px-3 text-small font-semibold hover:bg-secondary-hover"
      >
        <span className="col-start-1 row-start-1 flex items-center justify-center gap-1.5">
          {copied ? (
            <Check aria-hidden="true" className="size-3.5" />
          ) : (
            <Copy aria-hidden="true" className="size-3.5" />
          )}
          {copied ? '복사했어요' : '복사'}
        </span>
        {/* 여러 줄 값은 '복사했어요' 폭을 미리 잡아 둔다 (눌러도 줄이 바뀌지 않게) */}
        {multiline && !copied && (
          <span
            aria-hidden="true"
            className="invisible col-start-1 row-start-1 flex items-center gap-1.5"
          >
            <Check className="size-3.5" />
            복사했어요
          </span>
        )}
      </button>
    </div>
  );
}
