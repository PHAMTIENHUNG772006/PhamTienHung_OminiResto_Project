import axiosClient from './axiosClient';
import { ApiResponse, MenuItem, Order, OrderItem, Table } from '../types/api.types';

// ==========================================
// 1. TABLES (BÀN ĂN POS) API
// ==========================================
export const fetchTablesApi = async (branchId?: string | number): Promise<ApiResponse<Table[]>> => {
  const res = await axiosClient.get<any, any>('/tables');
  const data = Array.isArray(res) ? res : res?.data || [];
  const mapped: Table[] = data.map((t: any) => ({
    id: String(t.id),
    name: t.name,
    capacity: Number(t.capacity || 4),
    status: (t.status || 'available').toLowerCase(),
    currentOrderId: t.currentOrderId ? String(t.currentOrderId) : undefined,
    branchId: String(t.branchId || branchId || '1')
  }));
  return { success: true, data: mapped };
};

// ==========================================
// 2. MENU ITEMS API
// ==========================================
export const fetchMenuItemsApi = async (categoryId?: number): Promise<ApiResponse<MenuItem[]>> => {
  const res = await axiosClient.get<any, any>('/menu/items', {
    params: categoryId ? { categoryId } : undefined
  });
  const data = Array.isArray(res) ? res : res?.data || [];
  const mapped: MenuItem[] = data.map((item: any) => ({
    id: String(item.id),
    name: item.name,
    price: Number(item.price || 0),
    category: item.categoryName || item.category || 'Món chính',
    image: item.image || item.imageUrl || '',
    isAvailable: item.isAvailable ?? true
  }));
  return { success: true, data: mapped };
};

// ==========================================
// 3. ORDERS (POS & KDS) API
// ==========================================
export const fetchOrdersApi = async (branchId?: string | number): Promise<ApiResponse<Order[]>> => {
  const res = await axiosClient.get<any, any>('/orders');
  const data = Array.isArray(res) ? res : res?.data || [];
  const mapped: Order[] = data.map((o: any) => ({
    id: String(o.id),
    tableId: String(o.tableId),
    tableName: o.tableName || `Bàn ${o.tableId}`,
    items: Array.isArray(o.items)
      ? o.items.map((it: any) => ({
          id: String(it.id),
          menuItemId: String(it.menuItemId),
          name: it.name || it.menuItemName,
          price: Number(it.price || 0),
          quantity: Number(it.quantity || 1),
          status: (it.status || 'pending').toLowerCase(),
          note: it.note
        }))
      : [],
    status: (o.status || 'pending').toLowerCase(),
    totalAmount: Number(o.totalAmount || 0),
    createdAt: o.createdAt || new Date().toISOString(),
    branchId: String(o.branchId || branchId || '1')
  }));
  return { success: true, data: mapped };
};

export const fetchOrderByIdApi = async (id: string | number): Promise<ApiResponse<Order>> => {
  const res = await axiosClient.get<any, any>(`/orders/${id}`);
  const o = res?.data || res;
  const mapped: Order = {
    id: String(o.id),
    tableId: String(o.tableId),
    tableName: o.tableName || `Bàn ${o.tableId}`,
    items: Array.isArray(o.items)
      ? o.items.map((it: any) => ({
          id: String(it.id),
          menuItemId: String(it.menuItemId),
          name: it.name || it.menuItemName,
          price: Number(it.price || 0),
          quantity: Number(it.quantity || 1),
          status: (it.status || 'pending').toLowerCase(),
          note: it.note
        }))
      : [],
    status: (o.status || 'pending').toLowerCase(),
    totalAmount: Number(o.totalAmount || 0),
    createdAt: o.createdAt || new Date().toISOString(),
    branchId: String(o.branchId || '1')
  };
  return { success: true, data: mapped };
};

