export type UserRole =
  | 'admin' | 'manager' | 'cashier' | 'kitchen' | 'chef' | 'waiter'
  | 'ADMIN' | 'MANAGER' | 'CASHIER' | 'KITCHEN' | 'CHEF' | 'WAITER';

export interface User {
  id: string;
  name: string;
  email?: string;
  username?: string;
  role: UserRole;
  branchId: string;
  refreshToken?: string;
  phone?: string;
  avatar?: string;
}

export interface LoginCredentials {
  email?: string;
  username?: string;
  password?: string;
}

export interface AuthResponse {
  user: User;
  token: string;
  refreshToken?: string;
}
