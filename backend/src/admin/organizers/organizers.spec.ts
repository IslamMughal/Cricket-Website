import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { validate } from 'class-validator';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PERMISSIONS_KEY, ROLES_KEY, RoleName } from '../../auth/auth.constants.js';
import type { AuthenticatedUser } from '../../auth/auth.types.js';
import { RolesGuard } from '../../auth/guards/roles.guard.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { AssignOrganizerOrganizationDto } from './dto/assign-organizer-organization.dto.js';
import { CreateOrganizerDto } from './dto/create-organizer.dto.js';
import { OrganizersController } from './organizers.controller.js';
import { OrganizersService } from './organizers.service.js';

function makeUser(overrides: Partial<AuthenticatedUser> = {}): AuthenticatedUser {
  return {
    id: '10000000-0000-4000-8000-000000000001',
    fullName: 'Platform Super Admin',
    email: 'superadmin@cricket.test',
    phone: null,
    avatarUrl: null,
    status: 'active',
    sessionId: 'sess-1',
    playerId: null,
    roles: [RoleName.SUPER_ADMIN],
    permissions: ['organizers:manage'],
    organizations: [],
    managedTeams: [],
    ...overrides,
  };
}

describe('OrganizersService (Super Admin)', () => {
  let tx: {
    role: { findUnique: ReturnType<typeof vi.fn> };
    user: { create: ReturnType<typeof vi.fn> };
    userRole: { create: ReturnType<typeof vi.fn> };
    organizationMember: {
      findUnique: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
    };
    auditLog: { create: ReturnType<typeof vi.fn> };
  };
  let prisma: {
    user: { findUnique: ReturnType<typeof vi.fn> };
    organization: { findUnique: ReturnType<typeof vi.fn> };
    organizationMember: { findUnique: ReturnType<typeof vi.fn> };
    $transaction: ReturnType<typeof vi.fn>;
  };
  let service: OrganizersService;

  const superAdmin = makeUser();
  const orgId = '20000000-0000-4000-8000-000000000001';

  beforeEach(() => {
    tx = {
      role: { findUnique: vi.fn() },
      user: { create: vi.fn() },
      userRole: { create: vi.fn().mockResolvedValue({}) },
      organizationMember: {
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
      },
      auditLog: { create: vi.fn().mockResolvedValue({}) },
    };
    prisma = {
      user: { findUnique: vi.fn() },
      organization: { findUnique: vi.fn() },
      organizationMember: { findUnique: vi.fn() },
      $transaction: vi.fn(async (fn: (client: typeof tx) => Promise<unknown>) =>
        fn(tx),
      ),
    };
    service = new OrganizersService(prisma as unknown as PrismaService);
  });

  it('creates an Organizer account, assigns ORGANIZATION_ADMIN membership, and writes audit log', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(null);
    prisma.organization.findUnique.mockResolvedValueOnce({
      id: orgId,
      name: 'Lahore Cricket Association',
      slug: 'lahore-cricket-association',
      status: 'active',
    });
    tx.role.findUnique.mockResolvedValueOnce({
      id: 'role-org-admin',
      name: RoleName.ORGANIZATION_ADMIN,
    });
    tx.user.create.mockResolvedValueOnce({
      id: 'org-user-1',
      fullName: 'New Organizer',
      email: 'new.org@cricket.test',
      phone: null,
      status: 'active',
      createdAt: new Date(),
    });
    tx.organizationMember.create.mockResolvedValueOnce({
      id: 'mem-1',
      organizationId: orgId,
      status: 'active',
      joinedAt: new Date(),
    });

    const dto = Object.assign(new CreateOrganizerDto(), {
      fullName: 'New Organizer',
      email: 'NEW.ORG@CRICKET.TEST',
      password: 'StrongPassword1!',
      organizationId: orgId,
    });

    const result = await service.create(dto, superAdmin);

    expect(result.user.roles).toEqual([RoleName.ORGANIZATION_ADMIN]);
    expect(result.membership.organizationId).toBe(orgId);
    expect('passwordHash' in result.user).toBe(false);
    expect(tx.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'organizer.created',
          userId: superAdmin.id,
          organizationId: orgId,
          entityType: 'user',
          entityId: 'org-user-1',
        }),
      }),
    );
  });

  it('rejects creating an Organizer for a missing or inactive organization', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(null);
    prisma.organization.findUnique.mockResolvedValueOnce(null);

    await expect(
      service.create(
        {
          fullName: 'Org',
          email: 'a@cricket.test',
          password: 'StrongPassword1!',
          organizationId: '20000000-0000-4000-8000-999999999999',
        },
        superAdmin,
      ),
    ).rejects.toThrow(NotFoundException);

    prisma.user.findUnique.mockResolvedValueOnce(null);
    prisma.organization.findUnique.mockResolvedValueOnce({
      id: orgId,
      name: 'Inactive Org',
      slug: 'inactive',
      status: 'inactive',
    });

    await expect(
      service.create(
        {
          fullName: 'Org',
          email: 'b@cricket.test',
          password: 'StrongPassword1!',
          organizationId: orgId,
        },
        superAdmin,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects duplicate active membership on assignOrganization', async () => {
    prisma.user.findUnique.mockResolvedValueOnce({
      id: 'org-user-1',
      email: 'org@cricket.test',
      status: 'active',
      userRoles_userId: [{ roles_roleId: { name: RoleName.ORGANIZATION_ADMIN } }],
    });
    prisma.organization.findUnique.mockResolvedValueOnce({
      id: orgId,
      name: 'LCA',
      slug: 'lca',
      status: 'active',
    });
    tx.role.findUnique.mockResolvedValueOnce({ id: 'role-org-admin' });
    tx.organizationMember.findUnique.mockResolvedValueOnce({
      id: 'mem-existing',
      status: 'active',
    });

    await expect(
      service.assignOrganization('org-user-1', { organizationId: orgId }, superAdmin),
    ).rejects.toThrow(ConflictException);
  });

  it('revokes organization membership softly (status=left) and writes audit log', async () => {
    prisma.organizationMember.findUnique.mockResolvedValueOnce({
      id: 'mem-1',
      organizationId: orgId,
      userId: 'org-user-1',
      status: 'active',
      roles_roleId: { name: RoleName.ORGANIZATION_ADMIN },
    });
    tx.organizationMember.update.mockResolvedValueOnce({
      id: 'mem-1',
      organizationId: orgId,
      userId: 'org-user-1',
      status: 'left',
    });

    const result = await service.revokeOrganization('org-user-1', orgId, superAdmin);
    expect(result.status).toBe('left');
    expect(tx.organizationMember.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'mem-1' },
        data: { status: 'left' },
      }),
    );
    expect(tx.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'organizer.organization_revoked',
          organizationId: orgId,
          userId: superAdmin.id,
        }),
      }),
    );
  });
});

