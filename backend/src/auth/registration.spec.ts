import { ConflictException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { validate } from 'class-validator';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { IS_PUBLIC_KEY, RoleName } from './auth.constants.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { RegisterOrganizerDto } from './dto/register-organizer.dto.js';
import { RegisterPlayerDto } from './dto/register-player.dto.js';
import { RegisterTeamManagerDto } from './dto/register-team-manager.dto.js';

const TEST_SECRET = 'unit-test-secret-with-at-least-32-chars!!';

function createConfigService(): ConfigService {
  return {
    get: vi.fn((key: string, defaultValue?: unknown) =>
      key === 'JWT_ACCESS_SECRET' ? TEST_SECRET : defaultValue,
    ),
  } as unknown as ConfigService;
}

describe('Public Registration (AuthService)', () => {
  let tx: {
    role: { findUnique: ReturnType<typeof vi.fn> };
    user: { create: ReturnType<typeof vi.fn> };
    userRole: { create: ReturnType<typeof vi.fn> };
    player: { create: ReturnType<typeof vi.fn> };
    auditLog: { create: ReturnType<typeof vi.fn> };
  };
  let prisma: {
    user: { findUnique: ReturnType<typeof vi.fn> };
    $transaction: ReturnType<typeof vi.fn>;
  };
  let authService: AuthService;

  beforeEach(() => {
    tx = {
      role: { findUnique: vi.fn() },
      user: { create: vi.fn() },
      userRole: { create: vi.fn().mockResolvedValue({}) },
      player: { create: vi.fn() },
      auditLog: { create: vi.fn().mockResolvedValue({}) },
    };
    prisma = {
      user: { findUnique: vi.fn().mockResolvedValue(null) },
      $transaction: vi.fn(async (fn: (client: typeof tx) => Promise<unknown>) =>
        fn(tx),
      ),
    };
    authService = new AuthService(
      prisma as unknown as PrismaService,
      new JwtService({ secret: TEST_SECRET }),
      createConfigService(),
    );
  });

  it('registers a TEAM_MANAGER with normalized email, hashed password, and safe response', async () => {
    tx.role.findUnique.mockResolvedValueOnce({
      id: 'role-tm',
      name: RoleName.TEAM_MANAGER,
    });
    tx.user.create.mockResolvedValueOnce({
      id: 'user-tm-1',
      fullName: 'New Manager',
      email: 'new.manager@cricket.test',
      phone: '+923001112222',
      status: 'active',
      emailVerifiedAt: null,
      createdAt: new Date(),
    });

    const dto = Object.assign(new RegisterTeamManagerDto(), {
      fullName: '  New Manager  ',
      email: '  NEW.MANAGER@CRICKET.TEST  ',
      password: 'StrongPassword1!',
      phone: ' +923001112222 ',
    });

    const result = await authService.registerTeamManager(dto);

    expect(result.user.roles).toEqual([RoleName.TEAM_MANAGER]);
    expect(result.user.email).toBe('new.manager@cricket.test');
    expect(result.user.playerId).toBeNull();
    expect(result.emailVerified).toBe(false);
    expect('passwordHash' in result.user).toBe(false);
    expect(tx.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: 'new.manager@cricket.test',
          passwordHash: expect.stringMatching(/^\$2[aby]\$/),
          emailVerifiedAt: null,
        }),
      }),
    );
    expect(tx.userRole.create).toHaveBeenCalledWith({
      data: { userId: 'user-tm-1', roleId: 'role-tm' },
    });
  });

  it('registers a PLAYER atomically with a linked Player profile', async () => {
    tx.role.findUnique.mockResolvedValueOnce({
      id: 'role-player',
      name: RoleName.PLAYER,
    });
    tx.user.create.mockResolvedValueOnce({
      id: 'user-p-1',
      fullName: 'New Player',
      email: 'new.player@cricket.test',
      phone: null,
      status: 'active',
      emailVerifiedAt: null,
      createdAt: new Date(),
    });
    tx.player.create.mockResolvedValueOnce({
      id: 'player-1',
      userId: 'user-p-1',
      fullName: 'New Player',
      dateOfBirth: null,
      gender: 'male',
      battingStyle: 'right-hand',
      bowlingStyle: null,
      playingRole: 'batsman',
      nationality: 'Pakistan',
      verifiedAt: null,
      createdAt: new Date(),
    });

    const dto = Object.assign(new RegisterPlayerDto(), {
      fullName: 'New Player',
      email: 'new.player@cricket.test',
      password: 'StrongPassword1!',
      battingStyle: 'right-hand',
      playingRole: 'batsman',
      nationality: 'Pakistan',
    });

    const result = await authService.registerPlayer(dto);

    expect(result.user.roles).toEqual([RoleName.PLAYER]);
    expect(result.user.playerId).toBe('player-1');
    expect(result.player.userId).toBe('user-p-1');
    expect(result.player.verifiedAt).toBeNull();
    expect(tx.player.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'user-p-1',
          verifiedAt: null,
          verifiedBy: null,
        }),
      }),
    );
  });

  it('rejects duplicate email registration with ConflictException', async () => {
    prisma.user.findUnique.mockResolvedValueOnce({ id: 'existing-id' });
    const dto = Object.assign(new RegisterTeamManagerDto(), {
      fullName: 'Dup User',
      email: 'exists@cricket.test',
      password: 'StrongPassword1!',
    });

    await expect(authService.registerTeamManager(dto)).rejects.toThrow(
      ConflictException,
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('propagates failure inside player registration transaction without partial commit', async () => {
    tx.role.findUnique.mockResolvedValueOnce({
      id: 'role-player',
      name: RoleName.PLAYER,
    });
    tx.user.create.mockResolvedValueOnce({
      id: 'user-p-fail',
      fullName: 'Fail Player',
      email: 'fail@cricket.test',
      phone: null,
      status: 'active',
      emailVerifiedAt: null,
      createdAt: new Date(),
    });
    tx.player.create.mockRejectedValueOnce(new Error('DB constraint error'));

    const dto = Object.assign(new RegisterPlayerDto(), {
      fullName: 'Fail Player',
      email: 'fail@cricket.test',
      password: 'StrongPassword1!',
    });

    await expect(authService.registerPlayer(dto)).rejects.toThrow(
      'DB constraint error',
    );
  });

  it('registers an ORGANIZER independently without Super Admin approval and logs audit', async () => {
    tx.role.findUnique.mockResolvedValueOnce({
      id: 'role-org-admin',
      name: RoleName.ORGANIZATION_ADMIN,
    });
    tx.user.create.mockResolvedValueOnce({
      id: 'user-org-1',
      fullName: 'Independent Organizer',
      email: 'independent.org@cricket.test',
      phone: '+923009998888',
      status: 'active',
      emailVerifiedAt: null,
      createdAt: new Date(),
    });

    const dto = Object.assign(new RegisterOrganizerDto(), {
      fullName: '  Independent Organizer  ',
      email: '  INDEPENDENT.ORG@CRICKET.TEST  ',
      password: 'StrongPassword1!',
      phone: ' +923009998888 ',
    });

    const result = await authService.registerOrganizer(dto);

    expect(result.user.roles).toEqual([RoleName.ORGANIZATION_ADMIN]);
    expect(result.user.email).toBe('independent.org@cricket.test');
    expect(result.user.organizations).toEqual([]);
    expect(result.requiresOrganizationOnboarding).toBe(true);
    expect('passwordHash' in result.user).toBe(false);
    expect(tx.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'organizer.self_registered',
          userId: 'user-org-1',
          organizationId: null,
        }),
      }),
    );
  });

  it('marks only intended registration routes as @Public()', () => {
    const reflector = new Reflector();
    expect(
      reflector.get(IS_PUBLIC_KEY, AuthController.prototype.registerTeamManager),
    ).toBe(true);
    expect(
      reflector.get(IS_PUBLIC_KEY, AuthController.prototype.registerPlayer),
    ).toBe(true);
    expect(
      reflector.get(IS_PUBLIC_KEY, AuthController.prototype.registerOrganizer),
    ).toBe(true);
    expect(reflector.get(IS_PUBLIC_KEY, AuthController.prototype.getMe)).toBeUndefined();
  });
});

