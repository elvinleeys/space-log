import { groupDotClass } from '../lib/groupColor';

/** 그룹 색 점. 목록 창은 8px, 기록 표는 6px */
export function GroupDot({
  color,
  isDefault,
  size = 'md',
}: {
  color: string | null;
  isDefault: boolean;
  size?: 'sm' | 'md';
}) {
  return (
    <i
      aria-hidden="true"
      className={`block flex-none rounded-full ${size === 'sm' ? 'size-1.5' : 'size-2'} ${groupDotClass(color, isDefault)}`}
    />
  );
}
