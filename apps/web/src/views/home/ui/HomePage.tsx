import { LogoutButton } from '@/features/logout';

// shortcut: 서버가 떠 있는지 확인하고 로그인·로그아웃을 시험하는 임시 화면, 홈 List/Space(B16) 작업 때 교체
export function HomePage() {
  return (
    <main className="flex items-center gap-4 p-4">
      Spacelog
      <LogoutButton />
    </main>
  );
}
