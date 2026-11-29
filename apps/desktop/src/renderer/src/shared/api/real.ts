// 실제 서버 연결. 웹 API는 main 프로세스가 부른다 (src/main/collect).
import { readFileEntry, toCreateRecordRequest } from '@/entities/record';
import { ipc } from '@/shared/ipc';
import type { CollectorApi } from './types';

/** 기록을 실제 서버에 저장한다 */
export const saveRecord: CollectorApi['saveRecord'] = async (item) => {
  // shortcut: 그룹 목록 API가 없어 화면의 그룹은 가짜라서 group_id를 보내지 않는다('분류 안 된 기록'에 저장), 그룹 API가 생기면 groupId를 넘긴다
  const request = toCreateRecordRequest(item);
  const entries =
    item.kind === 'file' ? item.files : item.kind === 'capture' ? [item] : [];
  const files = await Promise.all(
    entries.map(async (entry) => {
      const blob = await readFileEntry(entry);
      if (!blob) throw new Error(`파일 내용이 없어요: ${entry.name}`);
      return new Uint8Array(await blob.arrayBuffer());
    }),
  );
  return ipc.saveRecord(request, files);
};
