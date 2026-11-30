'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  groupLightHex,
  toShape,
  planetImage,
  type GroupSummary,
} from '@/entities/group';
import type { RecordListItem } from '@/entities/record';
import { SPACE_FAILED_EVENT } from '@/features/switch-view';
import { addedDateLabel, type Period } from '@/shared/lib/period';
import { useQueryUpdate } from '@/shared/lib/useQueryUpdate';
import { Toast } from '@/shared/ui/Toast';
import type { SpaceData, SpaceEngine, SpacePlanet } from '../lib/engine';
import { depthOrder, placeGroups, planetRadius } from '../lib/layout';
import { GroupPanel, type GroupPreview } from './GroupPanel';

// 착륙(1100ms)이 거의 끝날 때 그룹 창을 연다 (시안 850ms)
const PANEL_DELAY = 850;
// 준비 중 안내는 최소 이만큼 보인다 (시안 700ms)
const MIN_LOADING = 700;
const DOTS = [
  '[animation-delay:0s]',
  '[animation-delay:0.16s]',
  '[animation-delay:0.32s]',
];

/**
 * 홈 Space 보기 (screens/03-space.md, 화면정의서 F-09, 시안 spacelog-3d.js).
 * 그룹은 행성, 기록은 행성 둘레의 점. 행성을 누르면(또는 E) 날아가 그룹 창을 연다. 착륙한 행성은 주소 group으로 둔다
 */
