import type { ReactNode } from 'react';

interface NoticeProps {
  /** 앞에 붙는 아이콘 (lucide). 로그아웃 안내처럼 없을 수도 있다 */
  icon?: ReactNode;
  /** 실패는 alert, 안내는 status */
  role?: 'alert' | 'status';
  children: ReactNode;
}

/** 화면 단위 안내 박스. 줄바꿈(\n)을 그대로 보여 준다 */
export function Notice({ icon, role = 'status', children }: NoticeProps) {
  return (
    <div
      role={role}
      className="flex items-start justify-center gap-1.5 rounded-card border border-error-line bg-error-surface px-3.5 py-2.5 text-center text-caption leading-normal whitespace-pre-line text-error"
    >
      {icon && <span className="mt-0.5 shrink-0 [&>svg]:size-4">{icon}</span>}
      <span>{children}</span>
    </div>
  );
}
