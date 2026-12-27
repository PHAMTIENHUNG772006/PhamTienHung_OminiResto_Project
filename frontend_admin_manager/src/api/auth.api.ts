import axios from 'axios';
import { ApiResponse, User } from '../types/api.types';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8081/api';

export const loginApi = async (
  identifier: string,
  password: string
): Promise<ApiResponse<{ user: User; token: string; refreshToken: string }>> => {
  try {
    const res = await axios.post(
      `${BASE_URL}/auth/login`,
      {
        username: identifier,
        email: identifier,
        password,
      },
      {
        headers: { 'Content-Type': 'application/json' },
        withCredentials: true,
        timeout: 10000,
      }
    );

    const data = res.data?.data || res.data;
    if (!data || (!data.token && !data.accessToken)) {
      throw new Error(res.data?.message || 'Đăng nhập không thành công');
    }

    const rawUser = data.user || data;
    const username = rawUser.username || identifier;
    const user: User = {
      id: String(rawUser.id || '1'),
      name: rawUser.fullName || rawUser.name || rawUser.username || identifier,
      email: rawUser.email || (identifier.includes('@') ? identifier : `${username}@restaurant.com`),
      username: username,
      role: (rawUser.role || 'admin').toLowerCase(),
      branchId: rawUser.branchId ? String(rawUser.branchId) : '1',
    };

    const token = data.token || data.accessToken;
    const refreshToken = data.refreshToken || token;

    return {
      success: true,
      data: {
        user,
        token,
        refreshToken,
      },
      message: res.data?.message || 'Đăng nhập thành công',
    };
  } catch (err: any) {
    const beMessage =
      err.response?.data?.message ||
      err.response?.data?.error ||
      err.response?.data?.detail ||
      (typeof err.response?.data === 'string' ? err.response?.data : null);

    if (beMessage) {
      throw new Error(beMessage);
    }
    if (err.response?.status === 401 || err.response?.status === 403) {
      throw new Error('Tên đăng nhập hoặc mật khẩu không chính xác');
    }
    if (err.response?.status === 500) {
      throw new Error('Lỗi máy chủ Backend (500): Hãy kiểm tra log console hoặc cấu hình database');
    }
    throw new Error(err.message || 'Lỗi kết nối máy chủ');
  }
};

export const refreshTokenApi = async (
  refreshToken: string
): Promise<ApiResponse<{ token: string; refreshToken: string }>> => {
  if (!refreshToken) {
    throw new Error('Invalid refresh token');
  }

  const res = await axios.post(
    `${BASE_URL}/auth/refresh`,
    { refreshToken },
    {
      headers: { 'Content-Type': 'application/json' },
      timeout: 5000,
    }
  );

  const data = res.data?.data || res.data;
  return {
    success: true,
    data: {
      token: data.token || data.accessToken,
      refreshToken: data.refreshToken || refreshToken,
    },
  };
};

export const logoutApi = async (): Promise<void> => {
  try {
    await axios.post(`${BASE_URL}/auth/logout`, {}, {
      headers: { 'Content-Type': 'application/json' },
      withCredentials: true,
      timeout: 5000,
    });
  } catch (err) {
    console.warn('[Auth] Logout API call failed, continuing local cleanup:', err);
  }
};

export const getCurrentUserApi = async (): Promise<ApiResponse<User>> => {
  const res = await axios.get(`${BASE_URL}/auth/me`, {
    headers: { 'Content-Type': 'application/json' },
    withCredentials: true,
    timeout: 5000,
  });
  const data = res.data?.data || res.data;
  const user: User = {
    id: String(data.id || '1'),
    name: data.fullName || data.name || data.username,
    email: data.email || `${data.username}@restaurant.com`,
    username: data.username,
    role: (data.role || 'admin').toLowerCase(),
    branchId: data.branchId ? String(data.branchId) : '1',
  };
  return {
    success: true,
    data: user,
  };
};
