import axiosClient from '@/api/axiosClient';
import type { ApiResponse } from '@/types/common.types';
import type {
  CreateManagedUserPayload,
  ManagedUser,
  UpdateManagedUserPayload,
  UserFilterParams
} from '@/types/user.types';

export const fetchUsersApi = async (
  filters?: UserFilterParams
): Promise<ApiResponse<ManagedUser[]>> => {
  const params: Record<string, string> = {};
  if (filters?.keyword?.trim()) params.keyword = filters.keyword.trim();
  if (filters?.role) params.role = filters.role;
  if (filters?.branchId) params.branchId = filters.branchId;
  if (filters?.isActive) params.isActive = filters.isActive;

  // axiosClient response interceptor unwraps AxiosResponse to ApiResponse<T>
  return axiosClient.get<unknown, ApiResponse<ManagedUser[]>>('/users', { params });
};

export const createUserApi = async (
  payload: CreateManagedUserPayload
): Promise<ApiResponse<ManagedUser>> => {
  return axiosClient.post<unknown, ApiResponse<ManagedUser>>('/users', payload);
};

export const updateUserApi = async (
  userId: number,
  payload: UpdateManagedUserPayload
): Promise<ApiResponse<ManagedUser>> => {
  return axiosClient.put<unknown, ApiResponse<ManagedUser>>(`/users/${userId}`, payload);
};

export const updateUserStatusApi = async (
  userId: number,
  isActive: boolean
): Promise<ApiResponse<ManagedUser>> => {
  return axiosClient.patch<unknown, ApiResponse<ManagedUser>>(`/users/${userId}/status`, {
    isActive
  });
};

export const resetUserPasswordApi = async (
  userId: number,
  newPassword: string
): Promise<ApiResponse<null>> => {
  return axiosClient.patch<unknown, ApiResponse<null>>(`/users/${userId}/reset-password`, {
    newPassword
  });
};
