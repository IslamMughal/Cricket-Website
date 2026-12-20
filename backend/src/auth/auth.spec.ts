import {
  ForbiddenException,
  UnauthorizedException,
  type ExecutionContext,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { RoleName } from './auth.constants.js';
import { AuthService } from './auth.service.js';
import type { AuthenticatedUser } from './auth.types.js';
import { AuthGuard } from './guards/auth.guard.js';
import { OriginGuard } from './guards/origin.guard.js';
import { RolesGuard } from './guards/roles.guard.js';
import { TenantScopeService } from './tenant-scope.service.js';

const TEST_SECRET = 'unit-test-secret-with-at-least-32-chars!!';

function createConfigService(): ConfigService {
  const values: Record<string, string> = {
    JWT_ACCESS_SECRET: TEST_SECRET,
    JWT_ACCESS_EXPIRES_IN: '15m',
    REFRESH_TOKEN_DAYS: '7',
    REFRESH_COOKIE_NAME: 'creasehub_refresh_token',
    API_PREFIX: 'api/v1',
    NODE_ENV: 'test',
  };
  return {
    get: vi.fn((key: string, defaultValue?: unknown) =>
      key in values ? values[key] : defaultValue,
    ),
  } as unknown as ConfigService;
}

function makeMockContext(opts: {
  headers?: Record<string, string>;
  user?: AuthenticatedUser;
}): ExecutionContext {
  const request: Record<string, unknown> = {
    headers: opts.headers ?? {},
    user: opts.user,
  };
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
}

function makeUser(overrides: Partial<AuthenticatedUser> = {}): AuthenticatedUser {
  return {
    id: 'user-1',
    fullName: 'Test User',
    email: 'test@cricket.test',
    phone: null,
    avatarUrl: null,
    status: 'active',
    sessionId: 'session-1',
    playerId: null,
    roles: [RoleName.TEAM_MANAGER],
    permissions: [],
    organizations: [],
    managedTeams: [],
    ...overrides,
  };
}

describe('AuthService', () => {
  let prisma: {
    user: { findUnique: ReturnType<typeof vi.fn>; update: ReturnType<typeof vi.fn> };
    userSession: {
      create: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      updateMany: ReturnType<typeof vi.fn>;
    };
    $transaction: ReturnType<typeof vi.fn>;
  };
  let jwtService: JwtService;
  let config: ConfigService;
  let authService: AuthService;

  beforeEach(() => {
    prisma = {
      user: {
        findUnique: vi.fn(),
        update: vi.fn().mockResolvedValue({}),
      },
      userSession: {
        create: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn().mockResolvedValue({}),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      $transaction: vi.fn(async (ops: Promise<unknown>[]) => Promise.all(ops)),
    };
    jwtService = new JwtService({ secret: TEST_SECRET });
    config = createConfigService();
    authService = new AuthService(
      prisma as unknown as PrismaService,
      jwtService,
      config,
    );
  });

  it('logs in successfully and stores a hashed refresh token without exposing secrets', async () => {
    const hash = await bcrypt.hash('StrongPass123!', 4);

    prisma.user.findUnique
      .mockResolvedValueOnce({
        id: 'u-1',
        passwordHash: hash,
        status: 'active',
      })
      .mockResolvedValueOnce({
        id: 'u-1',
        fullName: 'Platform Super Admin',
        email: 'superadmin@cricket.test',
        phone: null,
        avatarUrl: null,
        status: 'active',
        userRoles_userId: [
          {
            roles_roleId: {
              name: RoleName.SUPER_ADMIN,
              rolePermissions_roleId: [
                { permissions_permissionId: { code: 'orgs:manage' } },
              ],
            },
          },
        ],
        organizationMembers_userId: [],
        teamManagers_userId: [],
      });

    prisma.userSession.create.mockResolvedValueOnce({ id: 'sess-1' });

    const result = await authService.login({
      email: 'SUPERADMIN@cricket.test',
      password: 'StrongPass123!',
    });

    expect(result.response.accessToken).toBeTruthy();
    expect(result.response.tokenType).toBe('Bearer');
    expect(result.response.user.email).toBe('superadmin@cricket.test');
    expect(result.response.user.roles).toContain(RoleName.SUPER_ADMIN);
    expect(result.response.user.permissions).toContain('orgs:manage');
    expect('passwordHash' in result.response.user).toBe(false);
    expect('refreshToken' in result.response).toBe(false);

    const savedHash = prisma.userSession.create.mock.calls[0][0].data.refreshTokenHash;
    expect(savedHash).not.toBe(result.refreshToken);
    expect(savedHash).toBe(authService.hashRefreshToken(result.refreshToken));
  });

  it('rejects incorrect password with UnauthorizedException', async () => {
    const hash = await bcrypt.hash('CorrectPass!', 4);
    prisma.user.findUnique.mockResolvedValueOnce({
      id: 'u-1',
      passwordHash: hash,
      status: 'active',
    });

    await expect(
      authService.login({ email: 'a@cricket.test', password: 'WrongPass!' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rejects unknown email with UnauthorizedException', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(null);

    await expect(
      authService.login({ email: 'nobody@cricket.test', password: 'any' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rotates refresh token on valid refresh', async () => {
    const rawOld = 'old-refresh-token';
    prisma.userSession.findUnique.mockResolvedValueOnce({
      id: 'sess-old',
      userId: 'u-1',
      deviceName: 'Chrome',
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
    });
    prisma.userSession.update.mockResolvedValueOnce({ id: 'sess-old' });
    prisma.userSession.create.mockResolvedValueOnce({ id: 'sess-new' });
    prisma.user.findUnique.mockResolvedValueOnce({
      id: 'u-1',
      fullName: 'Org Admin',
      email: 'org@cricket.test',
      phone: null,
      avatarUrl: null,
      status: 'active',
      userRoles_userId: [
        { roles_roleId: { name: RoleName.ORGANIZATION_ADMIN, rolePermissions_roleId: [] } },
      ],
      organizationMembers_userId: [],
      teamManagers_userId: [],
      players_userId: [],
    });

    const result = await authService.refresh(rawOld);

    expect(result.refreshToken).not.toBe(rawOld);
    expect(prisma.userSession.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'sess-old' },
        data: expect.objectContaining({ revokedAt: expect.any(Date) }),
      }),
    );
    expect(result.response.accessToken).toBeTruthy();
  });

  it('detects reuse of a revoked refresh token and revokes all user sessions', async () => {
    prisma.userSession.findUnique.mockResolvedValueOnce({
      id: 'sess-revoked',
      userId: 'u-1',
      deviceName: null,
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: new Date(),
    });

    await expect(authService.refresh('reused-token')).rejects.toThrow(
      UnauthorizedException,
    );
    expect(prisma.userSession.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'u-1', revokedAt: null },
        data: expect.objectContaining({ revokedAt: expect.any(Date) }),
      }),
    );
  });

  it('revokes session on logout', async () => {
    await authService.logout('active-refresh-token');

    expect(prisma.userSession.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          refreshTokenHash: authService.hashRefreshToken('active-refresh-token'),
          revokedAt: null,
        },
        data: expect.objectContaining({ revokedAt: expect.any(Date) }),
      }),
    );
  });
});

