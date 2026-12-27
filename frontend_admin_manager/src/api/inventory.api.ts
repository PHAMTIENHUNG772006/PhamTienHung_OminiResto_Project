import axiosClient from './axiosClient';
import { ApiResponse } from '../types/api.types';
import {
  Ingredient,
  StockImport,
  Recipe,
  BOMItem,
  CreateRecipeDto,
  CreateIngredientDto,
  DailyIngredientAllocation,
  CreateDailyAllocationBatchDto,
  ReconcileDailyBatchDto,
  CentralKitchenBatch,
  DispatchCentralKitchenDto,
  StockTransaction
} from '../types/inventory.types';

// ==========================================
// 1. INGREDIENTS API
// ==========================================
export const fetchIngredientsApi = async (branchId?: string | number): Promise<ApiResponse<Ingredient[]>> => {
  const res = await axiosClient.get<any, any>('/inventory/ingredients', {
    params: branchId ? { branchId } : undefined
  });
  const data = Array.isArray(res) ? res : res?.data || res?.items || [];
  const mapped: Ingredient[] = data.map((item: any) => ({
    id: String(item.id),
    name: item.name,
    sku: item.master?.sku || item.sku || `ING-${item.id}`,
    unit: item.unit || 'kg',
    stock: Number(item.currentStock ?? item.stock ?? 0),
    minStock: Number(item.minStockAlert ?? item.minStock ?? 5),
    pricePerUnit: Number(item.avgCostPrice ?? item.pricePerUnit ?? 0),
    updatedAt: item.updatedAt || new Date().toISOString(),
    branchId: String(item.branch?.id || item.branchId || branchId || '1')
  }));

  return { success: true, data: mapped };
};

export const createIngredientApi = async (dto: CreateIngredientDto): Promise<ApiResponse<Ingredient>> => {
  const payload = {
    branchId: Number(dto.branchId || 1),
    name: dto.name,
    unit: dto.unit,
    currentStock: Number(dto.stock || 0),
    minStockAlert: Number(dto.minStock || 5),
    avgCostPrice: Number(dto.pricePerUnit || 0)
  };

  const res = await axiosClient.post<any, any>('/inventory/ingredients', payload);
  const item = res?.data || res;
  const mapped: Ingredient = {
    id: String(item.id),
    name: item.name,
    sku: item.sku || `ING-${item.id}`,
    unit: item.unit,
    stock: Number(item.currentStock ?? item.stock ?? 0),
    minStock: Number(item.minStockAlert ?? item.minStock ?? 5),
    pricePerUnit: Number(item.avgCostPrice ?? item.pricePerUnit ?? 0),
    branchId: String(item.branchId || dto.branchId || '1')
  };

  return { success: true, data: mapped };
};

export const updateIngredientApi = async (
  dto: { id: string | number; name?: string; sku?: string; unit?: string; pricePerUnit?: number; stock?: number; minStock?: number; branchId?: string }
): Promise<ApiResponse<Ingredient>> => {
  const payload = {
    name: dto.name,
    unit: dto.unit,
    currentStock: dto.stock,
    minStockAlert: dto.minStock,
    avgCostPrice: dto.pricePerUnit
  };

  const res = await axiosClient.put<any, any>(`/inventory/ingredients/${dto.id}`, payload);
  const item = res?.data || res;
  return { success: true, data: item };
};

export const deleteIngredientApi = async (
  id: string | number,
  _branchId?: string | number
): Promise<ApiResponse<boolean>> => {
  await axiosClient.delete(`/inventory/ingredients/${id}`);
  return { success: true, data: true };
};

// ==========================================
// 2. RECIPES / MENU ITEMS & BOM API
// ==========================================
export const fetchRecipesApi = async (): Promise<ApiResponse<Recipe[]>> => {
  const res = await axiosClient.get<any, any>('/menu/items');
  const data = Array.isArray(res) ? res : res?.data || res?.items || [];
  const mapped: Recipe[] = data.map((item: any) => ({
    id: String(item.id),
    menuItemId: String(item.id),
    menuItemName: item.name,
    category: item.categoryName || item.category || 'Món chính',
    menuItemPrice: Number(item.price || item.menuItemPrice || 0),
    unit: item.unit || 'Đĩa',
    image: item.image || item.imageUrl || '',
    description: item.description || '',
    status: item.status || 'ACTIVE',
    costPrice: Number(item.costPrice || 0),
    ingredients: Array.isArray(item.ingredients)
      ? item.ingredients.map((ing: any) => ({
          ingredientId: String(ing.ingredientId || ing.id),
          name: ing.name || ing.ingredientName,
          quantity: Number(ing.quantity || 0),
          unit: ing.unit || 'kg',
          costPerUnit: Number(ing.costPerUnit || ing.pricePerUnit || 0),
          totalCost: Number(ing.totalCost || (ing.quantity * (ing.costPerUnit || 0)))
        }))
      : [],
    createdAt: item.createdAt || new Date().toISOString(),
    updatedAt: item.updatedAt || new Date().toISOString()
  }));

  return { success: true, data: mapped };
};

