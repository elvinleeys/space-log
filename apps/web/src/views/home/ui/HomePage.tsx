import { cookies } from 'next/headers';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { FallbackNotice, PeriodBar } from '@/features/select-period';
import { SearchBox } from '@/features/search-records';
import { parseView, VIEW_COOKIE } from '@/features/switch-view';
import {
  parsePeriod,
  periodRange,
  toTimeRange,
  type DayRange,
  type Period,
} from '@/shared/lib/period';
import { RecordDetail } from '@/widgets/record-detail';
import { RecordList } from '@/widgets/record-list';
import { TrashList } from '@/widgets/trash-list';
import { SpaceView, TrashPanel } from '@/widgets/space-view';
import { getRecordDetail } from '../api/getRecordDetail';
import { getAccount, type Account } from '../api/getAccount';
import { getTrash, getTrashDetail, trashCount } from '../api/getTrash';
import { hasAnyRecord } from '../api/hasAnyRecord';
import { listGroups } from '../api/listGroups';
import { listRecords } from '../api/listRecords';
import { MAX_QUERY } from '../lib/searchFilter';
import { HomeActions } from './HomeActions';
import { HomeShell } from './HomeShell';

type SearchParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) =>
  Array.isArray(v) ? v[0] : v;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function load(
  period: Period,
  custom: DayRange | null,
  query: string,
  groupId: string | null,
  /** Space 그룹 창: 그 그룹의 기록을 기간과 상관없이 (그룹 창 기간 칩이 화면에서 거른다) */
  panel = false,
) {
  const range = periodRange(period, custom);
  const time = range && toTimeRange(range);
  const [groups, records] = await Promise.all([
    listGroups(time, query),
    listRecords({
      time: panel ? null : time,
      groupId,
      query: panel ? '' : query,
    }),
  ]);
  return { range, groups, records };
}

