export type BranchStatus =
  | 'ACTIVE'
  | 'INACTIVE'
  | 'MAINTENANCE'
  | 'CLOSED'
  | 'active'
  | 'inactive';

export interface Branch {
  id: string | number;
  name: string;
  address: string;
  phone: string;
  email?: string;
  taxCode?: string;
  openingTime?: string; // HH:mm or HH:mm:ss
  closingTime?: string; // HH:mm or HH:mm:ss
  image?: string;
  status: BranchStatus;
  createdAt?: string;
  updatedAt?: string;

  // Optional convenience fields for backward compatibility
  managerName?: string;
  openingHours?: string;
  totalTables?: number;
}

export interface CreateBranchRequest {
  code?: string;
  name: string;
  address: string;
  phone: string;
  email?: string;
  taxCode?: string;
  openingTime?: string;
  closingTime?: string;
  image?: string;
  status?: BranchStatus;
  managerName?: string;
  totalTables?: number;
}

export type BranchCreateRequest = CreateBranchRequest;
export type BranchResponse = Branch;

export interface UpdateBranchRequest extends Partial<CreateBranchRequest> {
  id?: string | number;
}


