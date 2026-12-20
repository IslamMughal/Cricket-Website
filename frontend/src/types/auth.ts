export interface OrganizationMembershipSummary {
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  role: string;
}

export interface TeamAssignmentSummary {
  teamId: string;
  teamName: string;
  organizationId: string | null;
  roleTitle: string;
}

export interface PublicUserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  status: string;
  roles: string[];
  permissions: string[];
  organizations: OrganizationMembershipSummary[];
  managedTeams: TeamAssignmentSummary[];
}

export interface AuthTokenResponse {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: string;
  user: PublicUserProfile;
}