export const createRecipeApi = async (dto: CreateRecipeDto): Promise<ApiResponse<Recipe>> => {
  const categoryMap: Record<string, number> = {
    'khai vị': 1,
    'món chính': 2,
    'đồ uống': 3,
    'tráng miệng': 1
  };
  const normCat = (dto.category || '').toLowerCase().trim();
  const categoryId = dto.categoryId || categoryMap[normCat] || 2;

  const payload = {
    categoryId,
    category: dto.category || 'Món chính',
    name: dto.menuItemName,
    price: dto.menuItemPrice,
    unit: dto.unit || 'Đĩa',
    image: dto.image || '',
    imageUrl: dto.image || '',
    description: dto.description || '',
    isAvailable: true,
    status: 'ACTIVE'
  };

  const res = await axiosClient.post<any, any>('/menu/items', payload);
  const item = res?.data || res;
  const mapped: Recipe = {
    id: String(item.id),
    menuItemId: String(item.id),
    menuItemName: item.name || dto.menuItemName,
    category: dto.category,
    menuItemPrice: Number(item.price || dto.menuItemPrice),
    unit: item.unit || dto.unit || 'Đĩa',
    image: item.image || dto.image || '',
    description: item.description || dto.description || '',
    status: 'ACTIVE',
    ingredients: dto.ingredients || []
  };

  return { success: true, data: mapped };
};

export const updateRecipeBOMApi = async (
  recipeId: string | number,
  ingredients: BOMItem[]
): Promise<ApiResponse<Recipe>> => {
  const res = await axiosClient.put<any, any>(`/inventory/ingredients/recipes/${recipeId}`, {
    menuItemId: Number(recipeId),
    ingredients: ingredients.map((i) => ({
      ingredientId: Number(i.ingredientId),
      quantity: Number(i.quantity),
      unit: i.unit
    }))
  });
  return { success: true, data: res?.data || res };
};

export const deleteRecipeApi = async (recipeId: string | number): Promise<ApiResponse<boolean>> => {
  await axiosClient.delete(`/menu/items/${recipeId}`);
  return { success: true, data: true };
};

// ==========================================
// 3. STOCK IMPORTS & TRANSACTIONS API
// ==========================================
export const fetchStockImportsApi = async (branchId?: string | number): Promise<ApiResponse<StockImport[]>> => {
  const res = await axiosClient.get<any, any>('/inventory/stock/transactions', {
    params: branchId ? { branchId } : undefined
  });
  const data = Array.isArray(res) ? res : res?.data || res?.items || [];
  const mapped: StockImport[] = data
    .filter((tx: any) => tx.transactionType === 'IMPORT')
    .map((tx: any) => {
      let supplier = 'Nhà cung cấp';
      let note = tx.note || '';
      const match = note.match(/\[NCC:\s*([^\]]+)\]/);
      if (match) {
        supplier = match[1].trim();
        note = note.replace(/\[NCC:\s*[^\]]+\]/, '').trim();
      }

      const isCancelled = (tx.note || '').includes('[ĐÃ HỦY]');

      return {
        id: `IMP-${tx.id}`,
        supplier,
        importDate: tx.createdAt || new Date().toISOString(),
        items: [
          {
            ingredientId: String(tx.ingredientId),
            name: tx.ingredientName || 'Nguyên liệu',
            quantity: Number(tx.quantity || 0),
            cost: Number(tx.unitPrice || 0),
            unit: 'Đơn vị'
          }
        ],
        totalCost: Number(tx.quantity || 0) * Number(tx.unitPrice || 0),
        status: isCancelled ? 'cancelled' : 'completed',
        note,
        creatorName: tx.userName || 'Quản lý kho',
        branchId: String(branchId || '1'),
        createdAt: tx.createdAt,
        updatedAt: tx.createdAt
      };
    });

  return { success: true, data: mapped };
};

