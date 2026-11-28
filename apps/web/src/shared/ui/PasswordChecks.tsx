import { Check, Circle, CircleAlert } from 'lucide-react';
import { checkPassword } from '@/shared/lib/authRules';

/** 비밀번호 조건 칩 (입력할 때마다 바뀜. 제출 뒤 미충족은 붉게) */
export function PasswordChecks({
  password,
  tried,
}: {
  password: string;
  tried: boolean;
}) {
  const checks = checkPassword(password);
  const items = [
    { ok: checks.length, label: '8자 이상' },
    { ok: checks.lettersDigits, label: '영문과 숫자 함께' },
  ];
  return (
    <ul className="flex flex-wrap gap-3" aria-label="비밀번호 조건">
      {items.map(({ ok, label }) => {
        const tone = ok
          ? 'text-success'
          : tried
            ? 'text-error'
            : 'text-fg-faint';
        const Icon = ok ? Check : tried ? CircleAlert : Circle;
        return (
          <li
            key={label}
            className={`flex items-center gap-1 text-small ${tone}`}
          >
            <Icon aria-hidden className="size-3.5" />
            {label}
            <span className="sr-only">{ok ? ' 충족' : ' 미충족'}</span>
          </li>
        );
      })}
    </ul>
  );
}