describe('AuthGuard', () => {
  it('denies unauthenticated requests by default', async () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(false),
    } as unknown as Reflector;
    const guard = new AuthGuard(
      reflector,
      new JwtService({ secret: TEST_SECRET }),
      createConfigService(),
      {} as AuthService,
    );

    await expect(guard.canActivate(makeMockContext({}))).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects expired access tokens', async () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(false),
    } as unknown as Reflector;
    const jwtService = new JwtService({ secret: TEST_SECRET });
    const expiredToken = await jwtService.signAsync(
      { sub: 'u-1', email: 'a@b.com', sid: 's-1', roles: [] },
      { secret: TEST_SECRET, expiresIn: -10 },
    );
    const guard = new AuthGuard(
      reflector,
      jwtService,
      createConfigService(),
      {} as AuthService,
    );

    await expect(
      guard.canActivate(
        makeMockContext({ headers: { authorization: `Bearer ${expiredToken}` } }),
      ),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rejects tokens whose session was revoked', async () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(false),
    } as unknown as Reflector;
    const jwtService = new JwtService({ secret: TEST_SECRET });
    const token = await jwtService.signAsync(
      { sub: 'u-1', email: 'a@b.com', sid: 'revoked-sid', roles: [] },
      { secret: TEST_SECRET, expiresIn: '15m' },
    );
    const mockAuthService = {
      isSessionActive: vi.fn().mockResolvedValue(false),
      loadAuthenticatedUser: vi.fn(),
    } as unknown as AuthService;

    const guard = new AuthGuard(
      reflector,
      jwtService,
      createConfigService(),
      mockAuthService,
    );

    await expect(
      guard.canActivate(
        makeMockContext({ headers: { authorization: `Bearer ${token}` } }),
      ),
    ).rejects.toThrow(UnauthorizedException);
  });
});

