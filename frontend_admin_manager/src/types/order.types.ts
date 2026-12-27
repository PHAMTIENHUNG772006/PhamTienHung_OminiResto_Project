import { TableStatus } from './table.types';
import { Reservation, ReservationStatus, Booking } from './reservation.types';

export type { TableStatus, Reservation, ReservationStatus, Booking };

export type OrderStatus = 'pending' | 'preparing' | 'completed' | 'cancelled';

export interface OrderItem {
  id: string; // product id
  name: string;
  price: number;
  quantity: number;
  note?: string;
}

export interface Order {
  id: string;
  tableId: string;
  tableName: string;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  branchId: string;
}

export interface Table {
  id: string;
  name: string;
  status: TableStatus;
  capacity: number;
  zone?: string;
  currentOrderId?: string;
}
