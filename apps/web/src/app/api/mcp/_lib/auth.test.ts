import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/shared/api/supabase/server', () => ({
  createStatelessClient: () => null,
  createAdminClient: () => null,
}));

const { aiNameOf, ownerOfToken, protectedResource, resourceMetadataUrl } =
  await import('./auth');

function fakeAuth(user: { id: string } | null) {
  const seen = { token: '' };
  const db = {
    auth: {
      getUser: async (token: string) => {
        seen.token = token;
        return user
          ? { data: { user }, error: null }
          : { data: { user: null }, error: { message: 'bad jwt' } };
      },
    },
  } as never;
  return { db, seen };
}

const req = (headers: Record<string, string> = {}) =>
  new Request('https://web.test/api/mcp', { method: 'POST', headers });

describe('MCP OAuth 토큰 확인', () => {
  it('Bearer 토큰으로 사용자를 찾는다', async () => {
    const { db, seen } = fakeAuth({ id: 'u1' });
    expect(
      await ownerOfToken(req({ authorization: 'Bearer tok.en.sig' }), db),
    ).toBe('u1');
    expect(seen.token).toBe('tok.en.sig');
  });

  it('토큰이 없거나 Bearer가 아니면 Supabase를 부르지 않고 null', async () => {
    const { db, seen } = fakeAuth({ id: 'u1' });
    expect(await ownerOfToken(req(), db)).toBeNull();
    expect(
      await ownerOfToken(req({ 'x-api-key': 'sl_7Qm2vR9cXk4TzB8nWp3L' }), db),
    ).toBeNull();
    expect(seen.token).toBe('');
  });

  it('만료·폐기된 토큰은 null', async () => {
    expect(
      await ownerOfToken(
        req({ authorization: 'Bearer old' }),
        fakeAuth(null).db,
      ),
    ).toBeNull();
  });
});

describe('보호 자원 정보', () => {
  it('인증 서버는 Supabase Auth, 자원은 /api/mcp', () => {
    expect(
      protectedResource('https://web.test', 'https://ref.supabase.co/'),
    ).toMatchObject({
      resource: 'https://web.test/api/mcp',
      authorization_servers: ['https://ref.supabase.co/auth/v1'],
    });
    expect(resourceMetadataUrl('https://web.test')).toBe(
      'https://web.test/.well-known/oauth-protected-resource/api/mcp',
    );
  });
});

describe('휴지통 지운 곳: AI 앱 이름', () => {
  const jwt = (claims: object) =>
    `h.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.s`;
  const admin = (name: string | null) =>
    ({
      auth: {
        admin: {
          oauth: {
            getClient: async (id: string) => ({
              data: id === 'c1' && name ? { client_name: name } : null,
            }),
          },
        },
      },
    }) as never;

  it('토큰의 client_id로 등록된 앱 이름, 모르면 AI', async () => {
    const r = (t: string) => req({ authorization: `Bearer ${t}` });
    expect(await aiNameOf(r(jwt({ client_id: 'c1' })), admin('Claude'))).toBe(
      'Claude',
    );
    expect(await aiNameOf(r(jwt({ client_id: 'c1' })), admin(null))).toBe('AI');
    expect(await aiNameOf(r(jwt({})), admin('Claude'))).toBe('AI');
    expect(await aiNameOf(req(), admin('Claude'))).toBe('AI');
    expect(await aiNameOf(r('garbage'), admin('Claude'))).toBe('AI');
  });
});
