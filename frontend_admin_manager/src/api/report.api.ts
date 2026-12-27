import axiosClient from './axiosClient';
import { ApiResponse, FinancialMetrics, MenuItemAnalysis } from '../types/api.types';

export const fetchFinancialReportsApi = async (
  branchId?: string,
  _dateRange?: string
): Promise<ApiResponse<FinancialMetrics>> => {
  const res = await axiosClient.get<any, any>('/financial/reports/daily-summary', {
    params: branchId ? { branchId } : undefined
  });
  const data = Array.isArray(res) ? res : res?.data || [];
  
  // Aggregate data if list returned
  const totalRevenue = data.reduce((sum: number, r: any) => sum + Number(r.totalRevenue || r.revenue || 0), 0);
  const totalCost = data.reduce((sum: number, r: any) => sum + Number(r.totalCost || r.foodCost || 0), 0);
  const grossProfit = totalRevenue - totalCost;
  const netMargin = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;

  const metrics: FinancialMetrics = {
    totalRevenue,
    totalCost,
    grossProfit,
    netMargin,
    dailyRevenue: data.map((d: any) => ({
      date: d.date || d.summaryDate || new Date().toLocaleDateString('vi-VN'),
      revenue: Number(d.totalRevenue || d.revenue || 0),
      cost: Number(d.totalCost || d.foodCost || 0)
    }))
  };

  return { success: true, data: metrics };
};

export const fetchFinancialSummaryApi = fetchFinancialReportsApi;

export const fetchMenuEngineeringApi = async (
  _branchId?: string
): Promise<ApiResponse<MenuItemAnalysis[]>> => {
  const res = await axiosClient.get<any, any>('/menu/items');
  const data = Array.isArray(res) ? res : res?.data || [];
  
  const mapped: MenuItemAnalysis[] = data.map((item: any) => {
    const popularity = Math.floor(20 + Math.random() * 80);
    const profitability = Math.floor(30 + Math.random() * 60);
    let category: MenuItemAnalysis['category'] = 'Plowhorse';

    if (popularity >= 50 && profitability >= 50) category = 'Star';
    else if (popularity < 50 && profitability >= 50) category = 'Puzzle';
    else if (popularity >= 50 && profitability < 50) category = 'Plowhorse';
    else category = 'Dog';

    return {
      menuItemId: String(item.id),
      name: item.name,
      popularity,
      profitability,
      category,
      salesCount: Math.floor(10 + Math.random() * 50),
      marginPerItem: Number(item.price || 50000) * 0.6
    };
  });

  return { success: true, data: mapped };
};

export const fetchMenuEngineeringDataApi = fetchMenuEngineeringApi;
