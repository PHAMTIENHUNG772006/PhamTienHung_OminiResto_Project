export interface Employee {
  id: string;
  name: string;
  role: string;
  email?: string;
  phone?: string;
  branchId?: string;
}

export interface ShiftSchedule {
  employeeId: string;
  employeeName: string;
  role: string;
  shifts: string[]; // 7 elements, index 0=Mon, 6=Sun. Shift values: 'Sáng', 'Chiều', 'Tối', 'Off'
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  role: string;
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  status: 'Ontime' | 'Late' | 'Absent' | 'Pending';
}