describe('OrganizersController RBAC', () => {
  const reflector = new Reflector();
  const guard = new RolesGuard(reflector);

  it('requires SUPER_ADMIN and organizers:manage on controller', () => {
    expect(reflector.get(ROLES_KEY, OrganizersController)).toEqual([
      RoleName.SUPER_ADMIN,
    ]);
    expect(reflector.get(PERMISSIONS_KEY, OrganizersController)).toEqual([
      'organizers:manage',
    ]);
  });

  it('denies ORGANIZATION_ADMIN, TEAM_MANAGER, and PLAYER', () => {
    for (const role of [
      RoleName.ORGANIZATION_ADMIN,
      RoleName.TEAM_MANAGER,
      RoleName.PLAYER,
    ]) {
      const ctx = {
        getHandler: () => OrganizersController.prototype.create,
        getClass: () => OrganizersController,
        switchToHttp: () => ({
          getRequest: () => ({
            user: makeUser({ roles: [role], permissions: [] }),
          }),
        }),
      } as unknown as ExecutionContext;

      expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
    }
  });

  it('validates UUID on AssignOrganizerOrganizationDto', async () => {
    const bad = Object.assign(new AssignOrganizerOrganizationDto(), {
      organizationId: 'not-a-uuid',
    });
    const errors = await validate(bad);
    expect(errors.map((e) => e.property)).toContain('organizationId');
  });
});
