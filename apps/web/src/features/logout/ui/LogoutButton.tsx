import { signOut } from '../api/signOut';

/** 로그아웃 (확인을 묻지 않음, 화면정의서 F-26) */
export function LogoutButton({ className = '' }: { className?: string }) {
  return (
    <form action={signOut}>
      <button
        type="submit"
        className={`text-caption text-fg-soft hover:text-fg ${className}`}
      >
        로그아웃
      </button>
    </form>
  );
}
