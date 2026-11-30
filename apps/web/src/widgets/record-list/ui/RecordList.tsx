'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCallback, useState, type ReactNode } from 'react';
import { GroupDot, type GroupSummary } from '@/entities/group';
import { RecordRow, type RecordListItem } from '@/entities/record';
import { DeleteRecordsButton } from '@/features/delete-records';
import { MoveRecordsMenu } from '@/features/move-records';
import { addedDateLabel } from '@/shared/lib/period';
import { SelectBox } from '@/shared/ui/SelectBox';
import { Toast } from '@/shared/ui/Toast';
import { UnsortedCards } from './UnsortedCards';

const toggleBtn = (on: boolean) =>
  `flex h-8 items-center rounded-full px-3.5 text-small no-underline whitespace-nowrap ${on ? 'bg-switch-on font-semibold text-fg' : 'text-fg-dim hover:text-fg'}`;
const toolBtn =
  'flex h-9 items-center gap-1.5 rounded-full border border-line-control px-3.5 text-small whitespace-nowrap transition-transform duration-200 ease-press hover:bg-hover active:scale-95';

/**
 * List 가운데 기록 목록 (screens/06-record-list.md, 시안 '기록 목록 · 문서').
 * 체크는 그룹·보기·기간을 바꿔도 풀리지 않는다 (같은 화면이 다시 그려져도 이 컴포넌트 상태가 남는다)
 */
