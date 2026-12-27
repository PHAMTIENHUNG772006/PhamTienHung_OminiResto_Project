export const BACKOFFICE_ROLES = ['admin', 'manager'] as const;

export const normalizeRole = (role?: string): string => {
  if (!role) return '';
  const lower = role.toLowerCase();
  if (lower === 'kitchen') return 'chef';
  return lower;
};

export const hasAllowedRole = (
  userRole?: string,
  allowedRoles?: string[]
): boolean => {
  if (!allowedRoles || allowedRoles.length === 0) return true;
  const normalizedUserRole = normalizeRole(userRole);
  return allowedRoles.map(normalizeRole).includes(normalizedUserRole);
};

export const isBackOfficeRole = (role?: string): boolean => {
  return hasAllowedRole(role, [...BACKOFFICE_ROLES]);
};

export const getDefaultRouteForRole = (role?: string): string => {
  const normalized = normalizeRole(role);
  if (normalized === 'admin') return '/dashboard';
  if (normalized === 'manager') return '/inventory/ingredients';
  return '/login';
};
