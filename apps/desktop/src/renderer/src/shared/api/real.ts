// 실제 서버 연결. 웹 API는 main 프로세스가 부른다 (src/main/collect).
import type { ListGroupsResponse } from '@space-log/shared';
import { GROUP_HEX, type Group } from '@/entities/group';
import { readFileEntry, toCreateRecordRequest } from '@/entities/record';
import { ipc } from '@/shared/ipc';
import type { CollectorApi } from './types';

const toGroup = (g: ListGroupsResponse['groups'][number]): Group => ({
  id: g.group_id,
  name: g.name,
  color: GROUP_HEX[g.color],
  isDefault: g.is_default,
});

export const realApi: CollectorApi = {
  async listGroups() {
    return (await ipc.listGroups()).map(toGroup);
  },

  async createGroup(name) {
    const result = await ipc.createGroup(name);
    if ('error' in result) throw new Error(result.error);
    return toGroup(result.group);
  },

  /** 기록을 실제 서버에 저장한다. 그룹을 못 불러와 groupId가 비었으면 보내지 않는다 ('분류 안 된 기록'에 저장) */
  async saveRecord(item, groupId) {
    const request = toCreateRecordRequest(item, groupId || undefined);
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
  },

  getRecordStatus: (recordId) => ipc.getRecordStatus(recordId),
};
