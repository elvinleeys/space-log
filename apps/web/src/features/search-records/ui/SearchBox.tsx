'use client';

import { Search, X } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useQueryUpdate } from '@/shared/lib/useQueryUpdate';

/** 홈 검색창: 입력하면 잠시 뒤 주소의 q가 바뀌어 결과로 바뀐다 (screens/03-space.md) */
export function SearchBox() {
  const update = useQueryUpdate();
  const current = useSearchParams().get('q') ?? '';
  const [value, setValue] = useState(current);

  useEffect(() => {
    // 주소와 같으면 다시 쓰지 않는다 (첫 렌더, 결과가 반영된 뒤)
    if (value.trim() === current) return;
    const t = setTimeout(() => update({ q: value.trim() || null }), 250);
    return () => clearTimeout(t);
  }, [value, current, update]);

  return (
    <label
      data-guide="search"
      className="flex h-14 min-w-0 flex-none items-center gap-2 rounded-full border border-field-line bg-search pr-2 pl-5 focus-within:border-link focus-within:shadow-focus-ring wide:flex-1"
    >
      <Search aria-hidden="true" className="size-[18px] flex-none" />
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="제목, 출처, 메모로 찾기"
        aria-label="기록 찾기"
        maxLength={100}
        className="min-w-0 flex-1 bg-transparent text-body-lg outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => setValue('')}
          aria-label="검색어 지우기"
          className="grid size-9 flex-none place-items-center rounded-full hover:bg-hover"
        >
          <X aria-hidden="true" className="size-4 opacity-80" />
        </button>
      )}
    </label>
  );
}
