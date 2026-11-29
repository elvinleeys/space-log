import { Button, Card } from '@/shared/ui';

/** 개발 모드에서만 뜨는 창 (캐릭터를 오른쪽 클릭). 실제 사용자에게는 보이지 않는다 */
export function DevPanel({
  onLogout,
  onClose,
}: {
  onLogout: () => void;
  onClose: () => void;
}) {
  return (
    <Card className="flex flex-col gap-3 p-4">
      <p className="text-ink-sub text-fine">개발용 설정</p>
      <div className="flex justify-end gap-2">
        <Button onClick={onLogout}>로그아웃</Button>
        <Button onClick={onClose}>닫기</Button>
      </div>
    </Card>
  );
}
