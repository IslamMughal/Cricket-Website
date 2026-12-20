import type { Request } from 'express';

export interface JwtAccessPayload {
  sub: string;
  email: string;
  sid: string;
  roles: string[];
  iat?: number;
  exp?: number;
}

export interface OrganizationMembershipSummary {
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  role: string;
  permissions?: string[];
}

export interface TeamAssignmentSummary {
  teamId: string;
  teamName: string;
  organizationId: string | null;
  roleTitle: string;
}

export interface AuthenticatedUser {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  status: string;
  sessionId: string;
  playerId: string | null;
  roles: string[];
  permissions: string[];
  organizations: OrganizationMembershipSummary[];
  managedTeams: TeamAssignmentSummary[];
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

export interface PublicUserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  status: string;
  playerId: string | null;
  roles: string[];
  permissions: string[];
  organizations: OrganizationMembershipSummary[];
  managedTeams: TeamAssignmentSummary[];
}

export interface AuthTokenResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
  user: PublicUserProfile;
}