export function SpaceView({
  groups,
  items,
  groupId,
  period,
  query,
  noRecords,
}: {
  groups: GroupSummary[];
  /** 기간 안 기록. 그룹을 고르면 그 그룹의 기록 전체(기간 무관, 그룹 창 기간 칩용) */
  items: RecordListItem[];
  /** 착륙한 행성 */
  groupId: string | null;
  period: Period;
  query: string;
  /** 기록이 하나도 없음 (N2·N4) */
  noRecords: boolean;
}) {
  const update = useQueryUpdate();
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<SpaceEngine | null>(null);
  const [ready, setReady] = useState(false);
  const [panelId, setPanelId] = useState<string | null>(null);
  // 그룹 수정 창에서 고르는 중인 색·모양 (저장 전 미리 보기)
  const [preview, setPreview] = useState<GroupPreview | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const clearNotice = useCallback(() => setNotice(null), []);
  const [wide, setWide] = useState(true);

  // 기록이 하나도 없으면 '분류 안 된 기록'을 숨긴다 (N2·N4)
  const shown = useMemo(
    () =>
      (noRecords ? groups.filter((g) => !g.is_default) : groups).map((g) =>
        preview && g.group_id === groupId ? { ...g, ...preview } : g,
      ),
    [groups, noRecords, preview, groupId],
  );
  const total = groups.reduce((s, g) => s + g.count, 0);
  const center: [string, string] | null = noRecords
    ? [
        '아직 기록이 없어요.',
        '수집 앱이나 이 화면에 끌어다 놓으면 첫 기록이 생겨요.',
      ]
    : total === 0 && !query
      ? ['조건에 맞는 기록이 없어요.', '위쪽 기간을 넓혀 보세요.']
      : null;

  const planets = useMemo<SpacePlanet[]>(() => {
    const spots = placeGroups(shown.map((g) => g.group_id));
    const depth = depthOrder(
      shown.map((g) => g.group_id),
      new Map(shown.map((g) => [g.group_id, g.last_at ?? ''])),
    );
    const max = Math.max(1, ...shown.map((g) => g.count));
    return shown.map((g) => ({
      id: g.group_id,
      name: g.name,
      unit: g.is_default ? '조각' : '기록',
      count: g.count,
      ...spots.get(g.group_id)!,
      z: depth.get(g.group_id) ?? 0,
      r: planetRadius(g.count, max),
      shape: toShape(g.shape, g.is_default),
      image: planetImage(g.shape, g.color, g.is_default),
      accent: groupLightHex(g.color, g.is_default),
    }));
  }, [shown]);

  // 760px 미만은 그룹 창이 화면 전체 폭이라 화면 중심을 옮기지 않는다
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 760px)');
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  // 엔진 만들기: three는 Space를 열 때만 불러온다. WebGL이 없거나 실패하면 List로 돌린다
  const picks = useRef({ pick: (_id: string) => {}, bg: () => {} });
  picks.current = {
    pick: (id) => update({ group: id, record: null, from: null }),
    bg: () => groupId && update({ group: null, record: null, from: null }),
  };
  useEffect(() => {
    let dead = false;
    const started = performance.now();
    import('../lib/engine')
      .then(({ canUseWebGL, createSpaceEngine }) => {
        if (dead || !host.current) return;
        if (!canUseWebGL()) throw new Error('WebGL 없음');
        engine.current = createSpaceEngine(host.current, {
          onPick: (id) => picks.current.pick(id),
          onBg: () => picks.current.bg(),
        });
        const wait = Math.max(0, MIN_LOADING - (performance.now() - started));
        setTimeout(() => !dead && setReady(true), wait);
      })
      .catch((e) => {
        console.warn('[space] 열지 못함:', e);
        if (!dead) window.dispatchEvent(new Event(SPACE_FAILED_EVENT));
      });
    return () => {
      dead = true;
      engine.current?.dispose();
      engine.current = null;
    };
  }, []);

  const panelOpen = !!panelId && panelId === groupId;
  const data: SpaceData = {
    planets,
    focusId: panelOpen ? panelId : null,
    occ: panelOpen && wide ? 456 : 0,
    keys: !panelOpen && !center,
    labels: !center,
    locked: noRecords,
  };
  useEffect(() => {
    engine.current?.setData(data);
  });

  // 착륙: 주소 group이 바뀌면 날아가고 잠시 뒤 그룹 창을 연다. 없으면 전체 보기로 물러난다
  const first = useRef(true);
  useEffect(() => {
    if (!ready) return;
    const e = engine.current;
    if (!e) return;
    if (groupId && planets.some((p) => p.id === groupId)) {
      e.flyTo(groupId, first.current ? 0 : 1100);
      const t = setTimeout(
        () => setPanelId(groupId),
        first.current ? 0 : PANEL_DELAY,
      );
      first.current = false;
      return () => clearTimeout(t);
    }
    setPanelId(null);
    e.overview(first.current ? 0 : 1100);
    first.current = false;
    // planets가 바뀔 때마다 다시 날지 않게 착륙 대상만 본다
  }, [groupId, ready]);

  // Esc: 그룹 창을 닫고 전체 보기로
  useEffect(() => {
    if (!groupId) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || (e.target as HTMLElement)?.closest('input'))
        return;
      // 기록 상세가 열려 있으면 Esc는 상세만 닫는다 (상세가 받는다)
      if (new URLSearchParams(window.location.search).has('record')) return;
      update({ group: null, record: null, from: null });
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [groupId, update]);

  const group = shown.find((g) => g.group_id === groupId);
  const showResults = !!query && !groupId;

  return (
    <>
      <div
        ref={host}
        className="fixed inset-0 z-0 bg-space"
        aria-label="Space 보기"
        role="application"
      />

      {/* 가운데 안내 (N2·N4·N6): 가운데를 어둡게 덮고 두 줄 (tokens.md 빈 상태 어둡게) */}
      {ready && center && (
        <div className="pointer-events-none fixed inset-0 z-10 grid place-items-center px-6 text-center break-keep bg-space-dim">
          <div className="flex flex-col gap-2">
            <p className="text-tagline font-semibold">
              {center[0] === '조건에 맞는 기록이 없어요.' ? (
                <>
                  조건에 맞는 <br className="compact:hidden" />
                  기록이 없어요.
                </>
              ) : (
                center[0]
              )}
            </p>
            <p className="text-body-lg text-fg-muted">{center[1]}</p>
          </div>
        </div>
      )}

      {/* 준비 중 (시안 'Space 보기 준비') */}
      {!ready && (
        <div
          role="status"
          className="fixed inset-0 z-20 grid place-items-center bg-space text-center"
        >
          <div className="flex flex-col items-center gap-2">
            <p className="flex items-center gap-2 text-body-lg font-semibold">
              <span aria-hidden="true" className="inline-flex gap-1">
                {DOTS.map((d) => (
                  <i
                    key={d}
                    className={`block size-1.5 animate-dot-bounce rounded-full bg-fg ${d}`}
                  />
                ))}
              </span>
              Space 보기를 준비하고 있어요
            </p>
            <p className="text-caption text-fg-muted">
              그룹 {shown.length}곳, 기록 {total}개를 배치하는 중
            </p>
          </div>
        </div>
      )}

      {/* 검색 결과 (시안 '3D 검색'): 검색창 아래 목록, 고르면 그 그룹으로 날아간다 */}
      {showResults && (
        <div className="fixed top-[100px] right-6 left-[348px] z-30 max-w-[594px] rounded-window border border-line-strong bg-panel p-2 shadow-float max-wide:top-[140px] max-wide:right-4 max-wide:left-4 max-wide:max-w-none">
          <p className="px-2 pt-1 pb-2 text-tiny text-fg-muted">
            {items.length}개 · {new Set(items.map((i) => i.group_id)).size}개
            그룹
          </p>
          {items.length === 0 ? (
            <p className="px-2 py-6 text-center text-caption text-fg-muted">
              찾는 기록이 없어요.
            </p>
          ) : (
            <ul className="flex max-h-[460px] flex-col overflow-y-auto">
              {items.slice(0, 30).map((it, i) => {
                const g = groups.find((x) => x.group_id === it.group_id);
                return (
                  <li key={it.record_id}>
                    <button
                      type="button"
                      onClick={() =>
                        update({ group: it.group_id, record: null, from: null })
                      }
                      className="flex w-full flex-col gap-1 rounded-card px-2 py-2 text-left hover:bg-hover"
                    >
                      <span className="flex items-center gap-2">
                        <span className="min-w-0 flex-1 truncate text-caption font-semibold">
                          {it.title}
                        </span>
                        {i === 0 && (
                          <span className="flex-none text-tiny text-fg-muted">
                            Enter 열기
                          </span>
                        )}
                      </span>
                      <span className="truncate text-tiny text-fg-muted">
                        {g?.name} · {it.kind} · {addedDateLabel(it.created_at)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {panelOpen && group && (
        <GroupPanel
          key={group.group_id}
          group={group}
          groups={groups}
          items={items}
          period={period}
          onClose={() => {
            setPreview(null);
            update({ group: null, record: null, from: null });
          }}
          onPreview={setPreview}
          onDone={(message, next) => {
            setPreview(null);
            setNotice(message);
            update({ group: next ?? null, record: null, from: null });
          }}
        />
      )}
      <Toast message={notice} onDone={clearNotice} />
    </>
  );
}
