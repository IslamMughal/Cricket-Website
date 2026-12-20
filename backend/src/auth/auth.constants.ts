export const RoleName = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ORGANIZATION_ADMIN: 'ORGANIZATION_ADMIN',
  TEAM_MANAGER: 'TEAM_MANAGER',
  PLAYER: 'PLAYER',
} as const;

export type AppRole = (typeof RoleName)[keyof typeof RoleName];

export const IS_PUBLIC_KEY = 'isPublic';
export const ROLES_KEY = 'roles';
export const PERMISSIONS_KEY = 'permissions';

export const DEFAULT_ACCESS_TOKEN_TTL = '15m';
export const DEFAULT_REFRESH_TOKEN_DAYS = 7;
export const DEFAULT_REFRESH_COOKIE_NAME = 'creasehub_refresh_token';