export const createStockImportApi = async (dto: any): Promise<ApiResponse<StockImport>> => {
  const res = await axiosClient.post<any, any>('/inventory/stock/import', dto);
  const data = res?.data || res;
  return {
    success: true,
    data: {
      id: `IMP-${data?.id || Date.now()}`,
      supplier: dto.supplier || 'Nhà cung cấp',
      importDate: dto.importDate || new Date().toISOString(),
      items: dto.items || [],
      totalCost: (dto.items || []).reduce(
        (sum: number, it: any) => sum + (Number(it.quantity) || 0) * (Number(it.cost) || 0),
        0
      ),
      status: 'completed',
      note: dto.note,
      branchId: String(dto.branchId || 1)
    }
  };
};

export const cancelStockImportApi = async (
  importId: string | number,
  _branchId?: string | number
): Promise<ApiResponse<boolean>> => {
  const rawId = String(importId).replace(/\D/g, '');
  await axiosClient.put(`/inventory/stock/transactions/${rawId}/cancel`);
  return { success: true, data: true };
};

// ==========================================
// 4. DAILY KITCHEN ALLOCATIONS & RECONCILIATION API
// ==========================================
export const fetchDailyAllocationsApi = async (
  branchId: string | number,
  date: string
): Promise<ApiResponse<DailyIngredientAllocation[]>> => {
  const res = await axiosClient.get<any, any>('/inventory/allocations', {
    params: { branchId: Number(branchId), date }
  });
  const data = Array.isArray(res) ? res : res?.data || res?.items || [];
  return { success: true, data };
};

export const createDailyAllocationApi = async (
  dto: CreateDailyAllocationBatchDto
): Promise<ApiResponse<DailyIngredientAllocation[]>> => {
  const res = await axiosClient.post<any, any>('/inventory/allocations/batch', {
    branchId: Number(dto.branchId),
    allocationDate: dto.allocationDate,
    items: dto.items.map((it) => ({
      ingredientId: Number(it.ingredientId),
      allocatedQuantity: Number(it.allocatedQuantity),
      source: it.source || 'LOCAL_STOCK',
      centralBatchNo: it.centralBatchNo,
      note: it.note
    })),
    creatorName: dto.creatorName
  });
  return { success: true, data: res?.data || res };
};

export const recordDailyConsumptionApi = async (
  branchId: string | number,
  date: string,
  ingredientId: string | number,
  quantityUsed: number
): Promise<ApiResponse<DailyIngredientAllocation | null>> => {
  const res = await axiosClient.post<any, any>('/inventory/allocations/consumption', null, {
    params: {
      branchId: Number(branchId),
      ingredientId: Number(ingredientId),
      quantity: quantityUsed,
      date
    }
  });
  return { success: true, data: res?.data || res };
};

export const reconcileDailyAllocationsApi = async (
  dto: ReconcileDailyBatchDto
): Promise<ApiResponse<DailyIngredientAllocation[]>> => {
  const res = await axiosClient.post<any, any>('/inventory/allocations/reconcile', {
    branchId: Number(dto.branchId),
    allocationDate: dto.allocationDate,
    reconciledBy: dto.reconciledBy,
    items: dto.items.map((it) => ({
      allocationId: Number(it.allocationId),
      actualRemaining: Number(it.actualRemaining),
      lossReason: it.lossReason,
      returnToStock: it.returnToStock
    })),
    generalNote: dto.generalNote
  });
  return { success: true, data: res?.data || res };
};

// ==========================================
// 5. CENTRAL KITCHEN & TRANSACTIONS API
// ==========================================
export const fetchCentralKitchenBatchesApi = async (): Promise<ApiResponse<CentralKitchenBatch[]>> => {
  const res = await axiosClient.get<any, any>('/inventory/stock/transactions');
  const data = Array.isArray(res) ? res : res?.data || [];
  return { success: true, data };
};

export const dispatchCentralKitchenSupplyApi = async (
  dto: DispatchCentralKitchenDto
): Promise<ApiResponse<DailyIngredientAllocation>> => {
  const res = await axiosClient.post<any, any>('/inventory/allocations/batch', {
    branchId: Number(dto.branchId),
    allocationDate: dto.allocationDate,
    items: [
      {
        ingredientId: Number(dto.batchId.replace(/\D/g, '') || 1),
        allocatedQuantity: Number(dto.quantity),
        source: 'CENTRAL_KITCHEN',
        note: dto.note
      }
    ]
  });
  return { success: true, data: res?.data || res };
};

export const fetchStockTransactionsApi = async (
  branchId?: string | number
): Promise<ApiResponse<StockTransaction[]>> => {
  const res = await axiosClient.get<any, any>('/inventory/stock/transactions', {
    params: branchId ? { branchId } : undefined
  });
  const data = Array.isArray(res) ? res : res?.data || [];
  return { success: true, data };
};