describe('RolesGuard & TenantScopeService', () => {
  it('allows SUPER_ADMIN to bypass role and permission restrictions', () => {
    const reflector = {
      getAllAndOverride: vi
        .fn()
        .mockReturnValueOnce([RoleName.ORGANIZATION_ADMIN])
        .mockReturnValueOnce(['orgs:write']),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    const superAdmin = makeUser({ roles: [RoleName.SUPER_ADMIN] });

    expect(guard.canActivate(makeMockContext({ user: superAdmin }))).toBe(true);
  });

  it('restricts ORGANIZATION_ADMIN to their own organization', () => {
    const scope = new TenantScopeService({} as PrismaService);
    const orgAdmin = makeUser({
      roles: [RoleName.ORGANIZATION_ADMIN],
      organizations: [
        {
          organizationId: 'org-1',
          organizationName: 'Lahore Cricket Association',
          organizationSlug: 'lca',
          role: RoleName.ORGANIZATION_ADMIN,
        },
      ],
    });

    expect(() => scope.assertOrganizationAccess(orgAdmin, 'org-1', true)).not.toThrow();
    expect(() => scope.assertOrganizationAccess(orgAdmin, 'org-2', true)).toThrow(
      ForbiddenException,
    );
    expect(scope.organizationWhere(orgAdmin)).toEqual({ id: { in: ['org-1'] } });
  });

  it('restricts TEAM_MANAGER to assigned teams only', async () => {
    const prisma = {
      team: {
        findUnique: vi
          .fn()
          .mockResolvedValueOnce({ id: 'team-1', organizationId: 'org-1' })
          .mockResolvedValueOnce({ id: 'team-2', organizationId: 'org-1' }),
      },
    } as unknown as PrismaService;
    const scope = new TenantScopeService(prisma);
    const manager = makeUser({
      roles: [RoleName.TEAM_MANAGER],
      managedTeams: [
        {
          teamId: 'team-1',
          teamName: 'Lahore Lions',
          organizationId: 'org-1',
          roleTitle: 'Team Manager',
        },
      ],
    });

    await expect(scope.assertTeamAccess(manager, 'team-1')).resolves.toBeUndefined();
    await expect(scope.assertTeamAccess(manager, 'team-2')).rejects.toThrow(
      ForbiddenException,
    );
    expect(scope.teamWhere(manager)).toEqual({ OR: [{ id: { in: ['team-1'] } }] });
  });

  it('scopes hasOrgPermission strictly to the target organization', () => {
    const scope = new TenantScopeService({} as PrismaService);
    const multiOrgUser = makeUser({
      roles: [RoleName.ORGANIZATION_ADMIN, RoleName.TEAM_MANAGER],
      permissions: ['tournaments:create', 'teams:approve'],
      organizations: [
        {
          organizationId: 'org-a',
          organizationName: 'Org A',
          organizationSlug: 'org-a',
          role: RoleName.ORGANIZATION_ADMIN,
          permissions: ['tournaments:create', 'teams:approve'],
        },
        {
          organizationId: 'org-b',
          organizationName: 'Org B',
          organizationSlug: 'org-b',
          role: RoleName.TEAM_MANAGER,
          permissions: ['teams:create', 'squads:manage'],
        },
      ],
    });

    expect(
      scope.hasOrgPermission(multiOrgUser, 'org-a', 'tournaments:create'),
    ).toBe(true);
    expect(
      scope.hasOrgPermission(multiOrgUser, 'org-a', 'organizations:create'),
    ).toBe(false);
    // Must NEVER leak Org A admin permissions into Org B
    expect(
      scope.hasOrgPermission(multiOrgUser, 'org-b', 'tournaments:create'),
    ).toBe(false);
    expect(
      scope.hasOrgPermission(multiOrgUser, 'org-b', 'teams:approve'),
    ).toBe(false);
    // TEAM_MANAGER role in Org B must never grant org admin permissions
    expect(
      scope.hasOrgPermission(multiOrgUser, 'org-b', 'squads:manage'),
    ).toBe(false);
    // Unknown org denied
    expect(
      scope.hasOrgPermission(multiOrgUser, 'org-c', 'tournaments:create'),
    ).toBe(false);

    const superAdmin = makeUser({ roles: [RoleName.SUPER_ADMIN] });
    expect(
      scope.hasOrgPermission(superAdmin, 'org-b', 'organizations:create'),
    ).toBe(true);
  });

  it('loads PLAYER role and linked playerId without leaking another player', async () => {
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValueOnce({
          id: 'user-player-1',
          fullName: 'Linked Player',
          email: 'player1@cricket.test',
          phone: null,
          avatarUrl: null,
          status: 'active',
          userRoles_userId: [
            {
              roles_roleId: {
                name: RoleName.PLAYER,
                rolePermissions_roleId: [
                  { permissions_permissionId: { code: 'players:update_own' } },
                ],
              },
            },
          ],
          organizationMembers_userId: [],
          teamManagers_userId: [],
          players_userId: [{ id: 'player-uuid-own' }],
        }),
      },
    } as unknown as PrismaService;

    const svc = new AuthService(
      prisma,
      new JwtService({ secret: TEST_SECRET }),
      createConfigService(),
    );

    const loaded = await svc.loadAuthenticatedUser('user-player-1', 'sess-p1');
    expect(loaded).not.toBeNull();
    expect(loaded?.roles).toEqual([RoleName.PLAYER]);
    expect(loaded?.playerId).toBe('player-uuid-own');
    expect(loaded?.permissions).toEqual(['players:update_own']);
    expect(loaded?.permissions).not.toContain('organizations:create');
  });

  it('sets playerId to null for users without a linked player profile', async () => {
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValueOnce({
          id: 'user-admin-1',
          fullName: 'Admin Without Player',
          email: 'admin@cricket.test',
          phone: null,
          avatarUrl: null,
          status: 'active',
          userRoles_userId: [
            {
              roles_roleId: {
                name: RoleName.SUPER_ADMIN,
                rolePermissions_roleId: [],
              },
            },
          ],
          organizationMembers_userId: [],
          teamManagers_userId: [],
          players_userId: [],
        }),
      },
    } as unknown as PrismaService;

    const svc = new AuthService(
      prisma,
      new JwtService({ secret: TEST_SECRET }),
      createConfigService(),
    );

    const loaded = await svc.loadAuthenticatedUser('user-admin-1', 'sess-a1');
    expect(loaded?.playerId).toBeNull();
  });
});

