'use client';

import { Check } from 'lucide-react';
import { useState, useTransition } from 'react';
import { groupAccent, type GroupSummary } from '@/entities/group';
import { setChatSkipGroups } from '@/features/chat-settings';

/**
 * 챗봇 설정 '챗봇이 읽지 않을 그룹' (시안 '챗봇 설정', 화면정의서 F-23). 누를 때마다 바로 저장한다.
 * '분류 안 된 기록'은 맨 아래에 흐리게 보이고 고를 수 없다 (그룹을 정하지 않은 기록이 모이는 곳, 2026-11-30)
 */
export function ChatSettings({ groups }: { groups: GroupSummary[] }) {
  const [skip, setSkip] = useState(
    () =>
      new Set(
        groups.filter((g) => g.ai_search_excluded).map((g) => g.group_id),
      ),
  );
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();

  const toggle = (id: string) => {
    const before = skip;
    const next = new Set(skip);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSkip(next);
    setError(null);
    start(async () => {
      const res = await setChatSkipGroups([...next]);
      if (!res.ok) {
        setSkip(before);
        setError(res.message);
      }
    });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-4">
      <span className="text-caption font-semibold">챗봇이 읽지 않을 그룹</span>
      <div className="flex flex-col gap-2">
        {[...groups]
          .sort((a, b) => Number(a.is_default) - Number(b.is_default))
          .map((g) => {
            const locked = g.is_default;
            const on = !locked && skip.has(g.group_id);
            return (
              <label
                key={g.group_id}
                className={`flex min-h-11 items-center gap-2.5 rounded-[12px] border border-line-strong bg-card px-3 ${locked ? 'cursor-not-allowed py-2 opacity-40' : 'cursor-pointer hover:bg-hover'}`}
              >
                <input
                  type="checkbox"
                  checked={on}
                  disabled={locked}
                  aria-describedby={locked ? 'chat-skip-locked' : undefined}
                  onChange={() => toggle(g.group_id)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`grid size-4 flex-none place-items-center rounded-checkbox border peer-focus-visible:shadow-focus-ring ${on ? 'border-fg bg-fg text-ink' : 'border-checkbox'}`}
                >
                  {on && <Check className="size-3" strokeWidth={3} />}
                </span>
                <i
                  aria-hidden="true"
                  className={`block size-3.5 flex-none rounded-full ${groupAccent(g.color, g.is_default).bg}`}
                />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-caption">{g.name}</span>
                  {locked && (
                    <span
                      id="chat-skip-locked"
                      className="text-tiny text-pretty"
                    >
                      그룹을 정하지 않은 기록이 모이는 곳이라 끌 수 없어요
                    </span>
                  )}
                </span>
              </label>
            );
          })}
      </div>
      {error && (
        <span role="alert" className="text-tiny text-error">
          {error}
        </span>
      )}
    </div>
  );
}
