import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { RoleName } from '../../auth/auth.constants.js';
import type { AuthenticatedUser } from '../../auth/auth.types.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { AssignOrganizerOrganizationDto } from './dto/assign-organizer-organization.dto.js';
import type { CreateOrganizerDto } from './dto/create-organizer.dto.js';

const BCRYPT_ROUNDS = 12;

function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}

@Injectable()
export class OrganizersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateOrganizerDto, actor: AuthenticatedUser) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const fullName = dto.fullName.trim();
    const phone = dto.phone?.trim() || null;

    const existingUser = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });
    if (existingUser) {
      throw new ConflictException(
        'An account with this email address already exists',
      );
    }

    const organization = await this.prisma.organization.findUnique({
      where: { id: dto.organizationId },
      select: { id: true, name: true, slug: true, status: true },
    });
    if (!organization) {
      throw new NotFoundException('Organization not found');
    }
    if (organization.status !== 'active') {
      throw new BadRequestException(
        'Cannot assign an Organizer to an inactive or suspended organization',
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    try {
      return await this.prisma.$transaction(async (tx) => {
        const orgRole = await tx.role.findUnique({
          where: { name: RoleName.ORGANIZATION_ADMIN },
          select: { id: true, name: true },
        });
        if (!orgRole) {
          throw new InternalServerErrorException(
            'Required role ORGANIZATION_ADMIN is not configured',
          );
        }

        const user = await tx.user.create({
          data: {
            fullName,
            email: normalizedEmail,
            phone,
            passwordHash,
            status: 'active',
            emailVerifiedAt: null,
          },
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            status: true,
            createdAt: true,
          },
        });

        await tx.userRole.create({
          data: {
            userId: user.id,
            roleId: orgRole.id,
          },
        });

        const membership = await tx.organizationMember.create({
          data: {
            organizationId: organization.id,
            userId: user.id,
            roleId: orgRole.id,
            status: 'active',
            joinedAt: new Date(),
          },
          select: {
            id: true,
            organizationId: true,
            status: true,
            joinedAt: true,
          },
        });

        await tx.auditLog.create({
          data: {
            organizationId: organization.id,
            userId: actor.id,
            action: 'organizer.created',
            entityType: 'user',
            entityId: user.id,
            newValues: {
              organizerUserId: user.id,
              email: user.email,
              organizationId: organization.id,
              role: RoleName.ORGANIZATION_ADMIN,
              membershipId: membership.id,
              membershipStatus: membership.status,
            },
          },
        });

        return {
          user: {
            ...user,
            roles: [RoleName.ORGANIZATION_ADMIN],
          },
          membership: {
            ...membership,
            organizationName: organization.name,
            organizationSlug: organization.slug,
            role: RoleName.ORGANIZATION_ADMIN,
          },
        };
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictException(
          'An account or organization membership with these details already exists',
        );
      }
      throw error;
    }
  }

  async assignOrganization(
    userId: string,
    dto: AssignOrganizerOrganizationDto,
    actor: AuthenticatedUser,
  ) {
    const [targetUser, organization] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          status: true,
          userRoles_userId: {
            select: { roles_roleId: { select: { name: true } } },
          },
        },
      }),
      this.prisma.organization.findUnique({
        where: { id: dto.organizationId },
        select: { id: true, name: true, slug: true, status: true },
      }),
    ]);

    if (!targetUser) {
      throw new NotFoundException('Organizer account not found');
    }
    const isOrganizer = targetUser.userRoles_userId.some(
      (ur) => ur.roles_roleId.name === RoleName.ORGANIZATION_ADMIN,
    );
    if (!isOrganizer) {
      throw new BadRequestException(
        'Target user does not have the ORGANIZATION_ADMIN role',
      );
    }
    if (targetUser.status !== 'active') {
      throw new BadRequestException('Target Organizer account is not active');
    }

    if (!organization) {
      throw new NotFoundException('Organization not found');
    }
    if (organization.status !== 'active') {
      throw new BadRequestException(
        'Cannot assign an Organizer to an inactive or suspended organization',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const orgRole = await tx.role.findUnique({
        where: { name: RoleName.ORGANIZATION_ADMIN },
        select: { id: true },
      });
      if (!orgRole) {
        throw new InternalServerErrorException(
          'Required role ORGANIZATION_ADMIN is not configured',
        );
      }

      const existing = await tx.organizationMember.findUnique({
        where: {
          organizationId_userId: {
            organizationId: organization.id,
            userId: targetUser.id,
          },
        },
        select: { id: true, status: true },
      });

      if (existing && existing.status === 'active') {
        throw new ConflictException(
          'Organizer is already an active member of this organization',
        );
      }

      const membership = existing
        ? await tx.organizationMember.update({
            where: { id: existing.id },
            data: {
              roleId: orgRole.id,
              status: 'active',
              joinedAt: new Date(),
            },
            select: {
              id: true,
              organizationId: true,
              userId: true,
              status: true,
              joinedAt: true,
            },
          })
        : await tx.organizationMember.create({
            data: {
              organizationId: organization.id,
              userId: targetUser.id,
              roleId: orgRole.id,
              status: 'active',
              joinedAt: new Date(),
            },
            select: {
              id: true,
              organizationId: true,
              userId: true,
              status: true,
              joinedAt: true,
            },
          });

      await tx.auditLog.create({
        data: {
          organizationId: organization.id,
          userId: actor.id,
          action: 'organizer.organization_assigned',
          entityType: 'organization_member',
          entityId: membership.id,
          oldValues: existing ? { status: existing.status } : undefined,
          newValues: {
            organizerUserId: targetUser.id,
            organizationId: organization.id,
            role: RoleName.ORGANIZATION_ADMIN,
            status: membership.status,
          },
        },
      });

      return {
        ...membership,
        organizationName: organization.name,
        organizationSlug: organization.slug,
        role: RoleName.ORGANIZATION_ADMIN,
      };
    });
  }

  async revokeOrganization(
    userId: string,
    organizationId: string,
    actor: AuthenticatedUser,
  ) {
    const existing = await this.prisma.organizationMember.findUnique({
      where: {
        organizationId_userId: {
          organizationId,
          userId,
        },
      },
      select: {
        id: true,
        organizationId: true,
        userId: true,
        status: true,
        roles_roleId: { select: { name: true } },
      },
    });

    if (!existing) {
      throw new NotFoundException('Organization membership not found');
    }
    if (existing.roles_roleId.name !== RoleName.ORGANIZATION_ADMIN) {
      throw new BadRequestException(
        'Membership does not belong to an ORGANIZATION_ADMIN role',
      );
    }
    if (existing.status === 'left') {
      return {
        id: existing.id,
        organizationId: existing.organizationId,
        userId: existing.userId,
        status: existing.status,
        message: 'Membership was already revoked',
      };
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.organizationMember.update({
        where: { id: existing.id },
        data: { status: 'left' },
        select: {
          id: true,
          organizationId: true,
          userId: true,
          status: true,
        },
      });

      await tx.auditLog.create({
        data: {
          organizationId,
          userId: actor.id,
          action: 'organizer.organization_revoked',
          entityType: 'organization_member',
          entityId: updated.id,
          oldValues: {
            organizerUserId: userId,
            organizationId,
            status: existing.status,
          },
          newValues: {
            organizerUserId: userId,
            organizationId,
            status: updated.status,
          },
        },
      });

      return {
        ...updated,
        message: 'Organizer organization membership revoked',
      };
    });
  }
}
