import 'server-only';
import { createSessionClient } from '@/shared/api/supabase/server';

/** 기간과 상관없이 기록이 하나라도 있는지 (빈 상태 N1·N3와 N5를 가른다). 지우는 중인 기록은 빼고 센다 */
export async function hasAnyRecord(): Promise<boolean> {
  const supabase = await createSessionClient();
  const { count, error } = await supabase
    .from('information_record')
    .select('record_id', { count: 'exact', head: true })
    .neq('status', 'deleting');
  if (error) throw error;
  return (count ?? 0) > 0;
}
