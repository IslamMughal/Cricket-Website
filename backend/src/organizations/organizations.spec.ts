import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
  type ExecutionContext,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import { validate } from 'class-validator';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ROLES_KEY, RoleName } from '../auth/auth.constants.js';
import type { AuthService } from '../auth/auth.service.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { TenantScopeService } from '../auth/tenant-scope.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { CreateOrganizationDto } from './dto/create-organization.dto.js';
import { UpdateOrganizationStatusDto } from './dto/update-organization-status.dto.js';
import { UpdateOrganizationDto } from './dto/update-organization.dto.js';
import { OrganizationsController } from './organizations.controller.js';
import { OrganizationsService } from './organizations.service.js';

function makeUser(overrides: Partial<AuthenticatedUser> = {}): AuthenticatedUser {
  return {
    id: '10000000-0000-4000-8000-000000000001',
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

function makeOrgRow(overrides: Record<string, unknown> = {}) {
  const now = new Date('2026-01-01T00:00:00.000Z');
  return {
    id: '20000000-0000-4000-8000-000000000001',
    name: 'Lahore Cricket Association',
    slug: 'lahore-cricket-association',
    description: 'Premier regional association',
    logoUrl: 'https://example.com/logo.png',
    contactEmail: 'info@lca.test',
    contactPhone: '+92-300-1234567',
    status: 'active',
    createdAt: now,
    updatedAt: now,
    _count: {
      tournaments_organizationId: 1,
      teams_organizationId: 3,
      organizationMembers_organizationId: 2,
    },
    ...overrides,
  };
}

function makeMockContext(opts: {
  handler: (...args: unknown[]) => unknown;
  headers?: Record<string, string>;
  user?: AuthenticatedUser;
}): ExecutionContext {
  const request: Record<string, unknown> = {
    headers: opts.headers ?? {},
    user: opts.user,
  };
  return {
    getHandler: () => opts.handler,
    getClass: () => OrganizationsController,
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
}

describe('OrganizationsService', () => {
  let prisma: {
    organization: {
      create: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      findUniqueOrThrow: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
    };
    role: {
      findUnique: ReturnType<typeof vi.fn>;
    };
    organizationMember: {
      create: ReturnType<typeof vi.fn>;
    };
    auditLog: {
      create: ReturnType<typeof vi.fn>;
    };
    $transaction: ReturnType<typeof vi.fn>;
  };
  let tenantScope: TenantScopeService;
  let service: OrganizationsService;

  const superAdmin = makeUser({
    id: '10000000-0000-4000-8000-000000000001',
    roles: [RoleName.SUPER_ADMIN],
  });

  const orgAdmin = makeUser({
    id: '10000000-0000-4000-8000-000000000002',
    roles: [RoleName.ORGANIZATION_ADMIN],
    organizations: [
      {
        organizationId: '20000000-0000-4000-8000-000000000001',
        organizationName: 'Lahore Cricket Association',
        organizationSlug: 'lahore-cricket-association',
        role: RoleName.ORGANIZATION_ADMIN,
      },
    ],
  });

  const teamManager = makeUser({
    id: '10000000-0000-4000-8000-000000000009',
    roles: [RoleName.TEAM_MANAGER],
    organizations: [],
  });

  beforeEach(() => {
    prisma = {
      organization: {
        create: vi.fn(),
        findMany: vi.fn(),
        findUnique: vi.fn(),
        findUniqueOrThrow: vi.fn(),
        update: vi.fn(),
      },
      role: {
        findUnique: vi.fn(),
      },
      organizationMember: {
        create: vi.fn(),
      },
      auditLog: {
        create: vi.fn().mockResolvedValue({}),
      },
      $transaction: vi.fn(async (fn: (tx: typeof prisma) => Promise<unknown>) =>
        fn(prisma),
      ),
    };
    tenantScope = new TenantScopeService(prisma as unknown as PrismaService);
    service = new OrganizationsService(
      prisma as unknown as PrismaService,
      tenantScope,
    );
  });

  it('SUPER_ADMIN creates an organization with normalized fields and safe response shape', async () => {
    const row = makeOrgRow();
    prisma.organization.create.mockResolvedValueOnce(row);

    const dto = Object.assign(new CreateOrganizationDto(), {
      name: '  Lahore Cricket Association  ',
      slug: '  LAHORE-CRICKET-ASSOCIATION  ',
      description: '  Premier regional association  ',
      contactEmail: '  INFO@LCA.TEST  ',
    });

    const result = await service.create(dto, superAdmin);

    expect(prisma.organization.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: 'Lahore Cricket Association',
          slug: 'lahore-cricket-association',
          description: 'Premier regional association',
          contactEmail: 'info@lca.test',
          status: 'active',
          createdBy: superAdmin.id,
        }),
      }),
    );
    expect(result.id).toBe(row.id);
    expect(result.counts).toEqual({ tournaments: 1, teams: 3, members: 2 });
    expect('createdBy' in result).toBe(false);
    expect('_count' in result).toBe(false);
    expect(prisma.organizationMember.create).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'organization.created',
          userId: superAdmin.id,
        }),
      }),
    );
  });

  it('ORGANIZATION_ADMIN creates their own organization with active membership and audit logs', async () => {
    const row = makeOrgRow({
      id: '20000000-0000-4000-8000-000000000010',
      name: 'Multan Cricket Board',
      slug: 'multan-cricket-board',
    });
    prisma.organization.create.mockResolvedValueOnce(row);
    prisma.role.findUnique.mockResolvedValueOnce({ id: 'role-org-admin' });
    prisma.organizationMember.create.mockResolvedValueOnce({ id: 'mem-new-1' });
    prisma.organization.findUniqueOrThrow.mockResolvedValueOnce(row);

    const dto = Object.assign(new CreateOrganizationDto(), {
      name: 'Multan Cricket Board',
      slug: 'multan-cricket-board',
      contactEmail: 'info@mcb.test',
    });

    const result = await service.create(dto, orgAdmin);

    expect(result.id).toBe(row.id);
    expect(prisma.organizationMember.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        organizationId: row.id,
        userId: orgAdmin.id,
        roleId: 'role-org-admin',
        status: 'active',
      }),
      select: { id: true },
    });
    expect(prisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'organization.membership_assigned',
          organizationId: row.id,
          userId: orgAdmin.id,
        }),
      }),
    );
    expect(prisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'organization.created',
          organizationId: row.id,
          userId: orgAdmin.id,
        }),
      }),
    );
  });

  it('throws ConflictException when creating an organization with a duplicate slug', async () => {
    prisma.organization.create.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: '6.19.3',
      }),
    );

    const dto = Object.assign(new CreateOrganizationDto(), {
      name: 'Duplicate Org',
      slug: 'lahore-cricket-association',
    });

    await expect(service.create(dto, superAdmin)).rejects.toThrow(
      ConflictException,
    );
  });

  it('SUPER_ADMIN lists all organizations without tenant filter', async () => {
    prisma.organization.findMany.mockResolvedValueOnce([
      makeOrgRow({ id: '20000000-0000-4000-8000-000000000001' }),
      makeOrgRow({
        id: '20000000-0000-4000-8000-000000000002',
        slug: 'karachi-events',
      }),
    ]);

    const result = await service.findAll(superAdmin);

    expect(prisma.organization.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: {} }),
    );
    expect(result).toHaveLength(2);
  });

  it('ORGANIZATION_ADMIN lists only organizations where they have active admin membership', async () => {
    prisma.organization.findMany.mockResolvedValueOnce([
      makeOrgRow({ id: '20000000-0000-4000-8000-000000000001' }),
    ]);

    const result = await service.findAll(orgAdmin);

    expect(prisma.organization.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: { in: ['20000000-0000-4000-8000-000000000001'] } },
      }),
    );
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('20000000-0000-4000-8000-000000000001');
  });

  it('ORGANIZATION_ADMIN can view their own organization', async () => {
    const row = makeOrgRow({ id: '20000000-0000-4000-8000-000000000001' });
    prisma.organization.findUnique.mockResolvedValueOnce(row);

    const result = await service.findOne(row.id, orgAdmin);
    expect(result.id).toBe(row.id);
  });

  it('ORGANIZATION_ADMIN cannot view or update another organization', async () => {
    await expect(
      service.findOne('20000000-0000-4000-8000-000000000002', orgAdmin),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      service.update(
        '20000000-0000-4000-8000-000000000002',
        { name: 'Tampered Name' },
        orgAdmin,
      ),
    ).rejects.toThrow(ForbiddenException);

    expect(prisma.organization.findUnique).not.toHaveBeenCalled();
    expect(prisma.organization.update).not.toHaveBeenCalled();
  });

  it('ORGANIZATION_ADMIN can update their own organization without changing status', async () => {
    const id = '20000000-0000-4000-8000-000000000001';
    prisma.organization.findUnique.mockResolvedValueOnce({ id });
    prisma.organization.update.mockResolvedValueOnce(
      makeOrgRow({ id, name: 'Updated Association' }),
    );

    const result = await service.update(
      id,
      { name: '  Updated Association  ' },
      orgAdmin,
    );

    expect(result.name).toBe('Updated Association');
    const updateArg = prisma.organization.update.mock.calls[0][0];
    expect(updateArg.data.status).toBeUndefined();
    expect(updateArg.data.createdBy).toBeUndefined();
  });

  it('throws NotFoundException when updating a non-existent organization as SUPER_ADMIN', async () => {
    prisma.organization.findUnique.mockResolvedValueOnce(null);

    await expect(
      service.update(
        '20000000-0000-4000-8000-999999999999',
        { name: 'Ghost Org' },
        superAdmin,
      ),
    ).rejects.toThrow(NotFoundException);
  });

  it('SUPER_ADMIN can update organization status', async () => {
    const id = '20000000-0000-4000-8000-000000000001';
    prisma.organization.findUnique.mockResolvedValueOnce({ id });
    prisma.organization.update.mockResolvedValueOnce(
      makeOrgRow({ id, status: 'inactive' }),
    );

    const result = await service.updateStatus(
      id,
      { status: 'inactive' },
      superAdmin,
    );
    expect(result.status).toBe('inactive');
  });

  it('TEAM_MANAGER is denied by TenantScopeService on organization operations', async () => {
    await expect(
      service.findOne('20000000-0000-4000-8000-000000000001', teamManager),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      service.update(
        '20000000-0000-4000-8000-000000000001',
        { name: 'Nope' },
        teamManager,
      ),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      service.updateStatus(
        '20000000-0000-4000-8000-000000000001',
        { status: 'suspended' },
        teamManager,
      ),
    ).rejects.toThrow(ForbiddenException);
  });
});

