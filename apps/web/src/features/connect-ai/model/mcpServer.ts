/** MCP 서버 주소: 지금 열어 둔 웹 주소 + /api/mcp (배포 웹 주소가 그대로 서버 주소가 된다) */
export const mcpServerUrl = () =>
  typeof window === 'undefined'
    ? '/api/mcp'
    : `${window.location.origin}/api/mcp`;

/** Claude Code에 넣는 명령어 한 줄. 로그인은 /mcp에서 브라우저로 한다 (OAuth) */
export const claudeCodeCommand = () =>
  `claude mcp add --transport http spacelog ${mcpServerUrl()}`;