describe('Registration DTO validation & role security', () => {
  it('rejects weak passwords and invalid emails', async () => {
    const dto = Object.assign(new RegisterTeamManagerDto(), {
      fullName: 'Weak User',
      email: 'not-an-email',
      password: 'weak',
    });

    const errors = await validate(dto);
    const props = errors.map((e) => e.property);
    expect(props).toContain('email');
    expect(props).toContain('password');
  });

  it('rejects protected fields (role, verifiedAt, status) under forbidNonWhitelisted', async () => {
    const dto = Object.assign(new RegisterPlayerDto(), {
      fullName: 'Escalation Attempt',
      email: 'attacker@cricket.test',
      password: 'StrongPassword1!',
      role: 'SUPER_ADMIN',
      verifiedAt: '2026-01-01T00:00:00.000Z',
    });

    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });
    const props = errors.map((e) => e.property);
    expect(props).toContain('role');
    expect(props).toContain('verifiedAt');
  });

  it('rejects role escalation on RegisterOrganizerDto', async () => {
    const dto = Object.assign(new RegisterOrganizerDto(), {
      fullName: 'Org Escalate',
      email: 'org-escalate@cricket.test',
      password: 'StrongPassword1!',
      role: 'SUPER_ADMIN',
    });

    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });
    expect(errors.map((e) => e.property)).toContain('role');
  });
});
