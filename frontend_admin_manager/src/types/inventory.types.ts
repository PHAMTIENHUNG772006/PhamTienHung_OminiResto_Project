export interface Ingredient {
  id: string;
  name: string;
  sku: string;
  unit: string;
  stock: number;
  minStock: number;
  pricePerUnit: number;
  updatedAt?: string;
  branchId?: string;
}

export interface StockImportItem {
  ingredientId: string;
  name: string;
  quantity: number;
  cost: number;
  unit?: string;
}

export interface StockImport {
  id: string;
  supplier: string;
  importDate: string;
  items: StockImportItem[];
  totalCost: number;
  status: 'pending' | 'completed' | 'cancelled';
  note?: string;
  creatorName?: string;
  branchId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateStockImportDto {
  supplier: string;
  importDate?: string;
  note?: string;
  branchId?: string;
  items: {
    ingredientId: string;
    name: string;
    quantity: number;
    cost: number;
    unit?: string;
  }[];
}

export interface BOMItem {
  ingredientId: string;
  name: string;
  quantity: number;
  unit: string;
  costPerUnit?: number;
  totalCost?: number;
}

export interface Recipe {
  id: string; // matches product / menu item ID
  menuItemId?: string;
  menuItemName: string;
  category?: string; // Lẩu, Hải sản, Món chính, Khai vị, Đồ uống, Tráng miệng...
  menuItemPrice: number;
  unit?: string; // Đĩa, Tô, Nồi, Ly, Lon, Phần...
  image?: string;
  description?: string;
  status?: 'ACTIVE' | 'INACTIVE';
  costPrice?: number;
  ingredients: BOMItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateRecipeDto {
  menuItemName: string;
  category: string;
  menuItemPrice: number;
  unit?: string;
  image?: string;
  description?: string;
  ingredients?: BOMItem[];
}

export interface CreateIngredientDto {
  name: string;
  sku?: string;
  unit: string;
  pricePerUnit: number;
  stock?: number;
  minStock?: number;
  branchId?: string;
}

export interface UpdateIngredientDto {
  id: string;
  name?: string;
  sku?: string;
  unit?: string;
  pricePerUnit?: number;
  stock?: number;
  minStock?: number;
  branchId?: string;
}

// ==========================================
// 5. DAILY KITCHEN ALLOCATION & RECONCILIATION
// ==========================================
export type AllocationStatus = 'OPEN' | 'RECONCILED';
export type AllocationSource = 'LOCAL_STOCK' | 'CENTRAL_KITCHEN' | 'DIRECT_VENDOR';

export interface DailyIngredientAllocation {
  id: string;
  branchId: string;
  branchName?: string;
  ingredientId: string;
  ingredientName: string;
  sku?: string;
  unit: string;
  costPerUnit: number;
  allocationDate: string; // YYYY-MM-DD
  allocatedQuantity: number; // Số lượng xuất cấp cho bếp đầu ngày
  usedQuantity: number; // Số lượng đã nấu (trừ dần khi KDS READY)
  actualRemaining: number | null; // Số lượng kiểm kê thực tế còn lại tại bếp
  returnedQuantity: number; // Số lượng trả về kho tổng
  lossQuantity: number; // Hao hụt / hỏng / mất mát = (allocated - used) - actualRemaining
  lossReason?: string; // Lý do hao hụt (cháy khét, rã đông dư, hỏng, đổ vỡ...)
  lossCost?: number; // lossQuantity * costPerUnit
  source: AllocationSource; // Kho chi nhánh hoặc Bếp Tổng chuyển đến
  centralBatchNo?: string; // Mã lô từ Bếp tổng (nếu nhận từ Central Kitchen)
  status: AllocationStatus; // OPEN: Đang vận hành, RECONCILED: Đã chốt kiểm kê cuối ngày
  note?: string;
  creatorName?: string;
  reconciledBy?: string;
  reconciledAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateDailyAllocationItemDto {
  ingredientId: string;
  ingredientName: string;
  unit: string;
  costPerUnit: number;
  allocatedQuantity: number;
  source?: AllocationSource;
  centralBatchNo?: string;
  note?: string;
}

export interface CreateDailyAllocationBatchDto {
  branchId: string;
  allocationDate: string;
  items: CreateDailyAllocationItemDto[];
  creatorName?: string;
}

export interface ReconcileItemDto {
  allocationId: string;
  actualRemaining: number;
  lossReason?: string;
  returnToStock?: boolean; // Tự động cộng lại vào kho tổng
}

export interface ReconcileDailyBatchDto {
  branchId: string;
  allocationDate: string;
  reconciledBy: string;
  items: ReconcileItemDto[];
  generalNote?: string;
}

// ==========================================
// 6. CENTRAL KITCHEN (BẾP TỔNG) SUPPLY BATCHES
// ==========================================
export interface CentralKitchenBatch {
  id: string;
  batchNo: string; // E.g. CK-SAUCE-20260908-01
  itemName: string; // E.g. "Cốt lẩu Thái Tomyum đặc chế", "Sốt tiêu đen bếp trưởng", "Thịt bò ướp Bulgogi"
  category: 'sauce' | 'marinated_meat' | 'broth' | 'semi_finished' | 'dessert_base';
  unit: string;
  availableQuantity: number;
  standardCostPerUnit: number;
  expiryDate: string;
  productionDate: string;
  status: 'READY' | 'DISPATCHED' | 'EXPIRED';
  note?: string;
}

export interface DispatchCentralKitchenDto {
  batchId: string;
  branchId: string;
  quantity: number;
  allocationDate: string;
  note?: string;
}

// ==========================================
// 7. STOCK TRANSACTIONS LOG
// ==========================================
export type StockTransactionType =
  | 'DAILY_ISSUE' // Xuất kho chi nhánh cấp cho bếp đầu ngày
  | 'DAILY_RETURN' // Hoàn trả nguyên liệu thừa cuối ngày về kho tổng
  | 'WASTE_DISCREPANCY' // Ghi nhận hao hụt thực tế (cháy, hỏng, đổ vỡ)
  | 'CENTRAL_KITCHEN_TRANSFER' // Nhận hàng tiếp tế từ Bếp Tổng
  | 'PURCHASE_IMPORT' // Nhập hàng từ NCC
  | 'STOCK_ADJUSTMENT'; // Kiểm kê định kỳ điều chỉnh kho

export interface StockTransaction {
  id: string;
  branchId: string;
  branchName?: string;
  ingredientId: string;
  ingredientName: string;
  type: StockTransactionType;
  quantity: number;
  unit: string;
  unitCost: number;
  totalValue: number;
  referenceId?: string; // ID của Allocation hoặc Import
  reason?: string;
  createdByName?: string;
  createdAt: string;
}


