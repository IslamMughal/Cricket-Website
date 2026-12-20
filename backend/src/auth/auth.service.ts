import { createHash, randomBytes } from 'node:crypto';
import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import type { CookieOptions } from 'express';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  DEFAULT_ACCESS_TOKEN_TTL,
  DEFAULT_REFRESH_COOKIE_NAME,
  DEFAULT_REFRESH_TOKEN_DAYS,
  RoleName,
} from './auth.constants.js';
import type {
  AuthTokenResponse,
  AuthenticatedUser,
  JwtAccessPayload,
  PublicUserProfile,
} from './auth.types.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterOrganizerDto } from './dto/register-organizer.dto.js';
import type { RegisterPlayerDto } from './dto/register-player.dto.js';
import type { RegisterTeamManagerDto } from './dto/register-team-manager.dto.js';

const BCRYPT_ROUNDS = 12;

function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}

export interface LoginContext {
  userAgent?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  getRefreshCookieName(): string {
    return this.config.get<string>(
      'REFRESH_COOKIE_NAME',
      DEFAULT_REFRESH_COOKIE_NAME,
    );
  }

  getRefreshCookieOptions(expiresAt?: Date): CookieOptions {
    const isProduction = this.config.get<string>('NODE_ENV') === 'production';
    const secureFlag = this.config.get<string>('COOKIE_SECURE');
    const secure =
      secureFlag !== undefined ? secureFlag === 'true' : isProduction;

    const apiPrefix = this.config
      .get<string>('API_PREFIX', 'api/v1')
      .replace(/^\/+|\/+$/g, '');

    const options: CookieOptions = {
      httpOnly: true,
      secure,
      sameSite: 'lax',
      path: `/${apiPrefix}/auth`,
    };

    if (expiresAt) {
      options.expires = expiresAt;
      options.maxAge = Math.max(0, expiresAt.getTime() - Date.now());
    }

    return options;
  }

  private getAccessTokenTtl(): string {
    return this.config.get<string>(
      'JWT_ACCESS_EXPIRES_IN',
      DEFAULT_ACCESS_TOKEN_TTL,
    );
  }

  private getRefreshTokenExpiryDate(): Date {
    const daysRaw = Number(
      this.config.get<string | number>(
        'REFRESH_TOKEN_DAYS',
        DEFAULT_REFRESH_TOKEN_DAYS,
      ),
    );
    const days = Number.isFinite(daysRaw) && daysRaw > 0 ? daysRaw : DEFAULT_REFRESH_TOKEN_DAYS;
    return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  }

  hashRefreshToken(rawToken: string): string {
    return createHash('sha256').update(rawToken).digest('hex');
  }

  private generateRefreshToken(): string {
    return randomBytes(48).toString('base64url');
  }

  private getAccessSecret(): string {
    const secret = this.config.get<string>('JWT_ACCESS_SECRET');
    if (!secret || secret.trim().length < 16) {
      throw new InternalServerErrorException(
        'JWT_ACCESS_SECRET is missing or too short (minimum 16 characters)',
      );
    }
    return secret;
  }

