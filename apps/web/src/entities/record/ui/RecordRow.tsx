import type { SupportedFileType } from '@space-log/shared';
import {
  CodeXml,
  FileText,
  Image,
  Link,
  StickyNote,
  type LucideIcon,
} from 'lucide-react';
import NextLink from 'next/link';
import type { ReactNode } from 'react';
import type { RecordListItem } from '../model/types';

const IMAGE_TYPES: (SupportedFileType | null)[] = ['png', 'jpg', 'jpeg', 'svg'];

// 시안 iconFor: 이미지 → image, 링크·영상 → link, HTML → code-xml, 메모 → sticky-note, 나머지 → file-text
export function kindIcon(
  item: Pick<RecordListItem, 'record_type' | 'file_type'>,
): LucideIcon {
  const t = item.record_type;
  if (t === 'capture' || IMAGE_TYPES.includes(item.file_type)) return Image;
  if (t === 'url' || t === 'video') return Link;
  if (item.file_type === 'html') return CodeXml;
  if (t === 'memo' || t === 'highlight') return StickyNote;
  return FileText;
}

/** 검색어를 <mark>로 강조 (대소문자 무시) */
function highlight(text: string, query: string): ReactNode {
  const q = query.trim();
  if (!q) return text;
  const lower = text.toLowerCase();
  const needle = q.toLowerCase();
  const parts: ReactNode[] = [];
  let at = 0;
  for (let i = lower.indexOf(needle); i >= 0; i = lower.indexOf(needle, at)) {
    parts.push(text.slice(at, i));
    parts.push(
      <mark key={i} className="rounded-[3px] bg-mark text-fg">
        {text.slice(i, i + q.length)}
      </mark>,
    );
    at = i + q.length;
  }
  parts.push(text.slice(at));
  return parts;
}

const PROCESSING = ['uploading', 'queued', 'processing'];

/** 기록 표 한 줄 (screens/06-record-list.md). group 칸은 부르는 쪽이 그룹 점·이름을 넣는다 */
export function RecordRow({
  item,
  group,
  dateLabel,
  query = '',
  leading,
  groupName = '',
  href,
  dateDanger = false,
}: {
  item: RecordListItem;
  group: ReactNode;
  dateLabel: string;
  query?: string;
  /** 맨 앞 칸 (체크박스, 폭 40px) */
  leading?: ReactNode;
  /** 1100px 미만은 그룹·넣은 날 칸 대신 종류 줄에 '종류 · 그룹 · 날짜'로 붙인다 (시안 모바일) */
  groupName?: string;
  /** 기록 상세 주소. 줄 전체를 누르면 열린다 (체크박스는 따로) */
  href?: string;
  /** 날짜 칸을 붉게 (휴지통 '오늘 지워져요') */
  dateDanger?: boolean;
}) {
  const Icon = kindIcon(item);
  return (
    <li className="relative flex h-[72px] items-center border-b border-line-soft px-4 last:border-b-0 hover:bg-hover max-wide:h-[84px]">
      {leading && (
        <span className="relative z-10 flex w-10 flex-none items-center">
          {leading}
        </span>
      )}
      <span className="flex min-w-0 flex-1 items-center gap-3 pr-4">
        <span className="grid size-8 flex-none place-items-center rounded-row bg-tile">
          <Icon aria-hidden="true" className="size-[15px] opacity-75" />
        </span>
        <span className="flex min-w-0 flex-col gap-1">
          <span className="flex min-w-0 items-baseline gap-2">
            {href ? (
              // 줄 전체를 덮는 링크 (after가 줄을 채운다)
              <NextLink
                href={href}
                scroll={false}
                className="truncate text-row leading-[18px] font-semibold text-fg no-underline after:absolute after:inset-0"
              >
                {highlight(item.title, query)}
              </NextLink>
            ) : (
              <span className="truncate text-row leading-[18px] font-semibold">
                {highlight(item.title, query)}
              </span>
            )}
            {PROCESSING.includes(item.status) && (
              <span className="flex-none text-tiny text-fg-faint">정리 중</span>
            )}
            {item.status === 'failed' && (
              <span className="flex-none text-tiny text-error">처리 실패</span>
            )}
          </span>
          <span className="truncate text-tiny leading-[14px] text-fg-muted">
            {item.kind}
            {item.by_ai && ' · AI로 저장'}
            <span className="wide:hidden">
              {groupName && ` · ${groupName}`} ·{' '}
              <span className={dateDanger ? 'text-danger' : ''}>
                {dateLabel}
              </span>
            </span>
          </span>
        </span>
      </span>
      <span className="flex w-40 min-w-0 flex-none items-center gap-2 text-small text-fg-muted max-wide:hidden">
        {group}
      </span>
      <span
        className={`w-[84px] flex-none text-small whitespace-nowrap max-wide:hidden ${dateDanger ? 'text-danger' : 'text-fg-muted'}`}
      >
        {dateLabel}
      </span>
    </li>
  );
}
