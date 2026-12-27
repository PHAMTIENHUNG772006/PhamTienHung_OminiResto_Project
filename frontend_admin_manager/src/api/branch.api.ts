import axiosClient from './axiosClient';
import { ApiResponse, Branch, BranchCreateRequest, BranchResponse } from '../types/api.types';

/**
 * Fetch all branches from Spring Boot backend: GET /api/branches
 */
export const fetchBranchesApi = async (): Promise<ApiResponse<Branch[]>> => {
  const response = await axiosClient.get<any, any>('/branches');
  const list: Branch[] = Array.isArray(response)
    ? response
    : response?.data || response?.content || [];

  return {
    success: true,
    data: list,
    message: response?.message || 'Tải danh sách chi nhánh thành công',
  };
};

/**
 * Search branches by keyword: GET /api/branches/search?keyword={keyword}
 */
export const searchBranchesApi = async (keyword: string): Promise<ApiResponse<BranchResponse[]>> => {
  const response = await axiosClient.get<any, any>('/branches/search', {
    params: { keyword },
  });
  const list: BranchResponse[] = Array.isArray(response)
    ? response
    : response?.data || response?.content || [];

  return {
    success: true,
    data: list,
    message: response?.message || 'Tìm kiếm chi nhánh thành công',
  };
};

/**
 * Fetch branch by ID from Spring Boot backend: GET /api/branches/{id}
 */
export const getBranchByIdApi = async (id: string | number): Promise<ApiResponse<Branch>> => {
  const response = await axiosClient.get<any, any>(`/branches/${id}`);
  const data: Branch = response?.data || response;
  return {
    success: true,
    data,
  };
};

/**
 * Create new branch: POST /api/branches
 */
export const createBranchApi = async (
  dto: BranchCreateRequest | Partial<Branch>
): Promise<ApiResponse<BranchResponse>> => {
  const payload: BranchCreateRequest = {
    code: dto.code || undefined,
    name: dto.name || '',
    address: dto.address || '',
    phone: dto.phone || '',
    email: dto.email || undefined,
    taxCode: dto.taxCode || undefined,
    openingTime: dto.openingTime || '08:00:00',
    closingTime: dto.closingTime || '22:30:00',
    image: dto.image || undefined,
    status: dto.status || 'ACTIVE',
    managerName: dto.managerName || undefined,
    totalTables: dto.totalTables || 20,
  };

  const response = await axiosClient.post<any, any>('/branches', payload);
  const created: BranchResponse = response?.data || response;

  return {
    success: true,
    data: created,
    message: response?.message || 'Tạo chi nhánh mới thành công',
  };
};

/**
 * Update existing branch: PUT /api/branches/{id}
 */
export const updateBranchApi = async (
  id: string | number,
  dto: Partial<Branch>
): Promise<ApiResponse<Branch>> => {
  const payload = {
    name: dto.name,
    address: dto.address,
    phone: dto.phone,
    email: dto.email || null,
    taxCode: dto.taxCode || null,
    openingTime: dto.openingTime,
    closingTime: dto.closingTime,
    image: dto.image,
    status: dto.status || 'ACTIVE',
  };

  const response = await axiosClient.put<any, any>(`/branches/${id}`, payload);
  const updated: Branch = response?.data || response;

  return {
    success: true,
    data: updated,
    message: 'Cập nhật chi nhánh thành công',
  };
};

/**
 * Delete branch: DELETE /api/branches/{id}
 */
export const deleteBranchApi = async (id: string | number): Promise<ApiResponse<boolean>> => {
  await axiosClient.delete(`/branches/${id}`);
  return {
    success: true,
    data: true,
    message: 'Xóa chi nhánh thành công',
  };
};
