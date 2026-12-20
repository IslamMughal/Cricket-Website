import { apiRequest } from "@/lib/api";
import type {
  CreateOrganizationPayload,
  OrganizationApiRecord,
  OrganizationStatus,
  UpdateOrganizationPayload,
} from "@/types/organization";

export function listOrganizations(): Promise<OrganizationApiRecord[]> {
  return apiRequest<OrganizationApiRecord[]>("/organizations", {
    method: "GET",
  });
}

export function getOrganization(id: string): Promise<OrganizationApiRecord> {
  return apiRequest<OrganizationApiRecord>(
    `/organizations/${encodeURIComponent(id)}`,
    {
      method: "GET",
    },
  );
}

export function createOrganization(
  payload: CreateOrganizationPayload,
): Promise<OrganizationApiRecord> {
  return apiRequest<OrganizationApiRecord>("/organizations", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateOrganization(
  id: string,
  payload: UpdateOrganizationPayload,
): Promise<OrganizationApiRecord> {
  return apiRequest<OrganizationApiRecord>(
    `/organizations/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
}

export function updateOrganizationStatus(
  id: string,
  status: OrganizationStatus,
): Promise<OrganizationApiRecord> {
  return apiRequest<OrganizationApiRecord>(
    `/organizations/${encodeURIComponent(id)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    },
  );
}
