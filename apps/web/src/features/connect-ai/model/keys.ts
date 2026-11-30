import { AI_KEY_HEADER } from '@space-log/shared';

/** MCP 서버 주소: 지금 열어 둔 웹 주소 + /api/mcp (배포 웹 주소가 그대로 서버 주소가 된다) */
export const mcpServerUrl = () =>
  typeof window === 'undefined'
    ? '/api/mcp'
    : `${window.location.origin}/api/mcp`;

/** Claude 요청 헤더에 넣을 한 줄 (이미지 '{헤더 이름}: sl_…') */
export const headerLine = (key: string) => `${AI_KEY_HEADER}: ${key}`;

/** Claude Code에 넣는 명령어 한 줄 (같은 키) */
export const claudeCodeCommand = (key: string) =>
  `claude mcp add --transport http spacelog ${mcpServerUrl()} --header "${headerLine(key)}"`;