describe('OrganizationsController RBAC & Auth Guards', () => {
  const reflector = new Reflector();
  const rolesGuard = new RolesGuard(reflector);

  const superAdmin = makeUser({ roles: [RoleName.SUPER_ADMIN] });
  const orgAdmin = makeUser({ roles: [RoleName.ORGANIZATION_ADMIN] });
  const teamManager = makeUser({ roles: [RoleName.TEAM_MANAGER] });

  it('declares expected @Roles metadata on every endpoint', () => {
    expect(
      reflector.get(ROLES_KEY, OrganizationsController.prototype.create),
    ).toEqual([RoleName.SUPER_ADMIN, RoleName.ORGANIZATION_ADMIN]);
    expect(
      reflector.get(ROLES_KEY, OrganizationsController.prototype.findAll),
    ).toEqual([RoleName.SUPER_ADMIN, RoleName.ORGANIZATION_ADMIN]);
    expect(
      reflector.get(ROLES_KEY, OrganizationsController.prototype.findOne),
    ).toEqual([RoleName.SUPER_ADMIN, RoleName.ORGANIZATION_ADMIN]);
    expect(
      reflector.get(ROLES_KEY, OrganizationsController.prototype.update),
    ).toEqual([RoleName.SUPER_ADMIN, RoleName.ORGANIZATION_ADMIN]);
    expect(
      reflector.get(ROLES_KEY, OrganizationsController.prototype.updateStatus),
    ).toEqual([RoleName.SUPER_ADMIN]);
  });

  it('blocks TEAM_MANAGER on all organization endpoints', () => {
    const handlers = [
      OrganizationsController.prototype.create,
      OrganizationsController.prototype.findAll,
      OrganizationsController.prototype.findOne,
      OrganizationsController.prototype.update,
      OrganizationsController.prototype.updateStatus,
    ];

    for (const handler of handlers) {
      expect(() =>
        rolesGuard.canActivate(makeMockContext({ handler, user: teamManager })),
      ).toThrow(ForbiddenException);
    }
  });

  it('blocks ORGANIZATION_ADMIN from updateStatus and allows create', () => {
    expect(
      rolesGuard.canActivate(
        makeMockContext({
          handler: OrganizationsController.prototype.create,
          user: orgAdmin,
        }),
      ),
    ).toBe(true);

    expect(() =>
      rolesGuard.canActivate(
        makeMockContext({
          handler: OrganizationsController.prototype.updateStatus,
          user: orgAdmin,
        }),
      ),
    ).toThrow(ForbiddenException);
  });

  it('blocks PLAYER on all organization endpoints', () => {
    const player = makeUser({ roles: [RoleName.PLAYER] });
    const handlers = [
      OrganizationsController.prototype.create,
      OrganizationsController.prototype.findAll,
      OrganizationsController.prototype.findOne,
      OrganizationsController.prototype.update,
      OrganizationsController.prototype.updateStatus,
    ];

    for (const handler of handlers) {
      expect(() =>
        rolesGuard.canActivate(makeMockContext({ handler, user: player })),
      ).toThrow(ForbiddenException);
    }
  });

  it('allows SUPER_ADMIN on all organization endpoints', () => {
    const handlers = [
      OrganizationsController.prototype.create,
      OrganizationsController.prototype.findAll,
      OrganizationsController.prototype.findOne,
      OrganizationsController.prototype.update,
      OrganizationsController.prototype.updateStatus,
    ];

    for (const handler of handlers) {
      expect(
        rolesGuard.canActivate(makeMockContext({ handler, user: superAdmin })),
      ).toBe(true);
    }
  });

  it('rejects unauthenticated requests via AuthGuard', async () => {
    const authGuard = new AuthGuard(
      reflector,
      new JwtService({ secret: 'unit-test-secret-with-at-least-32-chars!!' }),
      {
        get: vi.fn().mockReturnValue('unit-test-secret-with-at-least-32-chars!!'),
      } as unknown as ConfigService,
      {} as AuthService,
    );

    await expect(
      authGuard.canActivate(
        makeMockContext({
          handler: OrganizationsController.prototype.findAll,
        }),
      ),
    ).rejects.toThrow(UnauthorizedException);
  });
});