export function RecordList({
  items,
  groups,
  groupId,
  query,
  noRecords,
  byGroup,
  truncated,
  toggleHref,
  detail,
}: {
  items: RecordListItem[];
  groups: GroupSummary[];
  /** 목록 창에서 고른 그룹 */
  groupId: string | null;
  query: string;
  /** 기록이 하나도 없음 (N1·N3) */
  noRecords: boolean;
  byGroup: boolean;
  truncated: boolean;
  toggleHref: { all: string; group: string };
  /** 기록 상세. 있으면 머리줄(기록 n개 · 보기)은 두고 표 자리에 상세를 보여 준다 (시안 '1D 기록 상세') */
  detail?: ReactNode;
}) {
  const params = useSearchParams();
  // 기록 상세는 목록 자리에서 열린다 (기간·그룹·검색어는 그대로)
  const detailHref = (id: string) => {
    const next = new URLSearchParams(params.toString());
    next.set('record', id);
    next.delete('from');
    return `/?${next.toString()}`;
  };
  const [selected, setSelected] = useState<string[]>([]);
  const [armed, setArmed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);

  const byId = new Map(groups.map((g) => [g.group_id, g]));
  const picked = groupId ? byId.get(groupId) : undefined;
  const n = items.length;
  const title = query
    ? `'${query}' 검색 결과 ${n}개`
    : `기록 ${n}개${picked ? ` · ${picked.name}` : ''}`;

  // 고른 것을 바꾸면 '지우기 대기'는 풀린다
  const choose = (next: string[]) => {
    setSelected(next);
    setArmed(false);
  };
  const toggle = (id: string) =>
    choose(
      selected.includes(id)
        ? selected.filter((x) => x !== id)
        : [...selected, id],
    );
  const visible = items.map((i) => i.record_id);
  const onPage = visible.filter((id) => selected.includes(id)).length;
  const all: boolean | 'mixed' =
    onPage === 0 ? false : onPage === visible.length ? true : 'mixed';
  const toggleAll = () =>
    choose(
      all === true
        ? selected.filter((id) => !visible.includes(id))
        : [...new Set([...selected, ...visible])],
    );
  // 취소: 지우기 대기 중이면 대기만 풀고, 아니면 체크를 모두 푼다
  const cancel = () => (armed ? setArmed(false) : choose([]));

  const row = (item: RecordListItem) => {
    const g = byId.get(item.group_id);
    return (
      <RecordRow
        key={item.record_id}
        item={item}
        query={query}
        dateLabel={addedDateLabel(item.created_at)}
        groupName={g?.name}
        href={detailHref(item.record_id)}
        leading={
          <SelectBox
            checked={selected.includes(item.record_id)}
            onChange={() => toggle(item.record_id)}
            label={`${item.title} 선택`}
          />
        }
        group={
          g && (
            <>
              <GroupDot color={g.color} isDefault={g.is_default} size="sm" />
              <span className="truncate">{g.name}</span>
            </>
          )
        }
      />
    );
  };

  // 그룹별 보기: 목록 창 순서대로, 기록이 있는 그룹만. 그룹 하나를 고르면 보기 전환 없이 그 그룹 목록만 (시안)
  const grouped = byGroup && !picked;
  const sections = grouped
    ? groups
        .map((g) => ({
          g,
          rows: items.filter((i) => i.group_id === g.group_id),
        }))
        .filter((s) => s.rows.length > 0)
    : [];

  return (
    <section
      aria-label="기록 목록"
      className="flex flex-1 flex-col gap-3 max-wide:min-h-0"
    >
      {/* 빠른 분류 카드: '분류 안 된 기록'을 골랐을 때만 (화면정의서 F-08). 기록 상세가 열려 있으면 숨김 */}
      {picked?.is_default && !detail && (
        <UnsortedCards
          items={items}
          groups={groups}
          detailHref={detailHref}
          onDone={setToast}
        />
      )}
      <div className="flex min-h-[42px] flex-none flex-wrap items-center gap-2">
        <h1 className="mr-2 text-body-lg font-semibold max-wide:basis-full max-wide:pb-2">
          {title}
        </h1>
        {!picked && (
          <>
            {/* 1100px 미만: [전체 보기 | 그룹별 보기] 대신 '그룹별' 스위치 (시안 모바일) */}
            <Link
              href={byGroup ? toggleHref.all : toggleHref.group}
              role="switch"
              aria-checked={byGroup}
              className="flex h-9 items-center gap-2 rounded-full border border-line-control pr-1.5 pl-3 text-small font-semibold whitespace-nowrap text-fg no-underline wide:hidden"
            >
              그룹별
              <span
                aria-hidden="true"
                className={`relative block h-[22px] w-9 flex-none rounded-full transition-colors duration-200 ${byGroup ? 'bg-accent' : 'bg-secondary'}`}
              >
                <i
                  className={`absolute top-0.5 block size-[18px] rounded-full bg-fg transition-[left] duration-200 ${byGroup ? 'left-4' : 'left-0.5'}`}
                />
              </span>
            </Link>
            <nav
              aria-label="보기"
              className="flex h-[42px] gap-0.5 rounded-full border border-line bg-field p-1 max-wide:hidden"
            >
              <Link
                href={toggleHref.all}
                aria-current={!byGroup || undefined}
                className={toggleBtn(!byGroup)}
              >
                전체 보기
              </Link>
              <Link
                href={toggleHref.group}
                aria-current={byGroup || undefined}
                className={toggleBtn(byGroup)}
              >
                그룹별 보기
              </Link>
            </nav>
          </>
        )}
        <span className="flex-1 max-wide:hidden" />

        {!detail && selected.length > 0 && (
          <span className="text-small font-semibold whitespace-nowrap max-wide:hidden">
            {selected.length}개 선택
          </span>
        )}
        {!detail && (
          <>
            <MoveRecordsMenu
              ids={selected}
              groups={groups}
              onMoved={(m) => {
                choose([]);
                setToast(m);
              }}
              onError={setToast}
            />
            <DeleteRecordsButton
              ids={selected}
              armed={armed}
              onArm={setArmed}
              onDone={() => choose([])}
              onError={(m) => {
                setArmed(false);
                setToast(m);
              }}
            />
            {selected.length > 0 && (
              <button
                type="button"
                onClick={cancel}
                className={`${toolBtn} max-wide:hidden`}
              >
                취소
              </button>
            )}
          </>
        )}
      </div>

      {detail}

      {/* 기록이 없어도 표 머리줄은 흐린 상태로 남긴다 (화면정의서 N1·N3·N5. 모바일 시안은 머리줄 없이 도구 줄 아래 구분선 한 줄과 안내만).
          검색 결과 0개면 표 안에 한 줄, 그 밖의 0개는 표 아래 가운데 안내 */}
      {!detail && (
        <div
          className={`overflow-hidden rounded-window border border-line-strong bg-table max-wide:min-h-0 max-wide:overflow-y-auto max-wide:overscroll-contain ${n === 0 && !query ? 'max-wide:h-0 max-wide:rounded-none max-wide:border-x-0 max-wide:border-b-0' : ''}`}
        >
          <div
            className={`flex h-10 items-center border-b border-line-soft px-4 text-tiny text-fg-disabled max-wide:sticky max-wide:top-0 max-wide:z-20 max-wide:h-12 max-wide:bg-panel ${n === 0 && !query ? 'border-b-0 max-wide:hidden' : ''}`}
          >
            <span className="flex w-10 flex-none items-center">
              <SelectBox
                checked={all}
                onChange={toggleAll}
                label="전체 선택"
                disabled={n === 0}
              />
            </span>
            <span className="flex-1 max-wide:hidden">제목 · 종류</span>
            <span className="w-40 max-wide:hidden">그룹</span>
            <span className="w-[84px] max-wide:hidden">넣은 날</span>
            {/* 1100px 미만: 머리줄이 '전체 선택' 줄이 되고 체크하면 오른쪽에 'n개 선택 · 취소' (시안 모바일) */}
            <span className="flex-1 text-small font-semibold text-fg wide:hidden">
              전체 선택
            </span>
            {selected.length > 0 && (
              <span className="flex items-center gap-3 wide:hidden">
                <span className="text-small font-semibold whitespace-nowrap text-fg">
                  {selected.length}개 선택
                </span>
                <button
                  type="button"
                  onClick={cancel}
                  className={`${toolBtn} text-fg`}
                >
                  취소
                </button>
              </span>
            )}
          </div>

          {n === 0 ? (
            query && (
              <p className="py-12 text-center text-caption break-keep text-fg-muted">
                조건에 맞는 기록이 없어요. 위쪽 기간을 넓혀 보세요.
              </p>
            )
          ) : grouped ? (
            sections.map(({ g, rows }) => (
              <div key={g.group_id}>
                <div className="flex h-10 items-center gap-2 border-b border-line-soft bg-card px-4 text-small font-semibold">
                  <GroupDot color={g.color} isDefault={g.is_default} />
                  <span className="truncate">{g.name}</span>
                  <span className="font-normal text-fg-muted tabular-nums">
                    {rows.length}
                  </span>
                </div>
                <ul>{rows.map(row)}</ul>
              </div>
            ))
          ) : (
            <ul>{items.map(row)}</ul>
          )}
        </div>
      )}

      {/* 빈 상태: 표 대신 표와 하단 버튼(기록 넣기·물어보기) 사이 검은 공간 정중앙에 두 줄, 첫 줄이 더 굵다.
          기록이 아예 없으면 N1·N3, 기간·검색에 없으면 N5 (화면정의서). 아래 여백 안으로 늘려(-mb) 버튼 바로 위까지를 가운데 맞춤 범위로 삼는다 */}
      {!detail && n === 0 && !query && (
        <div className="-mb-3 flex flex-1 flex-col items-center justify-center gap-2 py-8 text-center break-keep max-wide:-mb-4">
          {noRecords ? (
            <>
              <p className="text-tagline font-semibold">아직 기록이 없어요.</p>
              <p className="text-body-lg text-fg-muted">
                수집 앱이나 이 화면에 끌어다 <br className="wide:hidden" />
                놓으면 첫 기록이 생겨요.
              </p>
            </>
          ) : (
            <>
              <p className="text-tagline font-semibold">
                조건에 맞는 <br className="wide:hidden" />
                기록이 없어요.
              </p>
              <p className="text-body-lg text-fg-muted">
                위쪽 기간을 넓혀 보세요.
              </p>
            </>
          )}
        </div>
      )}

      {!detail && truncated && (
        <p className="text-center text-small text-fg-muted">
          최근 {n}개만 보여요. 기간이나 검색어로 좁혀 보세요.
        </p>
      )}
      <Toast message={toast} onDone={clearToast} />
    </section>
  );
}
