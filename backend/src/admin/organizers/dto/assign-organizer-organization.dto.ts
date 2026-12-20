import { IsUUID } from 'class-validator';

export class AssignOrganizerOrganizationDto {
  @IsUUID('4', { message: 'organizationId must be a valid UUID' })
  organizationId!: string;
}
