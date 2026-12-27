export type ReservationStatus = 'confirmed' | 'seated' | 'cancelled' | 'pending' | 'completed';

export interface Reservation {
  id: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  bookingTime: string; // ISO string
  partySize: number;
  tableId?: string;
  tableName?: string;
  areaId?: string;
  areaName?: string;
  status: ReservationStatus;
  notes?: string;
  depositAmount?: number;
  branchId: string;
  createdAt?: string;
  updatedAt?: string;
}

export type Booking = Reservation;
