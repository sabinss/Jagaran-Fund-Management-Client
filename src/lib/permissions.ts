export const PERMISSIONS = {
  AUTH_MANAGE_USERS: "auth:manage_users",
  AUTH_MANAGE_ROLES: "auth:manage_roles",
  AUTH_DEACTIVATE_USERS: "auth:deactivate_users",
  AUTH_DELETE_USERS: "auth:delete_users",

  MEMBERS_VIEW: "members:view",
  MEMBERS_CREATE: "members:create",
  MEMBERS_UPDATE: "members:update",
  MEMBERS_DEACTIVATE: "members:deactivate",
  MEMBERS_DELETE: "members:delete",

  MEETINGS_VIEW: "meetings:view",
  MEETINGS_CREATE: "meetings:create",
  MEETINGS_MANAGE: "meetings:manage",
  MEETINGS_DELETE: "meetings:delete",

  COLLECTIONS_VIEW: "collections:view",
  COLLECTIONS_RECORD: "collections:record",
  COLLECTIONS_APPROVE: "collections:approve",

  LOANS_VIEW: "loans:view",
  LOANS_REQUEST: "loans:request",
  LOANS_APPROVE: "loans:approve",
  LOANS_DISBURSE: "loans:disburse",

  REPORTS_VIEW: "reports:view",
  REPORTS_GENERATE: "reports:generate",

  SETTINGS_VIEW: "settings:view",
  SETTINGS_MANAGE: "settings:manage",
} as const;

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
