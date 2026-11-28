import { CircleAlert } from 'lucide-react';
import type { ReactNode } from 'react';

/** 입력칸 아래 붉은 오류 한 줄 */
export function FieldError({
  id,
  children,
}: {
  id?: string;
  children: ReactNode;
}) {
  return (
    <span
      id={id}
      role="alert"
      className="flex flex-wrap items-start gap-1.5 text-small leading-normal text-error"
    >
      <CircleAlert aria-hidden className="mt-[3px] size-3.5 shrink-0" />
      <span>{children}</span>
    </span>
  );
}
