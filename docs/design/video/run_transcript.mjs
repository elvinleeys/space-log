import { fetchTranscript, youtubeVideoId } from '../../../apps/desktop/src/main/collect/transcript.ts';
const urls = process.argv.slice(2);
for (const url of urls) {
  const t0 = Date.now();
  const id = youtubeVideoId(url);
  const text = await fetchTranscript(url);
  const ms = Date.now() - t0;
  if (!text) { console.log(`[${id}] 결과 없음(null) · ${ms}ms`); continue; }
  const lines = text.split('\n');
  console.log(`[${id}] 자막 받음 · ${ms}ms · ${text.length}자 · ${lines.length}줄`);
  console.log('  처음 5줄:', lines.slice(0,5).join(' / '));
  console.log('  중간 3줄:', lines.slice(Math.floor(lines.length/2), Math.floor(lines.length/2)+3).join(' / '));
}
