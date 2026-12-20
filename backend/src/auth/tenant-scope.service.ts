import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { RoleName } from './auth.constants.js';
import type { AuthenticatedUser } from './auth.types.js';

/**
 * Reusable tenant-isolation service for multi-organization and team-level
 * data scoping. Never trust organizationId/teamId supplied by the client
 * without verifying membership through this service.
 */
@Injectable()
export class TenantScopeService {
  constructor(private readonly prisma: PrismaService) {}

  isSuperAdmin(user: AuthenticatedUser): boolean {
    return user.roles.includes(RoleName.SUPER_ADMIN);
  }

  getAccessibleOrganizationIds(user: AuthenticatedUser): string[] {
    return user.organizations.map((org) => org.organizationId);
  }

  getAdminOrganizationIds(user: AuthenticatedUser): string[] {
    return user.organizations
      .filter((org) => org.role === RoleName.ORGANIZATION_ADMIN)
      .map((org) => org.organizationId);
  }

  getManagedTeamIds(user: AuthenticatedUser): string[] {
    return user.managedTeams.map((team) => team.teamId);
  }

  /**
   * Verifies that the user holds an active ORGANIZATION_ADMIN membership in
   * the specific target organization AND that this membership's role grants
   * the requested permission code. Never leaks permissions across orgs and
   * never treats a global TEAM_MANAGER role as an organization admin.
   */
  hasOrgPermission(
    user: AuthenticatedUser,
    organizationId: string,
    permissionCode: string,
  ): boolean {
    if (this.isSuperAdmin(user)) {
      return true;
    }

    const membership = user.organizations.find(
      (org) =>
        org.organizationId === organizationId &&
        org.role === RoleName.ORGANIZATION_ADMIN,
    );

    if (!membership || !Array.isArray(membership.permissions)) {
      return false;
    }

    return membership.permissions.includes(permissionCode);
  }

  assertOrganizationAccess(
    user: AuthenticatedUser,
    organizationId: string,
    requireOrgAdmin = false,
  ): void {
    if (this.isSuperAdmin(user)) {
      return;
    }

    const allowedIds = requireOrgAdmin
      ? this.getAdminOrganizationIds(user)
      : this.getAccessibleOrganizationIds(user);

    if (!allowedIds.includes(organizationId)) {
      throw new ForbiddenException(
        'You do not have access to this organization',
      );
    }
  }

  async assertTeamAccess(
    user: AuthenticatedUser,
    teamId: string,
  ): Promise<void> {
    if (this.isSuperAdmin(user)) {
      return;
    }

    const team = await this.prisma.team.findUnique({
      where: { id: teamId },
      select: { id: true, organizationId: true },
    });

    if (!team) {
      throw new NotFoundException('Team not found');
    }

    const adminOrgIds = this.getAdminOrganizationIds(user);
    if (team.organizationId && adminOrgIds.includes(team.organizationId)) {
      return;
    }

    const managedTeamIds = this.getManagedTeamIds(user);
    if (managedTeamIds.includes(team.id)) {
      return;
    }

    throw new ForbiddenException('You do not have access to this team');
  }

  async assertPlayerAccess(
    user: AuthenticatedUser,
    playerId: string,
  ): Promise<void> {
    if (this.isSuperAdmin(user)) {
      return;
    }

    const adminOrgIds = this.getAdminOrganizationIds(user);
    const managedTeamIds = this.getManagedTeamIds(user);

    const player = await this.prisma.player.findFirst({
      where: {
        id: playerId,
        OR: [
          {
            teamPlayers_playerId: {
              some: {
                OR: [
                  ...(managedTeamIds.length > 0
                    ? [{ teamId: { in: managedTeamIds } }]
                    : []),
                  ...(adminOrgIds.length > 0
                    ? [
                        {
                          teams_teamId: {
                            organizationId: { in: adminOrgIds },
                          },
                        },
                      ]
                    : []),
                ],
              },
            },
          },
          {
            registrationPlayers_playerId: {
              some: {
                tournamentTeamRegistrations_registrationId: {
                  OR: [
                    ...(managedTeamIds.length > 0
                      ? [{ teamId: { in: managedTeamIds } }]
                      : []),
                    ...(adminOrgIds.length > 0
                      ? [
                          {
                            tournaments_tournamentId: {
                              organizationId: { in: adminOrgIds },
                            },
                          },
                        ]
                      : []),
                  ],
                },
              },
            },
          },
        ],
      },
      select: { id: true },
    });

    if (!player) {
      throw new ForbiddenException('You do not have access to this player');
    }
  }