  async loadAuthenticatedUser(
    userId: string,
    sessionId: string,
  ): Promise<AuthenticatedUser | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        avatarUrl: true,
        status: true,
        userRoles_userId: {
          select: {
            roles_roleId: {
              select: {
                name: true,
                rolePermissions_roleId: {
                  select: {
                    permissions_permissionId: {
                      select: { code: true },
                    },
                  },
                },
              },
            },
          },
        },
        organizationMembers_userId: {
          where: { status: 'active' },
          select: {
            organizationId: true,
            roles_roleId: {
              select: {
                name: true,
                rolePermissions_roleId: {
                  select: {
                    permissions_permissionId: {
                      select: { code: true },
                    },
                  },
                },
              },
            },
            organizations_organizationId: {
              select: {
                name: true,
                slug: true,
                status: true,
              },
            },
          },
        },
        teamManagers_userId: {
          select: {
            teamId: true,
            roleTitle: true,
            teams_teamId: {
              select: {
                name: true,
                organizationId: true,
                status: true,
              },
            },
          },
        },
        players_userId: {
          take: 1,
          select: {
            id: true,
          },
        },
      },
    });

    if (!user || user.status !== 'active') {
      return null;
    }

    const roleSet = new Set<string>();
    const permissionSet = new Set<string>();

    for (const ur of user.userRoles_userId) {
      roleSet.add(ur.roles_roleId.name);
      for (const rp of ur.roles_roleId.rolePermissions_roleId) {
        permissionSet.add(rp.permissions_permissionId.code);
      }
    }

    const organizations = user.organizationMembers_userId
      .filter((m) => m.organizations_organizationId.status === 'active')
      .map((m) => {
        const orgPermissionSet = new Set<string>();
        for (const rp of m.roles_roleId.rolePermissions_roleId) {
          orgPermissionSet.add(rp.permissions_permissionId.code);
          permissionSet.add(rp.permissions_permissionId.code);
        }
        return {
          organizationId: m.organizationId,
          organizationName: m.organizations_organizationId.name,
          organizationSlug: m.organizations_organizationId.slug,
          role: m.roles_roleId.name,
          permissions: Array.from(orgPermissionSet),
        };
      });

    const managedTeams = user.teamManagers_userId.map((tm) => ({
      teamId: tm.teamId,
      teamName: tm.teams_teamId.name,
      organizationId: tm.teams_teamId.organizationId,
      roleTitle: tm.roleTitle,
    }));

    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      avatarUrl: user.avatarUrl,
      status: user.status,
      sessionId,
      playerId: user.players_userId?.[0]?.id ?? null,
      roles: Array.from(roleSet),
      permissions: Array.from(permissionSet),
      organizations,
      managedTeams,
    };
  }

  toPublicProfile(user: AuthenticatedUser): PublicUserProfile {
    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      avatarUrl: user.avatarUrl,
      status: user.status,
      playerId: user.playerId,
      roles: user.roles,
      permissions: user.permissions,
      organizations: user.organizations.map((org) => ({
        organizationId: org.organizationId,
        organizationName: org.organizationName,
        organizationSlug: org.organizationSlug,
        role: org.role,
        ...(org.permissions ? { permissions: org.permissions } : {}),
      })),
      managedTeams: user.managedTeams,
    };
  }

  private async signAccessToken(user: AuthenticatedUser): Promise<string> {
    const payload: JwtAccessPayload = {
      sub: user.id,
      email: user.email,
      sid: user.sessionId,
      roles: user.roles,
    };

    return this.jwtService.signAsync(payload, {
      secret: this.getAccessSecret(),
      expiresIn: this.getAccessTokenTtl() as `${number}${'s' | 'm' | 'h' | 'd'}`,
    });
  }

  async login(
    dto: LoginDto,
    context: LoginContext = {},
  ): Promise<{
    response: AuthTokenResponse;
    refreshToken: string;
    refreshExpiresAt: Date;
  }> {
    const normalizedEmail = dto.email.trim().toLowerCase();

    const account = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: {
        id: true,
        passwordHash: true,
        status: true,
      },
    });

    if (!account) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordValid = await bcrypt.compare(dto.password, account.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (account.status !== 'active') {
      throw new UnauthorizedException('Account is inactive or suspended');
    }

    const refreshToken = this.generateRefreshToken();
    const refreshTokenHash = this.hashRefreshToken(refreshToken);
    const refreshExpiresAt = this.getRefreshTokenExpiryDate();

    const session = await this.prisma.userSession.create({
      data: {
        userId: account.id,
        refreshTokenHash,
        deviceName: dto.deviceName?.slice(0, 160) ?? null,
        userAgent: context.userAgent?.slice(0, 500) ?? null,
        expiresAt: refreshExpiresAt,
      },
      select: { id: true },
    });

    await this.prisma.user.update({
      where: { id: account.id },
      data: { lastLoginAt: new Date() },
    });

    const authUser = await this.loadAuthenticatedUser(account.id, session.id);
    if (!authUser) {
      throw new UnauthorizedException('Account is inactive or unavailable');
    }

    const accessToken = await this.signAccessToken(authUser);

    return {
      response: {
        accessToken,
        tokenType: 'Bearer',
        expiresIn: this.getAccessTokenTtl(),
        user: this.toPublicProfile(authUser),
      },
      refreshToken,
      refreshExpiresAt,
    };
  }

  async refresh(
    rawRefreshToken: string | undefined,
    context: LoginContext = {},
  ): Promise<{
    response: AuthTokenResponse;
    refreshToken: string;
    refreshExpiresAt: Date;
  }> {
    if (!rawRefreshToken) {
      throw new UnauthorizedException('Refresh token is required');
    }

    const tokenHash = this.hashRefreshToken(rawRefreshToken);
    const existingSession = await this.prisma.userSession.findUnique({
      where: { refreshTokenHash: tokenHash },
      select: {
        id: true,
        userId: true,
        deviceName: true,
        expiresAt: true,
        revokedAt: true,
      },
    });

    if (!existingSession) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Reuse detection: if a previously revoked token is presented again,
    // revoke all active sessions for that user.
    if (existingSession.revokedAt !== null) {
      await this.prisma.userSession.updateMany({
        where: { userId: existingSession.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException(
        'Refresh token has been revoked. Please sign in again.',
      );
    }

    if (existingSession.expiresAt.getTime() <= Date.now()) {
      await this.prisma.userSession.update({
        where: { id: existingSession.id },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Refresh token has expired');
    }

    const nextRefreshToken = this.generateRefreshToken();
    const nextRefreshTokenHash = this.hashRefreshToken(nextRefreshToken);
    const nextExpiresAt = this.getRefreshTokenExpiryDate();

    const [, newSession] = await this.prisma.$transaction([
      this.prisma.userSession.update({
        where: { id: existingSession.id },
        data: { revokedAt: new Date() },
      }),
      this.prisma.userSession.create({
        data: {
          userId: existingSession.userId,
          refreshTokenHash: nextRefreshTokenHash,
          deviceName: existingSession.deviceName,
          userAgent: context.userAgent?.slice(0, 500) ?? null,
          expiresAt: nextExpiresAt,
        },
        select: { id: true },
      }),
    ]);

    const authUser = await this.loadAuthenticatedUser(
      existingSession.userId,
      newSession.id,
    );
    if (!authUser) {
      await this.prisma.userSession.update({
        where: { id: newSession.id },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Account is inactive or unavailable');
    }

    const accessToken = await this.signAccessToken(authUser);

    return {
      response: {
        accessToken,
        tokenType: 'Bearer',
        expiresIn: this.getAccessTokenTtl(),
        user: this.toPublicProfile(authUser),
      },
      refreshToken: nextRefreshToken,
      refreshExpiresAt: nextExpiresAt,
    };
  }

  async logout(rawRefreshToken: string | undefined): Promise<void> {
    if (!rawRefreshToken) {
      return;
    }

    const tokenHash = this.hashRefreshToken(rawRefreshToken);
    await this.prisma.userSession.updateMany({
      where: { refreshTokenHash: tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async isSessionActive(sessionId: string): Promise<boolean> {
    const session = await this.prisma.userSession.findUnique({
      where: { id: sessionId },
      select: { revokedAt: true, expiresAt: true },
    });

    if (!session || session.revokedAt !== null) {
      return false;
    }

    return session.expiresAt.getTime() > Date.now();
  }

  getMe(user: AuthenticatedUser): PublicUserProfile {
    return this.toPublicProfile(user);
  }

  async registerTeamManager(dto: RegisterTeamManagerDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const fullName = dto.fullName.trim();
    const phone = dto.phone?.trim() || null;

    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException(
        'An account with this email address already exists',
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    try {
      const user = await this.prisma.$transaction(async (tx) => {
        const role = await tx.role.findUnique({
          where: { name: RoleName.TEAM_MANAGER },
          select: { id: true, name: true },
        });
        if (!role) {
          throw new InternalServerErrorException(
            'Required role TEAM_MANAGER is not configured',
          );
        }

        const created = await tx.user.create({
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
            emailVerifiedAt: true,
            createdAt: true,
          },
        });

        await tx.userRole.create({
          data: {
            userId: created.id,
            roleId: role.id,
          },
        });

        return created;
      });

      return {
        user: {
          ...user,
          roles: [RoleName.TEAM_MANAGER],
          playerId: null,
        },
        emailVerificationRequired: false,
        emailVerified: false,
      };
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictException(
          'An account with this email address already exists',
        );
      }
      throw error;
    }
  }

  async registerPlayer(dto: RegisterPlayerDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const fullName = dto.fullName.trim();
    const phone = dto.phone?.trim() || null;

    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException(
        'An account with this email address already exists',
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    try {
      const result = await this.prisma.$transaction(async (tx) => {
        const role = await tx.role.findUnique({
          where: { name: RoleName.PLAYER },
          select: { id: true, name: true },
        });
        if (!role) {
          throw new InternalServerErrorException(
            'Required role PLAYER is not configured',
          );
        }

        const createdUser = await tx.user.create({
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
            emailVerifiedAt: true,
            createdAt: true,
          },
        });

        await tx.userRole.create({
          data: {
            userId: createdUser.id,
            roleId: role.id,
          },
        });

        const createdPlayer = await tx.player.create({
          data: {
            userId: createdUser.id,
            fullName,
            dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : null,
            gender: dto.gender?.trim() || null,
            battingStyle: dto.battingStyle?.trim() || null,
            bowlingStyle: dto.bowlingStyle?.trim() || null,
            playingRole: dto.playingRole?.trim() || null,
            nationality: dto.nationality?.trim() || null,
            verifiedAt: null,
            verifiedBy: null,
          },
          select: {
            id: true,
            userId: true,
            fullName: true,
            dateOfBirth: true,
            gender: true,
            battingStyle: true,
            bowlingStyle: true,
            playingRole: true,
            nationality: true,
            verifiedAt: true,
            createdAt: true,
          },
        });

        return { createdUser, createdPlayer };
      });

      return {
        user: {
          ...result.createdUser,
          roles: [RoleName.PLAYER],
          playerId: result.createdPlayer.id,
        },
        player: result.createdPlayer,
        emailVerificationRequired: false,
        emailVerified: false,
      };
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictException(
          'An account with this email address already exists',
        );
      }
      throw error;
    }
  }

  async registerOrganizer(dto: RegisterOrganizerDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const fullName = dto.fullName.trim();
    const phone = dto.phone?.trim() || null;

    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException(
        'An account with this email address already exists',
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    try {
      const user = await this.prisma.$transaction(async (tx) => {
        const role = await tx.role.findUnique({
          where: { name: RoleName.ORGANIZATION_ADMIN },
          select: { id: true, name: true },
        });
        if (!role) {
          throw new InternalServerErrorException(
            'Required role ORGANIZATION_ADMIN is not configured',
          );
        }

        const created = await tx.user.create({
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
            emailVerifiedAt: true,
            createdAt: true,
          },
        });

        await tx.userRole.create({
          data: {
            userId: created.id,
            roleId: role.id,
          },
        });

        await tx.auditLog.create({
          data: {
            organizationId: null,
            userId: created.id,
            action: 'organizer.self_registered',
            entityType: 'user',
            entityId: created.id,
            newValues: {
              email: created.email,
              role: RoleName.ORGANIZATION_ADMIN,
              requiresSuperAdminApproval: false,
            },
          },
        });

        return created;
      });

      return {
        user: {
          ...user,
          roles: [RoleName.ORGANIZATION_ADMIN],
          playerId: null,
          organizations: [],
        },
        emailVerificationRequired: false,
        emailVerified: false,
        requiresOrganizationOnboarding: true,
      };
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictException(
          'An account with this email address already exists',
        );
      }
      throw error;
    }
  }
}
