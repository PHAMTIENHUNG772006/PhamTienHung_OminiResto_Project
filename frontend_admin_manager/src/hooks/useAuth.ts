import { useAuthStore } from '../stores/authStore';
import { logoutApi } from '../api/auth.api';

export const useAuth = () => {
  const { user, token, isAuthenticated, login, logout: storeLogout } = useAuthStore();
  
  const logout = async () => {
    await logoutApi();
    storeLogout();
  };

  return {
    user,
    token,
    isAuthenticated,
    login,
    logout,
    isAdmin: user?.role === 'admin',
    isManager: user?.role === 'manager' || user?.role === 'admin',
    isCashier: user?.role === 'cashier' || user?.role === 'admin',
    isKitchen: user?.role === 'kitchen' || user?.role === 'admin',
  };
};