/** 홈 List (screens/03-space.md, 06-record-list.md). 기간·그룹·검색어·보기는 주소 검색값에 둔다 */
export async function HomePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const parsed = parsePeriod({
    period: first(sp.period),
    from: first(sp.from),
    to: first(sp.to),
  });
  const query = (first(sp.q) ?? '').trim().slice(0, MAX_QUERY);
  const g = first(sp.group);
  const groupId = g && UUID.test(g) ? g : null;
  const byGroup = first(sp.by) === 'group';
  // 기록 상세: List는 목록 자리, Space는 그룹 창 왼쪽 창 (화면정의서 F-11)
  const r = first(sp.record);
  const recordId = r && UUID.test(r) ? r : null;
  // 돌아가기 띠: '함께 볼 만한 기록'으로 지나온 기록들 (쉼표, 마지막이 바로 전 기록)
  const fromList = (first(sp.from) ?? '')
    .split(',')
    .filter((x) => UUID.test(x))
    .slice(-10);
  // 보기: 주소 view, 없으면 마지막으로 고른 보기(쿠키), 첫 방문은 List
  const view = parseView(
    first(sp.view),
    (await cookies()).get(VIEW_COOKIE)?.value,
  );
  // 휴지통 (?bin=1): 기간은 적용하지 않고 검색어만 (2026-12-01). Space에서는 그룹 창 자리에 휴지통 창
  const bin = first(sp.bin) === '1';
  const panel = view === 'space' && !!groupId && !bin;

  const qs = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) {
      const val = first(v);
      if (val) next.set(k, val);
    }
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    const s = next.toString();
    return s ? `/?${s}` : '/';
  };

  let period: Period = parsed?.period ?? 'today';
  let fellBack = false;
  let noRecords = false;
  let account: Account;
  let data: Awaited<ReturnType<typeof load>>;
  let detail: Awaited<ReturnType<typeof getRecordDetail>> = null;
  let trash: Awaited<ReturnType<typeof getTrash>>;
  let binCount: number;
  try {
    [account, data, detail, trash, binCount] = await Promise.all([
      getAccount(),
      load(period, parsed?.custom ?? null, query, groupId, panel),
      // 없거나 지운 기록이면 null → 목록을 보여 준다
      recordId && !bin
        ? getRecordDetail(recordId, fromList.at(-1) ?? null)
        : null,
      bin ? getTrash(query) : [],
      trashCount(),
    ]);
    // 휴지통 기록 상세: ‹ n / n ›는 휴지통 목록 순서
    if (bin && recordId)
      detail = await getTrashDetail(
        recordId,
        trash.map((x) => x.record_id),
      );
    // 첫 진입(기간을 고르지 않음)은 '오늘', 오늘 기록이 0개면 '이번 주'로 열고 안내 토스트를 띄운다 (N7)
    if (!parsed && !query && data.groups.every((x) => x.count === 0)) {
      period = 'week';
      data = await load('week', null, query, groupId, panel);
      fellBack = true;
    }
    // 기간 안에 하나도 없으면 기록이 아예 없는지(N1·N3) 조건에만 없는지(N5) 가른다
    if (!query && data.groups.every((x) => x.count === 0))
      noRecords = !(await hasAnyRecord());
  } catch (e) {
    console.error('[home] 목록 불러오기 실패:', e);
    return (
      <div className="grid min-h-dvh place-items-center px-4 text-center">
        <p className="flex flex-col items-center gap-3 text-caption text-fg-muted">
          기록을 불러오지 못했어요
          <Link href={qs({})} className="font-semibold text-link">
            다시 시도
          </Link>
        </p>
      </div>
    );
  }

  // Space의 기록 상세는 그 기록의 그룹 창 왼쪽에 뜬다 (F-11). List에서 상세를 연 채 Space로 바꾸거나
  // 챗봇 출처 카드·다른 그룹의 '함께 볼 만한 기록'으로 열면 group이 없거나 달라 상세만 떠 있게 되므로 그룹을 맞춘다
  if (view === 'space' && !bin && detail && detail.group_id !== groupId)
    redirect(qs({ group: detail.group_id }));

  const total = data.groups.reduce((sum, x) => sum + x.count, 0);
  const detailGroup =
    detail && data.groups.find((x) => x.group_id === detail.group_id);
  return (
    <HomeShell
      account={account}
      groups={data.groups}
      total={total}
      noRecords={noRecords}
      view={view}
      panelOpen={panel}
      detailOpen={!!detail}
      binCount={binCount}
      binOpen={bin}
      search={<SearchBox />}
      period={
        <PeriodBar
          period={period}
          range={data.range}
          disabled={bin && view === 'list'}
        />
      }
      notice={fellBack && !noRecords && <FallbackNotice />}
    >
      {view === 'space' && detail && (
        <RecordDetail
          key={detail.record_id}
          detail={detail}
          groups={data.groups}
          variant="space"
          backText={bin ? '휴지통' : (detailGroup?.name ?? '돌아가기')}
        />
      )}
      {view === 'space' && bin && <TrashPanel items={trash} />}
      {view === 'space' ? (
        <SpaceView
          groups={data.groups}
          items={data.records.items}
          groupId={bin ? null : groupId}
          period={period}
          query={query}
          noRecords={noRecords}
        />
      ) : bin ? (
        <TrashList
          items={trash}
          groups={data.groups}
          query={query}
          detail={
            detail && (
              <RecordDetail
                key={detail.record_id}
                detail={detail}
                groups={data.groups}
                variant="list"
                backText="목록으로"
              />
            )
          }
        />
      ) : (
        <RecordList
          detail={
            detail && (
              <RecordDetail
                key={detail.record_id}
                detail={detail}
                groups={data.groups}
                variant="list"
                backText="목록으로"
              />
            )
          }
          items={data.records.items}
          truncated={data.records.truncated}
          groups={data.groups}
          groupId={groupId}
          query={query}
          noRecords={noRecords}
          byGroup={byGroup}
          toggleHref={{ all: qs({ by: null }), group: qs({ by: 'group' }) }}
        />
      )}
      <HomeActions
        noRecords={noRecords}
        groups={data.groups}
        groupId={groupId}
      />
    </HomeShell>
  );
}
