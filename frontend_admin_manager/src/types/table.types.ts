export type TableStatus = 'available' | 'occupied' | 'reserved' | 'cleaning' | 'empty';

export interface Area {
  id: string;
  name: string;
  branchId?: string;
  branchName?: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DinningTable {
  id: string;
  name: string;
  branchId: string;
  areaId: string;
  areaName?: string;
  capacity: number;
  status: TableStatus;
  currentOrderId?: string;
  zone?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type Table = DinningTable;
