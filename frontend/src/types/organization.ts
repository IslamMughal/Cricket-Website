export const ORGANIZATION_STATUSES = [
  "active",
  "inactive",
  "suspended",
] as const;

export type OrganizationStatus = (typeof ORGANIZATION_STATUSES)[number];

export interface OrganizationCounts {
  tournaments: number;
  teams: number;
  members: number;
}

export interface OrganizationApiRecord {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  status: OrganizationStatus;
  createdAt: string;
  updatedAt: string;
  counts: OrganizationCounts;
}

export interface CreateOrganizationPayload {
  name: string;
  slug: string;
  description?: string;
  logoUrl?: string;
  contactEmail?: string;
  contactPhone?: string;
}

export interface UpdateOrganizationPayload {
  name?: string;
  slug?: string;
  description?: string;
  logoUrl?: string;
  contactEmail?: string;
  contactPhone?: string;
}

export interface UpdateOrganizationStatusPayload {
  status: OrganizationStatus;
}
