import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { RoleName } from '../auth/auth.constants.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { TenantScopeService } from '../auth/tenant-scope.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateOrganizationDto } from './dto/create-organization.dto.js';
import type { UpdateOrganizationStatusDto } from './dto/update-organization-status.dto.js';
import type { UpdateOrganizationDto } from './dto/update-organization.dto.js';

const ORGANIZATION_SELECT = {
  id: true,
  name: true,
  slug: true,
  description: true,
  logoUrl: true,
  contactEmail: true,
  contactPhone: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  _count: {
    select: {
      tournaments_organizationId: true,
      teams_organizationId: true,
      organizationMembers_organizationId: true,
    },
  },
} satisfies Prisma.OrganizationSelect;

function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}

function formatOrganization(
  org: Prisma.OrganizationGetPayload<{ select: typeof ORGANIZATION_SELECT }>,
) {
  return {
    id: org.id,
    name: org.name,
    slug: org.slug,
    description: org.description,
    logoUrl: org.logoUrl,
    contactEmail: org.contactEmail,
    contactPhone: org.contactPhone,
    status: org.status,
    createdAt: org.createdAt,
    updatedAt: org.updatedAt,
    counts: {
      tournaments: org._count.tournaments_organizationId,
      teams: org._count.teams_organizationId,
      members: org._count.organizationMembers_organizationId,
    },
  };
}

@Injectable()
export class OrganizationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantScope: TenantScopeService,
  ) {}

  async create(dto: CreateOrganizationDto, user: AuthenticatedUser) {
    const isSuperAdmin = this.tenantScope.isSuperAdmin(user);

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const org = await tx.organization.create({
          data: {
            name: dto.name.trim(),
            slug: dto.slug.trim().toLowerCase(),
            description: dto.description?.trim() ?? null,
            logoUrl: dto.logoUrl?.trim() ?? null,
            contactEmail: dto.contactEmail?.trim().toLowerCase() ?? null,
            contactPhone: dto.contactPhone?.trim() ?? null,
            status: 'active',
            createdBy: user.id,
          },
          select: ORGANIZATION_SELECT,
        });

        let assignedMembershipId: string | null = null;
        if (!isSuperAdmin) {
          const orgRole = await tx.role.findUnique({
            where: { name: RoleName.ORGANIZATION_ADMIN },
            select: { id: true },
          });
          if (!orgRole) {
            throw new InternalServerErrorException(
              'Required role ORGANIZATION_ADMIN is not configured',
            );
          }

          const membership = await tx.organizationMember.create({
            data: {
              organizationId: org.id,
              userId: user.id,
              roleId: orgRole.id,
              status: 'active',
              joinedAt: new Date(),
            },
            select: { id: true },
          });
          assignedMembershipId = membership.id;

          await tx.auditLog.create({
            data: {
              organizationId: org.id,
              userId: user.id,
              action: 'organization.membership_assigned',
              entityType: 'organization_member',
              entityId: membership.id,
              newValues: {
                organizationId: org.id,
                memberUserId: user.id,
                role: RoleName.ORGANIZATION_ADMIN,
                status: 'active',
                source: 'organizer_onboarding',
              },
            },
          });
        }

        await tx.auditLog.create({
          data: {
            organizationId: org.id,
            userId: user.id,
            action: 'organization.created',
            entityType: 'organization',
            entityId: org.id,
            newValues: {
              id: org.id,
              name: org.name,
              slug: org.slug,
              status: org.status,
              createdBy: user.id,
              ownerMembershipId: assignedMembershipId,
            },
          },
        });

        if (!isSuperAdmin) {
          return tx.organization.findUniqueOrThrow({
            where: { id: org.id },
            select: ORGANIZATION_SELECT,
          });
        }

        return org;
      });

      return formatOrganization(created);
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictException(
          'An organization with this slug already exists',
        );
      }
      throw error;
    }
  }

  async findAll(user: AuthenticatedUser) {
    const where: Prisma.OrganizationWhereInput = this.tenantScope.isSuperAdmin(user)
      ? {}
      : { id: { in: this.tenantScope.getAdminOrganizationIds(user) } };

    const organizations = await this.prisma.organization.findMany({
      where,
      select: ORGANIZATION_SELECT,
      orderBy: { createdAt: 'desc' },
    });

    return organizations.map(formatOrganization);
  }

  async findOne(id: string, user: AuthenticatedUser) {
    this.tenantScope.assertOrganizationAccess(user, id, true);

    const organization = await this.prisma.organization.findUnique({
      where: { id },
      select: ORGANIZATION_SELECT,
    });

    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    return formatOrganization(organization);
  }

  async update(
    id: string,
    dto: UpdateOrganizationDto,
    user: AuthenticatedUser,
  ) {
    this.tenantScope.assertOrganizationAccess(user, id, true);

    const existing = await this.prisma.organization.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Organization not found');
    }

    try {
      const updated = await this.prisma.organization.update({
        where: { id },
        data: {
          ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
          ...(dto.slug !== undefined
            ? { slug: dto.slug.trim().toLowerCase() }
            : {}),
          ...(dto.description !== undefined
            ? { description: dto.description.trim() }
            : {}),
          ...(dto.logoUrl !== undefined
            ? { logoUrl: dto.logoUrl.trim() }
            : {}),
          ...(dto.contactEmail !== undefined
            ? { contactEmail: dto.contactEmail.trim().toLowerCase() }
            : {}),
          ...(dto.contactPhone !== undefined
            ? { contactPhone: dto.contactPhone.trim() }
            : {}),
          updatedAt: new Date(),
        },
        select: ORGANIZATION_SELECT,
      });

      return formatOrganization(updated);
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictException(
          'An organization with this slug already exists',
        );
      }
      throw error;
    }
  }

  async updateStatus(
    id: string,
    dto: UpdateOrganizationStatusDto,
    user: AuthenticatedUser,
  ) {
    this.tenantScope.assertOrganizationAccess(user, id, true);

    const existing = await this.prisma.organization.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Organization not found');
    }

    const updated = await this.prisma.organization.update({
      where: { id },
      data: {
        status: dto.status,
        updatedAt: new Date(),
      },
      select: ORGANIZATION_SELECT,
    });

    return formatOrganization(updated);
  }
}