  async assertMatchAccess(
    user: AuthenticatedUser,
    matchId: string,
  ): Promise<void> {
    if (this.isSuperAdmin(user)) {
      return;
    }

    const match = await this.prisma.match.findUnique({
      where: { id: matchId },
      select: {
        id: true,
        tournaments_tournamentId: { select: { organizationId: true } },
        tournamentTeams_teamAId: { select: { teamId: true } },
        tournamentTeams_teamBId: { select: { teamId: true } },
      },
    });

    if (!match) {
      throw new NotFoundException('Match not found');
    }

    const adminOrgIds = this.getAdminOrganizationIds(user);
    if (adminOrgIds.includes(match.tournaments_tournamentId.organizationId)) {
      return;
    }

    const managedTeamIds = this.getManagedTeamIds(user);
    if (
      managedTeamIds.includes(match.tournamentTeams_teamAId.teamId) ||
      managedTeamIds.includes(match.tournamentTeams_teamBId.teamId)
    ) {
      return;
    }

    throw new ForbiddenException('You do not have access to this match');
  }

  organizationWhere(user: AuthenticatedUser): Prisma.OrganizationWhereInput {
    if (this.isSuperAdmin(user)) {
      return {};
    }
    const orgIds = this.getAccessibleOrganizationIds(user);
    return { id: { in: orgIds } };
  }

  tournamentWhere(user: AuthenticatedUser): Prisma.TournamentWhereInput {
    if (this.isSuperAdmin(user)) {
      return {};
    }
    const adminOrgIds = this.getAdminOrganizationIds(user);
    const managedTeamIds = this.getManagedTeamIds(user);

    const conditions: Prisma.TournamentWhereInput[] = [];
    if (adminOrgIds.length > 0) {
      conditions.push({ organizationId: { in: adminOrgIds } });
    }
    if (managedTeamIds.length > 0) {
      conditions.push({
        tournamentTeams_tournamentId: {
          some: { teamId: { in: managedTeamIds } },
        },
      });
    }

    return conditions.length > 0 ? { OR: conditions } : { id: { in: [] } };
  }

  teamWhere(user: AuthenticatedUser): Prisma.TeamWhereInput {
    if (this.isSuperAdmin(user)) {
      return {};
    }
    const adminOrgIds = this.getAdminOrganizationIds(user);
    const managedTeamIds = this.getManagedTeamIds(user);

    const conditions: Prisma.TeamWhereInput[] = [];
    if (adminOrgIds.length > 0) {
      conditions.push({ organizationId: { in: adminOrgIds } });
    }
    if (managedTeamIds.length > 0) {
      conditions.push({ id: { in: managedTeamIds } });
    }

    return conditions.length > 0 ? { OR: conditions } : { id: { in: [] } };
  }

  matchWhere(user: AuthenticatedUser): Prisma.MatchWhereInput {
    if (this.isSuperAdmin(user)) {
      return {};
    }
    const adminOrgIds = this.getAdminOrganizationIds(user);
    const managedTeamIds = this.getManagedTeamIds(user);

    const conditions: Prisma.MatchWhereInput[] = [];
    if (adminOrgIds.length > 0) {
      conditions.push({
        tournaments_tournamentId: { organizationId: { in: adminOrgIds } },
      });
    }
    if (managedTeamIds.length > 0) {
      conditions.push({
        OR: [
          { tournamentTeams_teamAId: { teamId: { in: managedTeamIds } } },
          { tournamentTeams_teamBId: { teamId: { in: managedTeamIds } } },
        ],
      });
    }

    return conditions.length > 0 ? { OR: conditions } : { id: { in: [] } };
  }

  playerWhere(user: AuthenticatedUser): Prisma.PlayerWhereInput {
    if (this.isSuperAdmin(user)) {
      return {};
    }
    const adminOrgIds = this.getAdminOrganizationIds(user);
    const managedTeamIds = this.getManagedTeamIds(user);

    const teamConditions: Prisma.TeamPlayerWhereInput[] = [];
    const regConditions: Prisma.RegistrationPlayerWhereInput[] = [];

    if (managedTeamIds.length > 0) {
      teamConditions.push({ teamId: { in: managedTeamIds } });
      regConditions.push({
        tournamentTeamRegistrations_registrationId: {
          teamId: { in: managedTeamIds },
        },
      });
    }

    if (adminOrgIds.length > 0) {
      teamConditions.push({
        teams_teamId: { organizationId: { in: adminOrgIds } },
      });
      regConditions.push({
        tournamentTeamRegistrations_registrationId: {
          tournaments_tournamentId: { organizationId: { in: adminOrgIds } },
        },
      });
    }

    if (teamConditions.length === 0 && regConditions.length === 0) {
      return { id: { in: [] } };
    }

    return {
      OR: [
        { teamPlayers_playerId: { some: { OR: teamConditions } } },
        { registrationPlayers_playerId: { some: { OR: regConditions } } },
      ],
    };
  }
}
