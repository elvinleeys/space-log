'use client';

import { Check, Copy } from 'lucide-react';
import { useState, type ReactNode } from 'react';

/** 복사할 글 한 칸 + [복사] 버튼. 누르면 잠깐 '복사됨'으로 바뀐다 */
export function CopyField({
  value,
  mono = true,
  suffix,
  onCopy,
}: {
  value: string;
  /** 키·주소·명령어는 고정폭, 예시 질문은 보통 글자 */
  mono?: boolean;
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
    setTimeout(() => setCopied(false), 1600);
  };
  return (
    <div className="flex items-center gap-3 rounded-card bg-card-2 py-2.5 pr-2.5 pl-3.5">
      <span
        className={`min-w-0 flex-1 break-all select-all ${mono ? 'font-mono text-small' : 'text-caption font-semibold'}`}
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
        className="flex h-8 flex-none items-center gap-1.5 rounded-full bg-secondary px-3 text-small font-semibold hover:bg-secondary-hover"
      >
        {copied ? (
          <Check aria-hidden="true" className="size-3.5" />
        ) : (
          <Copy aria-hidden="true" className="size-3.5" />
        )}
        {copied ? '복사됨' : '복사'}
      </button>
    </div>
  );
}
