'use client';

import { GROUP_COLORS, GROUP_SHAPES } from '@space-log/shared';
import { useEffect, useRef, useState, useTransition } from 'react';
import { PlanetThumb } from '@/entities/group';
import { createGroup } from '../api/createGroup';
import { COLOR_LABEL, SHAPE_LABEL } from '../model/labels';

/**
 * 새 그룹 만들기 (시안 '새 그룹 만들기', 목록 창 '+ 새 그룹' 바로 아래): 이름 · 색상 7가지 · 모양 5가지 → 만들기.
 * 이름이 비어 있으면 만들기가 동작하지 않는다. Enter 만들기, Esc 닫기
 */
export function NewGroupForm({
  onClose,
  onDone,
  cta = '만들기',
  className = 'mb-1.5 rounded-card-lg border border-line-strong bg-card',
}: {
  onClose: () => void;
  /** 확인 버튼 글자 (기록 상세는 '만들고 옮기기') */
  cta?: string;
  /** 바깥 틀 (자리·면·테두리) */
  className?: string;
  /** 만든 뒤(또는 실패) 안내. 창이 닫혀도 보이게 부모가 띄운다 */
  onDone: (message: string, groupId?: string) => void;
}) {
  const [name, setName] = useState('');
  const [color, setColor] = useState<string>(GROUP_COLORS[0]);
  const [shape, setShape] = useState<string>('basic');
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);

  const create = () => {
    if (!name.trim() || pending) return;
    start(async () => {
      const res = await createGroup({ name, color, shape });
      if (!res.ok) return onDone(res.message);
      onDone(`‘${res.name}’ 그룹을 만들었어요`, res.groupId);
      onClose();
    });
  };

  return (
    <div
      role="dialog"
      aria-label="새 그룹 만들기"
      className={`flex flex-col gap-3 p-3.5 ${className}`}
    >
      <span className="text-caption font-semibold">새 그룹 만들기</span>
      <input
        ref={input}
        value={name}
        maxLength={30}
        placeholder="그룹 이름"
        aria-label="그룹 이름"
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) create();
          if (e.key === 'Escape') onClose();
        }}
        className="h-10 rounded-full border border-[rgba(255,255,255,0.18)] bg-field px-3.5 text-caption outline-none placeholder:text-placeholder focus:border-link"
      />
      <div className="flex flex-col gap-1.5">
        <span className="text-tiny text-fg-muted">색상</span>
        <div
          role="radiogroup"
          aria-label="새 그룹 색상"
          className="flex flex-wrap gap-1.5"
        >
          {GROUP_COLORS.map((c) => {
            const on = color === c;
            return (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={COLOR_LABEL[c]}
                title={COLOR_LABEL[c]}
                onClick={() => setColor(c)}
                className={`grid size-10 place-items-center rounded-full border-2 transition-transform duration-200 ease-press active:scale-95 ${on ? 'border-fg' : 'border-transparent'}`}
              >
                <PlanetThumb
                  shape={shape}
                  color={c}
                  isDefault={false}
                  fit="swatch"
                  className="size-8"
                />
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-tiny text-fg-muted">모양</span>
        <div
          role="radiogroup"
          aria-label="새 그룹 모양"
          className="flex flex-wrap gap-1.5"
        >
          {GROUP_SHAPES.map((s) => {
            const on = shape === s;
            return (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setShape(s)}
                className={`h-8 rounded-full border px-3 text-caption ${on ? 'border-fg bg-fg text-ink' : 'border-field-line text-fg'}`}
              >
                {SHAPE_LABEL[s]}
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="h-9 rounded-full border border-field-line px-4 text-caption"
        >
          취소
        </button>
        <button
          type="button"
          onClick={create}
          disabled={!name.trim() || pending}
          className="h-9 rounded-full bg-accent px-4 text-caption transition-transform duration-200 ease-press active:scale-95 disabled:opacity-40"
        >
          {cta}
        </button>
      </div>
    </div>
  );
}
