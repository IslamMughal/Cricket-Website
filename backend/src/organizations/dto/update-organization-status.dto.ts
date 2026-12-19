import { IsIn } from 'class-validator';

export const ORGANIZATION_STATUSES = [
  'active',
  'inactive',
  'suspended',
] as const;

export type OrganizationStatus = (typeof ORGANIZATION_STATUSES)[number];

export class UpdateOrganizationStatusDto {
  @IsIn(ORGANIZATION_STATUSES, {
    message: 'Status must be one of: active, inactive, suspended',
  })
  status!: OrganizationStatus;
}