export const createOrderApi = async (
  branchIdOrDto: any,
  tableId?: string | number,
  tableName?: string,
  items?: any[],
  discount?: number,
  tax?: number
): Promise<ApiResponse<Order>> => {
  let payload: any;
  if (typeof branchIdOrDto === 'object' && branchIdOrDto !== null) {
    payload = {
      tableId: Number(branchIdOrDto.tableId),
      branchId: Number(branchIdOrDto.branchId || 1),
      items: (branchIdOrDto.items || []).map((i: any) => ({
        menuItemId: Number(i.menuItemId),
        quantity: Number(i.quantity || 1),
        price: Number(i.price || 0),
        note: i.note
      }))
    };
  } else {
    payload = {
      tableId: Number(tableId),
      tableName,
      branchId: Number(branchIdOrDto || 1),
      discount: Number(discount || 0),
      tax: Number(tax || 0),
      items: (items || []).map((i: any) => ({
        menuItemId: Number(i.menuItemId || i.id),
        quantity: Number(i.quantity || 1),
        price: Number(i.price || 0),
        note: i.note
      }))
    };
  }

  const idempotencyKey = typeof crypto !== 'undefined' && crypto.randomUUID 
    ? crypto.randomUUID() 
    : `order-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

  const res = await axiosClient.post<any, any>('/orders', payload, {
    headers: { 'Idempotency-Key': idempotencyKey }
  });
  const data = res?.data || res;
  return { success: true, data };
};

export const updateOrderItemsApi = async (
  _branchId: string | number,
  orderId: string | number,
  items: any[]
): Promise<ApiResponse<Order>> => {
  const res = await axiosClient.post<any, any>(`/orders/${orderId}/items`, {
    items: items.map((i) => ({
      menuItemId: Number(i.menuItemId || i.id),
      quantity: Number(i.quantity || 1),
      price: Number(i.price || 0),
      note: i.note
    }))
  });
  return { success: true, data: res?.data || res };
};

export const updateOrderStatusApi = async (
  _branchId: string | number,
  orderId: string | number,
  status: string
): Promise<ApiResponse<Order>> => {
  const res = await axiosClient.put<any, any>(`/orders/${orderId}/status`, null, {
    params: { status: status.toUpperCase() }
  });
  return { success: true, data: res?.data || res };
};

export const checkoutOrderApi = async (
  _branchId: string | number,
  orderId: string | number
): Promise<ApiResponse<boolean>> => {
  const idempotencyKey = typeof crypto !== 'undefined' && crypto.randomUUID 
    ? crypto.randomUUID() 
    : `payment-${orderId}-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

  await axiosClient.post<any, any>('/payments/process', {
    orderId: Number(orderId),
    paymentMethod: 'CASH'
  }, {
    headers: { 'Idempotency-Key': idempotencyKey }
  });
  return { success: true, data: true };
};

export const splitOrderApi = async (
  _branchId: string | number,
  sourceOrderId: string | number,
  itemsToSplit: any[],
  targetTableId: string | number,
  _targetTableName?: string
): Promise<ApiResponse<Order>> => {
  const itemIds = Array.isArray(itemsToSplit)
    ? itemsToSplit.map((it) => (typeof it === 'object' ? it.id : it))
    : [];
  const res = await axiosClient.post<any, any>(`/orders/${sourceOrderId}/split`, null, {
    params: {
      itemIds: itemIds.map(Number),
      newTableId: Number(targetTableId)
    }
  });
  return { success: true, data: res?.data || res };
};

export const mergeTablesApi = async (
  _branchId: string | number,
  sourceTableId: string | number,
  targetTableId: string | number
): Promise<ApiResponse<void>> => {
  const res = await axiosClient.post<any, any>(`/orders/${sourceTableId}/merge`, null, {
    params: { destinationOrderId: Number(targetTableId) }
  });
  return { success: true, data: res?.data || res };
};

export const mergeOrdersApi = async (
  sourceOrderId: string | number,
  destinationOrderId: string | number
): Promise<ApiResponse<void>> => {
  const res = await axiosClient.post<any, any>(`/orders/${sourceOrderId}/merge`, null, {
    params: { destinationOrderId: Number(destinationOrderId) }
  });
  return { success: true, data: res?.data || res };
};

export const addItemToOrderApi = async (orderId: string | number, itemDto: any): Promise<ApiResponse<OrderItem>> => {
  const payload = {
    menuItemId: Number(itemDto.menuItemId),
    quantity: Number(itemDto.quantity || 1),
    price: Number(itemDto.price || 0),
    note: itemDto.note
  };
  const res = await axiosClient.post<any, any>(`/orders/${orderId}/items`, payload);
  const data = res?.data || res;
  return { success: true, data };
};

export const updateOrderItemStatusApi = async (
  itemId: string | number,
  status: string
): Promise<ApiResponse<OrderItem>> => {
  const res = await axiosClient.put<any, any>(`/orders/items/${itemId}/status`, null, {
    params: { status: status.toUpperCase() }
  });
  const data = res?.data || res;
  return { success: true, data };
};

export const payOrderApi = async (orderId: string | number, paymentMethod: string): Promise<ApiResponse<boolean>> => {
  const res = await axiosClient.post<any, any>('/payments/process', {
    orderId: Number(orderId),
    paymentMethod: paymentMethod.toUpperCase()
  });
  return { success: true, data: true };
};
