export type ManagedUserRole = 'ADMIN' | 'MANAGER' | 'CASHIER' | 'WAITER' | 'CHEF';

export interface ManagedUser {
  id: number;
  branchId: number | null;
  branchName: string;
  fullName: string;
  username: string;
  email: string;
  phoneNumber: string | null;
  role: ManagedUserRole | string;
  isActive: boolean;
  status: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserFilterParams {
  keyword?: string;
  role?: ManagedUserRole | '';
  branchId?: string;
  isActive?: '' | 'true' | 'false';
}

export interface CreateManagedUserPayload {
  branchId: number | null;
  fullName: string;
  username: string;
  password: string;
  phoneNumber?: string;
  role: ManagedUserRole;
  pinCode?: string;
  isActive: boolean;
}

export interface UpdateManagedUserPayload {
  branchId: number | null;
  fullName: string;
  phoneNumber?: string;
  role: ManagedUserRole;
  pinCode?: string;
  isActive: boolean;
}

export interface ManagedRoleMeta {
  value: ManagedUserRole;
  label: string;
  portalLabel: string;
  description: string;
  badgeClass: string;
}

export const MANAGED_ROLE_OPTIONS: ManagedRoleMeta[] = [
  {
    value: 'ADMIN',
    label: 'Quản trị hệ thống (Admin)',
    portalLabel: 'Back-Office (:5173) & Staff (:5174)',
    description: 'Toàn quyền chuỗi, chi nhánh, tài khoản và báo cáo tài chính.',
    badgeClass: 'badge-info'
  },
  {
    value: 'MANAGER',
    label: 'Quản lý chi nhánh (Manager)',
    portalLabel: 'Back-Office (:5173) & Staff (:5174)',
    description: 'Quản lý kho, định lượng BOM, kiểm kê bếp, phân ca & chấm công.',
    badgeClass: 'badge-success'
  },
  {
    value: 'CASHIER',
    label: 'Thu ngân (Cashier)',
    portalLabel: 'Staff Terminal (:5174)',
    description: 'Vận hành POS, thanh toán, tách/gộp bàn, đặt bàn và chấm công ca.',
    badgeClass: 'badge-neutral'
  },
  {
    value: 'WAITER',
    label: 'Phục vụ (Waiter)',
    portalLabel: 'Staff Terminal (:5174)',
    description: 'Gọi món tại bàn, theo dõi sơ đồ bàn realtime, lễ tân và chấm công.',
    badgeClass: 'badge-info'
  },
  {
    value: 'CHEF',
    label: 'Đầu bếp / KDS (Chef)',
    portalLabel: 'Staff Terminal (:5174)',
    description: 'Nhận order trên màn hình KDS, kiểm kê nguyên liệu bếp cuối ca.',
    badgeClass: 'badge-warning'
  }
];

export const getManagedRoleMeta = (role: string): ManagedRoleMeta => {
  const normalized = role.toUpperCase() === 'KITCHEN' ? 'CHEF' : role.toUpperCase();
  const matched = MANAGED_ROLE_OPTIONS.find((item) => item.value === normalized);
  if (matched) return matched;
  return {
    value: 'WAITER',
    label: role,
    portalLabel: 'Nội bộ',
    description: 'Vai trò hệ thống',
    badgeClass: 'badge-neutral'
  };
};
