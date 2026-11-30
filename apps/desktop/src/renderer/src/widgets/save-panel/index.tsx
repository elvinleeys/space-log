import { useEffect, useState } from 'react';
import { ChevronDown, Plus } from 'lucide-react';
import { GroupDot, type Group } from '@/entities/group';
import { itemLabel, type CollectItem } from '@/entities/record';
import { api } from '@/shared/api';
import { TEXT } from '@/shared/config';
import { Button, Card, FIELD, IconButton, TextInput } from '@/shared/ui';

interface Props {
  item: CollectItem;
  onSave: (item: CollectItem, groupId: string) => void;
  onCancel: () => void;
}

/** 넣은 것을 어느 그룹에 저장할지 고르는 작은 창 */
export function SavePanel({ item, onSave, onCancel }: Props) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [newGroup, setNewGroup] = useState('');
  const [groupError, setGroupError] = useState('');
  const [sourceUrl, setSourceUrl] = useState(
    item.kind === 'highlight' ? (item.sourceUrl ?? '') : '',
  );

  useEffect(() => {
    let alive = true;
    api
      .listGroups()
      .then((list) => {
        if (!alive) return;
        setGroups(list);
        setSelectedId((list.find((g) => g.isDefault) ?? list[0])?.id ?? '');
      })
      // 못 불러와도 저장은 된다: 그룹 없이 보내면 서버가 '분류 안 된 기록'에 넣는다
      .catch(() => {});
    return () => {
      alive = false;
    };
    // 창이 열릴 때 한 번만 한다
  }, []);

  const addGroup = async () => {
    const name = newGroup.trim();
    if (!name) return;
    try {
      const group = await api.createGroup(name);
      setGroups((list) => [...list, group]);
      setSelectedId(group.id);
      setNewGroup('');
      setGroupError('');
    } catch (e) {
      setGroupError((e as Error).message);
    }
  };

  const submit = () => {
    const url = sourceUrl.trim();
    onSave(
      item.kind === 'highlight'
        ? { ...item, sourceUrl: url || undefined }
        : item,
      selectedId,
    );
  };

  const selected = groups.find((g) => g.id === selectedId);

  return (
    <Card className="flex flex-col gap-3 p-4">
      <p className="line-clamp-2 leading-[1.29] font-semibold break-all">
        {itemLabel(item)}
      </p>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="save-group"
          className="text-ink-sub text-fine flex items-center gap-1.5"
        >
          <GroupDot color={selected?.color} />
          {TEXT.save.group}
        </label>
        {/* 기본 화살표는 오른쪽 끝에 붙어서, 숨기고 입력칸 안쪽 여백에 맞춰 따로 그린다 */}
        <div className="relative flex">
          <select
            id="save-group"
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            // 윈도우는 펼친 목록을 시스템 색(흰 바탕)으로 그려 흰 글씨가 안 보인다. 어두운 색 체계와 항목 색을 지정한다
            className={`${FIELD} h-11 min-w-0 flex-1 appearance-none pr-10 font-semibold [color-scheme:dark]`}
          >
            {groups.map((g) => (
              <option key={g.id} value={g.id} className="bg-panel text-ink">
                {g.name}
              </option>
            ))}
          </select>
          <ChevronDown
            className="text-ink-sub pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2"
            aria-hidden="true"
          />
        </div>
      </div>

      <div className="flex gap-2">
        <TextInput
          value={newGroup}
          onChange={(e) => setNewGroup(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addGroup()}
          placeholder={TEXT.save.newGroup}
          aria-label={TEXT.save.newGroup}
        />
        <IconButton
          onClick={addGroup}
          disabled={!newGroup.trim()}
          aria-label={TEXT.save.addGroup}
          className="border-line-button hover:bg-hover size-11 border disabled:opacity-40"
        >
          <Plus className="size-3.5" aria-hidden="true" />
        </IconButton>
      </div>
      {groupError && (
        <p role="alert" className="text-ink-sub text-fine">
          {groupError}
        </p>
      )}

      {item.kind === 'highlight' && (
        <TextInput
          type="url"
          value={sourceUrl}
          onChange={(e) => setSourceUrl(e.target.value)}
          placeholder={TEXT.save.sourceUrl}
          aria-label={TEXT.save.sourceUrl}
        />
      )}

      <div className="flex justify-end gap-2">
        <Button onClick={onCancel}>{TEXT.save.cancel}</Button>
        <Button variant="primary" onClick={submit}>
          {TEXT.save.submit}
        </Button>
      </div>
    </Card>
  );
}
