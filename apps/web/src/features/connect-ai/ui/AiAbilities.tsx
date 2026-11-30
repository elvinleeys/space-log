import { EyeOff, Folder, Trash2 } from 'lucide-react';

/** 연결하면 AI가 할 수 있는 일과 규칙 (연결 창 1단계·동의 화면 공통, 이미지 MCP연동 4) */
export function AiAbilities() {
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <span className="text-caption font-semibold">
          연결하면 할 수 있는 일
        </span>
        <span className="text-caption">찾기 · 저장 · 수정 · 삭제</span>
      </div>
      <ul className="flex flex-col gap-2.5 rounded-card bg-card-2 p-3.5 text-small">
        <li className="flex gap-2.5">
          <Folder aria-hidden="true" className="mt-0.5 size-4 flex-none" />
          그룹 이름을 말하면 그 그룹에 저장돼요. 없는 그룹이거나 말하지 않으면
          ‘분류 안 된 기록’에 들어가요.
        </li>
        <li className="flex gap-2.5">
          <EyeOff aria-hidden="true" className="mt-0.5 size-4 flex-none" />
          ‘챗봇이 읽지 않을 그룹’의 기록은 AI가 읽지도 저장하지도 못해요.
        </li>
        <li className="flex gap-2.5">
          <Trash2 aria-hidden="true" className="mt-0.5 size-4 flex-none" />
          AI가 지운 기록은 휴지통에 30일 동안 남아요.
        </li>
      </ul>
    </>
  );
}
