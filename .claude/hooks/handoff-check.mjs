// PostToolUse(Write|Edit|MultiEdit): Claude가 docs/handoff/<본인>.md를 쓰면
// 1) 날짜 섹션(## YYYY-MM-DD)을 최근 3개만 남기고 나머지는 docs/handoff/archive/<본인>.md 끝으로 옮긴다 (토큰 절약)
// 2) 오늘 날짜 섹션만 검사한다: '### 실패한 접근' 필수('- 없음' 허용), 에러를 말하는 줄은 실제 메시지와 코드 위치를 함께 적는다
// 위반이면 exit 2로 이유를 Claude에게 돌려 바로 고치게 한다. 예전 섹션은 이미 남긴 기록이라 검사하지 않는다.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const KEEP = 3;
const DATE_HEADING = /^## (\d{4}-\d{2}-\d{2})\s*$/;
const ERROR_WORD = /에러|오류|실패|안 ?됨|안 ?돼|error|exception|fail/i;
// 에러가 난 게 아니라 '오류 코드를 정해야 한다'처럼 이름만 말하는 표현은 에러 줄로 보지 않는다
const NOT_AN_ERROR =
  /(?:에러|오류|error)\s*(?:코드|문구|메시지\s*형식|응답\s*형식|처리\s*방식|code)|(?:실패|에러|오류)\s*안내\s*문구|실패\s*처리/gi;
