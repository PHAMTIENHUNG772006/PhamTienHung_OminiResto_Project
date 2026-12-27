import axiosClient from './axiosClient';
import { ApiResponse } from '../types/common.types';
import { Employee, ShiftSchedule, AttendanceRecord } from '../types/hrm.types';

export type { Employee, ShiftSchedule, AttendanceRecord };

// ==========================================
// 1. SHIFT SCHEDULE API
// ==========================================
export const fetchShiftScheduleApi = async (branchId: string | number): Promise<ApiResponse<ShiftSchedule[]>> => {
  const res = await axiosClient.get<any, any>('/hrm/shifts', {
    params: { branchId }
  });
  const data = Array.isArray(res) ? res : res?.data || [];
  const mapped: ShiftSchedule[] = data.map((item: any, idx: number) => ({
    employeeId: String(item.userId || item.employeeId || `EMP-${idx + 1}`),
    employeeName: item.userName || item.employeeName || `Nhân viên ${idx + 1}`,
    role: item.role || 'Staff',
    shifts: Array.isArray(item.shifts) ? item.shifts : ['Sáng', 'Sáng', 'Chiều', 'Off', 'Tối', 'Tối', 'Off']
  }));
  return { success: true, data: mapped };
};

export const updateShiftScheduleApi = async (
  branchId: string | number,
  employeeId: string,
  dayIndex: number,
  shiftType: string
): Promise<ApiResponse<ShiftSchedule[]>> => {
  await axiosClient.post('/hrm/shifts', {
    branchId: Number(branchId || 1),
    userId: employeeId,
    dayIndex,
    shiftType
  });
  return fetchShiftScheduleApi(branchId);
};

// ==========================================
// 2. ATTENDANCE & CHECK-IN API
// ==========================================
export const fetchAttendanceRecordsApi = async (branchId: string | number): Promise<ApiResponse<AttendanceRecord[]>> => {
  const res = await axiosClient.get<any, any>('/hrm/shifts', {
    params: { branchId }
  });
  const data = Array.isArray(res) ? res : res?.data || [];
  const mapped: AttendanceRecord[] = data.map((item: any, idx: number) => ({
    id: String(item.id || `ATT-${idx + 1}`),
    employeeId: String(item.userId || `EMP-${idx + 1}`),
    employeeName: item.userName || `Nhân viên ${idx + 1}`,
    role: item.role || 'Staff',
    date: item.date || new Date().toLocaleDateString('vi-VN'),
    checkIn: item.checkInTime ? String(item.checkInTime).slice(11, 16) : null,
    checkOut: item.checkOutTime ? String(item.checkOutTime).slice(11, 16) : null,
    status: item.status === 'LATE' ? 'Late' : item.checkInTime ? 'Ontime' : 'Pending'
  }));
  return { success: true, data: mapped };
};

export const fetchAttendanceApi = fetchAttendanceRecordsApi;

export const checkInEmployeeApi = async (
  branchId: string | number,
  employeeId: string,
  _timeStr?: string
): Promise<ApiResponse<AttendanceRecord[]>> => {
  await axiosClient.post<any, any>('/hrm/shifts/check-in', null, {
    params: {
      userId: employeeId,
      branchId: Number(branchId || 1),
      method: 'MANUAL'
    }
  });
  return fetchAttendanceRecordsApi(branchId);
};

export const checkOutEmployeeApi = async (
  branchId: string | number,
  employeeId: string,
  _timeStr?: string
): Promise<ApiResponse<AttendanceRecord[]>> => {
  await axiosClient.post<any, any>('/hrm/shifts/check-out', null, {
    params: {
      userId: employeeId,
      branchId: Number(branchId || 1)
    }
  });
  return fetchAttendanceRecordsApi(branchId);
};

export const checkInApi = async (
  employeeId: string,
  method: 'face' | 'qr' = 'face'
): Promise<ApiResponse<AttendanceRecord>> => {
  const res = await axiosClient.post<any, any>('/hrm/shifts/check-in', null, {
    params: {
      userId: employeeId,
      method: method === 'face' ? 'FACE_ID' : 'QR_CODE'
    }
  });
  const data = res?.data || res;
  return { success: true, data };
};

export const checkOutApi = async (employeeId: string): Promise<ApiResponse<AttendanceRecord>> => {
  const res = await axiosClient.post<any, any>('/hrm/shifts/check-out', null, {
    params: { userId: employeeId }
  });
  const data = res?.data || res;
  return { success: true, data };
};