describe('OriginGuard', () => {
  const createOriginGuard = (corsOrigin = 'http://localhost:3001') => {
    const config = {
      get: vi.fn((key: string, defaultValue?: unknown) =>
        key === 'CORS_ORIGIN' ? corsOrigin : defaultValue,
      ),
    } as unknown as ConfigService;
    return new OriginGuard(config);
  };

  it('allows requests from a valid configured Origin', () => {
    const guard = createOriginGuard('http://localhost:3001, https://app.creasehub.test');
    expect(
      guard.canActivate(
        makeMockContext({ headers: { origin: 'http://localhost:3001' } }),
      ),
    ).toBe(true);
    expect(
      guard.canActivate(
        makeMockContext({ headers: { origin: 'https://app.creasehub.test/' } }),
      ),
    ).toBe(true);
  });

  it('rejects requests from an unexpected Origin with ForbiddenException', () => {
    const guard = createOriginGuard('http://localhost:3001');
    expect(() =>
      guard.canActivate(
        makeMockContext({ headers: { origin: 'https://evil.example.com' } }),
      ),
    ).toThrow(ForbiddenException);
  });

  it('allows requests without an Origin header for non-browser dev tools', () => {
    const guard = createOriginGuard('http://localhost:3001');
    expect(guard.canActivate(makeMockContext({ headers: {} }))).toBe(true);
  });
});