// 실제 메시지: 백틱 안 글, 또는 따옴표(" ' “ ” ‘ ’) 안 글
const MESSAGE = /`[^`]+`|"[^"]+"|'[^']+'|“[^”]+”|‘[^’]+’/;
// 코드 위치: 확장자가 있는 파일 경로(줄 번호 선택). 예: apps/web/src/app/layout.tsx:12
const CODE_LOCATION =
  /[\w@.-]+(?:\/[\w@.-]+)*\.(?:tsx?|jsx?|mjs|cjs|mts|py|json|sql|css|md|html?|ya?ml|toml|sh|ps1|env|csv|txt|svg|pdf|png|jpe?g|webp|woff2?)(?::\d+)?/;

// 문서를 머리글(첫 날짜 전)과 날짜 섹션들로 나눈다. 줄 배열을 그대로 보존한다.
export function splitSections(lines) {
  const head = [];
  const sections = [];
  for (const line of lines) {
    const m = line.match(DATE_HEADING);
    if (m) sections.push({ date: m[1], lines: [line] });
    else if (sections.length) sections[sections.length - 1].lines.push(line);
    else head.push(line);
  }
  return { head, sections };
}

// 최근 KEEP개(날짜 순서상 뒤쪽)만 본문에 남기고 앞쪽 섹션을 archive로 넘긴다
export function rotate(lines, keep = KEEP) {
  const { head, sections } = splitSections(lines);
  if (sections.length <= keep) return { keep: lines, moved: [] };
  const sorted = [...sections].sort((a, b) => a.date.localeCompare(b.date));
  const moved = sorted.slice(0, sorted.length - keep);
  const kept = sorted.slice(sorted.length - keep);
  return { keep: [...head, ...kept.flatMap((s) => s.lines)], moved };
}

function subsections(sectionLines) {
  const map = new Map();
  let current = null;
  sectionLines.forEach((line, i) => {
    const m = line.match(/^###\s+(.+?)\s*$/);
    if (m) {
      current = m[1];
      map.set(current, []);
    } else if (current && /^\s*-\s+/.test(line)) {
      map
        .get(current)
        .push({ text: line.replace(/^\s*-\s+/, '').trim(), index: i });
    }
  });
  return map;
}

// 오늘 섹션의 위반 목록을 돌려준다. offset은 섹션 첫 줄의 문서 내 줄 번호(1부터)
export function checkToday(sectionLines, offset = 1) {
  const problems = [];
  const subs = subsections(sectionLines);
  const failed = subs.get('실패한 접근');
  if (!failed) {
    problems.push(
      `'### 실패한 접근' 소제목이 없습니다. 실패한 시도가 없으면 '- 없음'을 적으세요.`,
    );
  } else if (failed.length === 0) {
    problems.push(
      `'### 실패한 접근' 아래 항목이 없습니다. 없으면 '- 없음'을 적으세요.`,
    );
  } else {
    for (const item of failed) {
      if (item.text === '없음') continue;
      if (!item.text.includes('→'))
        problems.push(
          `${offset + item.index}행: 실패한 접근은 '시도한 것 → 실패 이유' 형식으로 적으세요.`,
        );
    }
  }
  for (const name of ['막힌 곳', '실패한 접근']) {
    for (const item of subs.get(name) ?? []) {
      if (
        item.text === '없음' ||
        !ERROR_WORD.test(item.text.replace(NOT_AN_ERROR, ''))
      )
        continue;
      const lacks = [];
      if (!MESSAGE.test(item.text))
        lacks.push('실제 에러 메시지(백틱으로 감싼 원문)');
      if (!CODE_LOCATION.test(item.text))
        lacks.push('코드 위치(파일 경로 또는 파일:줄)');
      if (lacks.length)
        problems.push(
          `${offset + item.index}행(${name}): ${lacks.join(', ')}가 없습니다 → "${item.text.slice(0, 60)}"`,
        );
    }
  }
  return problems;
}

function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function main(raw) {
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    return 0;
  }
  const file = input.tool_input?.file_path;
  const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
  if (!file || !fs.existsSync(file)) return 0;
  const rel = path.relative(root, path.resolve(file)).split(path.sep).join('/');
  if (!/^docs\/handoff\/[^/]+\.md$/.test(rel)) return 0;

  const text = fs.readFileSync(file, 'utf8');
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  let lines = text.split(/\r?\n/);
  if (lines.at(-1) === '') lines.pop();

  const { keep, moved } = rotate(lines);
  if (moved.length) {
    const archive = path.join(
      root,
      'docs/handoff/archive',
      path.basename(file),
    );
    fs.mkdirSync(path.dirname(archive), { recursive: true });
    const prev = fs.existsSync(archive)
      ? fs.readFileSync(archive, 'utf8').replace(/\s+$/, '')
      : '';
    const add = moved
      .map((s) => s.lines.join(eol).replace(/\s+$/, ''))
      .join(eol + eol);
    fs.writeFileSync(archive, (prev ? prev + eol + eol : '') + add + eol);
    fs.writeFileSync(file, keep.join(eol).replace(/\s+$/, '') + eol);
    lines = keep;
    const dates = moved.map((s) => s.date).join(', ');
    console.log(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PostToolUse',
          additionalContext: `handoff 정리: 오래된 섹션 ${moved.length}개(${dates})를 docs/handoff/archive/${path.basename(file)}로 옮겼습니다. 본문에는 최근 ${KEEP}개만 남습니다.`,
        },
      }),
    );
  }

  const { sections } = splitSections(lines);
  const todaySection = sections.find((s) => s.date === today());
  if (!todaySection) return 0;
  const offset = lines.indexOf(todaySection.lines[0]) + 1;
  const problems = checkToday(todaySection.lines, offset);
  if (!problems.length) return 0;
  console.error(
    [
      `handoff 규칙 위반 (${rel}, ${today()} 섹션):`,
      ...problems.map((p) => `- ${p}`),
      '',
      '고친 예시:',
      '- 막힌 곳: 업로드 완료 알림이 401 → `UNAUTHORIZED: invalid token` (apps/web/src/app/api/records/route.ts:42) → 토큰 갱신 방식 결정 필요',
      '- 실패한 접근: next/font/local로 글꼴 로드 → 파일 2MB를 매 페이지 미리 받아 모바일 첫 화면이 느림 (apps/web/src/app/layout.tsx)',
    ].join('\n'),
  );
  return 2;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  let raw = '';
  process.stdin.on('data', (c) => (raw += c));
  process.stdin.on('end', () => process.exit(main(raw)));
}
