import { signOut } from '../api/signOut';

/** 로그아웃 (확인을 묻지 않음, 화면정의서 F-26) */
export function LogoutButton({ className = '' }: { className?: string }) {
  return (
    <form action={signOut}>
      <button
        type="submit"
        className={`h-8 rounded-full border border-card-line px-3 text-caption whitespace-nowrap transition-transform duration-200 ease-press active:scale-95 ${className}`}
      >
        로그아웃
      </button>
    </form>
  );
}