describe('Organization DTO validation', () => {
  it('accepts valid CreateOrganizationDto payload', async () => {
    const dto = Object.assign(new CreateOrganizationDto(), {
      name: 'Islamabad Cricket Board',
      slug: 'islamabad-cricket-board',
      description: 'Official regional board',
      logoUrl: 'https://example.com/logo.png',
      contactEmail: 'contact@icb.test',
      contactPhone: '+92-51-1234567',
    });

    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('rejects invalid CreateOrganizationDto payloads', async () => {
    const dto = Object.assign(new CreateOrganizationDto(), {
      name: 'A',
      slug: 'Invalid Slug With Spaces!',
      logoUrl: 'not-a-url',
      contactEmail: 'not-an-email',
    });

    const errors = await validate(dto);
    const fields = errors.map((e) => e.property);
    expect(fields).toContain('name');
    expect(fields).toContain('slug');
    expect(fields).toContain('logoUrl');
    expect(fields).toContain('contactEmail');
  });

  it('rejects invalid UpdateOrganizationDto fields', async () => {
    const dto = Object.assign(new UpdateOrganizationDto(), {
      slug: 'UPPERCASE_INVALID',
      contactEmail: 'bad-email',
    });

    const errors = await validate(dto);
    const fields = errors.map((e) => e.property);
    expect(fields).toContain('slug');
    expect(fields).toContain('contactEmail');
  });

  it('validates UpdateOrganizationStatusDto against allowed schema statuses', async () => {
    for (const status of ['active', 'inactive', 'suspended'] as const) {
      const dto = Object.assign(new UpdateOrganizationStatusDto(), { status });
      expect(await validate(dto)).toHaveLength(0);
    }

    const invalid = Object.assign(new UpdateOrganizationStatusDto(), {
      status: 'deleted',
    });
    const errors = await validate(invalid);
    expect(errors.map((e) => e.property)).toContain('status');
  });
});
