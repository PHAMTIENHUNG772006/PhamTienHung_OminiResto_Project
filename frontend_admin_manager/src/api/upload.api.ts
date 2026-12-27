import axiosClient from './axiosClient';
import { ApiResponse } from '../types/common.types';

export interface UploadImageResponse {
  url: string;
  publicId?: string;
}

/**
 * Upload image file to Cloudinary via Spring Boot Backend
 * Calls Backend Endpoint: POST /api/upload/image
 * Backend handles Cloudinary SDK: cloudinary.uploader().upload(...)
 */
export const uploadImageApi = async (
  file: File,
  folder: string = 'restaurant/branches'
): Promise<ApiResponse<UploadImageResponse>> => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('folder', folder);

  const response = await axiosClient.post<any, any>('/upload/image', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  const resData = response?.data || response;
  const url =
    resData?.url ||
    resData?.imageUrl ||
    resData?.secure_url ||
    (typeof resData === 'string' ? resData : '');

  if (!url) {
    throw new Error(response?.message || 'Backend không trả về URL hình ảnh từ Cloudinary');
  }

  return {
    success: true,
    data: {
      url,
      publicId: resData?.publicId,
    },
    message: response?.message || 'Tải ảnh lên Cloudinary thành công',
  };
};

/**
 * Upload image specifically for a branch
 * Calls Backend Endpoint: POST /api/branches/{id}/image hoặc POST /api/upload/image
 */
export const uploadBranchImageApi = async (
  file: File,
  branchId?: string | number
): Promise<ApiResponse<UploadImageResponse>> => {
  const formData = new FormData();
  formData.append('file', file);

  const endpoint = branchId ? `/branches/${branchId}/image` : '/upload/image';

  const response = await axiosClient.post<any, any>(endpoint, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  const resData = response?.data || response;
  const url =
    resData?.image ||
    resData?.url ||
    resData?.imageUrl ||
    resData?.secure_url ||
    (typeof resData === 'string' ? resData : '');

  if (!url) {
    throw new Error(response?.message || 'Không nhận được đường dẫn ảnh từ máy chủ');
  }

  return {
    success: true,
    data: { url },
    message: response?.message || 'Tải ảnh chi nhánh lên Cloudinary thành công',
  };
};
