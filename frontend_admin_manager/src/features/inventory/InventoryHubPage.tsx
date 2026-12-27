import React, { useState, useMemo } from 'react';
import { useInventory } from '../../hooks/queries/useInventory';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/dateHelpers';
import { UNIT_CATEGORIES, ALL_UNITS } from '@/utils/unitHelpers';
import { extractErrorMessage, extractValidationErrors } from '@/utils/errorHelpers';
import { toast } from '@/stores/toastStore';
import { Ingredient, StockImport } from '../../types/inventory.types';
import {
  Boxes,
  Plus,
  Search,
  Truck,
  FileText,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Edit2,
  Trash2,
  X,
  Package,
  ArrowDownLeft,
  DollarSign,
  Layers,
  Eye,
  Printer,
  ShoppingBag,
  Clock
} from 'lucide-react';

const COMMON_SUPPLIERS = [
  'Đại lý Thực phẩm Sạch Hùng Phát',
  'Công ty CP Thực phẩm CP Foods',
  'Nhà phân phối Bia & Nước Giải Khát Sài Gòn',
  'Chợ Đầu Mối Nông Sản Thủ Đức',
  'Công ty Thủy Hải Sản Biển Đông'
];

interface ImportItemRow {
  ingredientId: string;
  customName: string;
  quantity: number | '';
  unit: string;
  cost: number | '';
}

export const InventoryHubPage: React.FC = () => {
  const {
    ingredients,
    stockImports,
    updateIngredient,
    deleteIngredient,
    createImport,
    cancelImport,
    isLoadingIngredients,
    isLoadingImports,
    refetchIngredients,
    refetchImports,
    isCreatingImport,
    isUpdatingIngredient
  } = useInventory();

  // Active Tab: 'stock' (Tồn kho) | 'imports' (Phiếu nhập kho)
  const [activeTab, setActiveTab] = useState<'stock' | 'imports'>('stock');

  // Search and Filter for Stock
  const [stockSearch, setStockSearch] = useState('');
  const [stockFilterStatus, setStockFilterStatus] = useState<'all' | 'low' | 'healthy' | 'out'>('all');

  // Search and Filter for Imports
  const [importSearch, setImportSearch] = useState('');
  const [importStatusFilter, setImportStatusFilter] = useState<'all' | 'completed' | 'cancelled'>('all');

  // Modals
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isEditIngredientModalOpen, setIsEditIngredientModalOpen] = useState(false);
  const [viewingReceipt, setViewingReceipt] = useState<StockImport | null>(null);

  // Edit ingredient state
  const [editingIngredient, setEditingIngredient] = useState<Ingredient | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    sku: '',
    unit: 'kg',
    pricePerUnit: 50000,
    stock: 10,
    minStock: 5
  });

  // Form State: Stock Import Voucher
  const [importForm, setImportForm] = useState<{
    supplier: string;
    importDate: string;
    note: string;
    items: ImportItemRow[];
  }>({
    supplier: '',
    importDate: new Date().toISOString().slice(0, 16),
    note: '',
    items: [{ ingredientId: '', customName: '', quantity: 1, unit: 'kg', cost: 0 }]
  });

  // Calculate high-level KPI metrics
  const stats = useMemo(() => {
    const totalItems = ingredients.length;
    const totalValuation = ingredients.reduce((sum, i) => sum + (i.stock * (i.pricePerUnit || 0)), 0);
    const lowStockItems = ingredients.filter((i) => i.stock < i.minStock);
    const lowStockCount = lowStockItems.length;

    // Monthly import total
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const monthlyImportsTotal = stockImports.reduce((sum, imp) => {
      const d = new Date(imp.importDate);
      if (d.getMonth() === currentMonth && d.getFullYear() === currentYear && imp.status !== 'cancelled') {
        return sum + (imp.totalCost || 0);
      }
      return sum;
    }, 0);

    return { totalItems, totalValuation, lowStockCount, monthlyImportsTotal };
  }, [ingredients, stockImports]);

  // Filtered ingredients
  const filteredIngredients = useMemo(() => {
    return ingredients.filter((ing) => {
      const matchSearch =
        ing.name.toLowerCase().includes(stockSearch.toLowerCase()) ||
        ing.sku.toLowerCase().includes(stockSearch.toLowerCase());

      if (!matchSearch) return false;

      if (stockFilterStatus === 'low') return ing.stock < ing.minStock && ing.stock > 0;
      if (stockFilterStatus === 'out') return ing.stock <= 0;
      if (stockFilterStatus === 'healthy') return ing.stock >= ing.minStock;
      return true;
    });
  }, [ingredients, stockSearch, stockFilterStatus]);

  // Filtered imports
  const filteredImports = useMemo(() => {
    return stockImports.filter((imp) => {
      const matchSearch =
        imp.id.toLowerCase().includes(importSearch.toLowerCase()) ||
        imp.supplier.toLowerCase().includes(importSearch.toLowerCase()) ||
        (imp.items && imp.items.some((it) => it.name?.toLowerCase().includes(importSearch.toLowerCase())));

      if (!matchSearch) return false;
      if (importStatusFilter !== 'all' && imp.status !== importStatusFilter) return false;
      return true;
    });
  }, [stockImports, importSearch, importStatusFilter]);

  // Open Edit Ingredient Modal
  const handleOpenEditIngredient = (ing: Ingredient) => {
    setEditingIngredient(ing);
    setEditForm({
      name: ing.name,
      sku: ing.sku,
      unit: ing.unit,
      pricePerUnit: ing.pricePerUnit,
      stock: ing.stock,
      minStock: ing.minStock
    });
    setIsEditIngredientModalOpen(true);
  };

  // Submit Ingredient Edit
  const handleSaveIngredientEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingIngredient || !editForm.name.trim()) return;

    try {
      await updateIngredient({
        id: editingIngredient.id,
        name: editForm.name.trim(),
        sku: editForm.sku.trim(),
        unit: editForm.unit,
        pricePerUnit: Number(editForm.pricePerUnit),
        stock: Number(editForm.stock),
        minStock: Number(editForm.minStock)
      });
      toast.success('Cập nhật nguyên liệu thành công!', `Đã lưu thông tin "${editForm.name}" (${editForm.unit})`);
      setIsEditIngredientModalOpen(false);
    } catch (err: unknown) {
      const validationErrors = extractValidationErrors(err);
      if (validationErrors) {
        toast.error('Lỗi xác thực dữ liệu từ máy chủ', Object.values(validationErrors).join(', '));
      } else {
        toast.error('Lỗi khi sửa nguyên liệu', extractErrorMessage(err));
      }
    }
  };

  // Delete Ingredient
  const handleDeleteIngredient = async (ing: Ingredient) => {
    if (!window.confirm(`Bạn có chắc muốn xóa nguyên liệu "${ing.name}" (SKU: ${ing.sku}) khỏi danh mục kho?`)) {
      return;
    }

    try {
      await deleteIngredient(ing.id);
      toast.success('Xóa nguyên liệu thành công', `Đã xóa mặt hàng "${ing.name}"`);
    } catch (err: unknown) {
      toast.error('Lỗi xóa nguyên liệu', extractErrorMessage(err));
    }
  };

  // Open Create Import Modal (Optionally pre-fill with a specific ingredient)
  const handleOpenImportModal = (prefilledIng?: Ingredient) => {
    if (prefilledIng) {
      setImportForm({
        supplier: COMMON_SUPPLIERS[0],
        importDate: new Date().toISOString().slice(0, 16),
        note: `Nhập hàng bổ sung cho ${prefilledIng.name}`,
        items: [
          {
            ingredientId: prefilledIng.id,
            customName: prefilledIng.name,
            quantity: Math.max(5, prefilledIng.minStock * 2 - prefilledIng.stock),
            unit: prefilledIng.unit || 'kg',
            cost: prefilledIng.pricePerUnit || 0
          }
        ]
      });
    } else {
      setImportForm({
        supplier: '',
        importDate: new Date().toISOString().slice(0, 16),
        note: '',
        items: [{ ingredientId: '', customName: '', quantity: 1, unit: 'kg', cost: 0 }]
      });
    }
    setIsImportModalOpen(true);
  };

  // Change Import item row
  const handleImportItemChange = (idx: number, field: keyof ImportItemRow, value: string | number) => {
    setImportForm((prev) => {
      const nextItems = [...prev.items];
      if (field === 'ingredientId') {
        const selectedId = String(value);
        if (selectedId === '__NEW__') {
          nextItems[idx] = {
            ...nextItems[idx],
            ingredientId: '__NEW__',
            customName: '',
            unit: 'kg',
            cost: 0
          };
        } else {
          const found = ingredients.find((i) => i.id === selectedId);
          nextItems[idx] = {
            ...nextItems[idx],
            ingredientId: selectedId,
            customName: found?.name || '',
            unit: found?.unit || 'kg',
            cost: found?.pricePerUnit || 0
          };
        }
      } else {
        nextItems[idx] = { ...nextItems[idx], [field]: value };
      }
      return { ...prev, items: nextItems };
    });
  };

  // Add line item in import voucher
  const handleAddImportLine = () => {
    setImportForm((prev) => ({
      ...prev,
      items: [...prev.items, { ingredientId: '', customName: '', quantity: 1, unit: 'kg', cost: 0 }]
    }));
  };

  // Remove line item in import voucher
  const handleRemoveImportLine = (idx: number) => {
    setImportForm((prev) => {
      if (prev.items.length <= 1) {
        toast.warning('Phiếu nhập phải có ít nhất 1 mặt hàng');
        return prev;
      }
      return { ...prev, items: prev.items.filter((_, i) => i !== idx) };
    });
  };

  // Submit Stock Import
  const handleCreateImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importForm.supplier.trim()) {
      toast.warning('Vui lòng nhập hoặc chọn nhà cung cấp!');
      return;
    }

    const validItems = importForm.items.filter((it) => {
      const hasName = it.ingredientId === '__NEW__' ? Boolean(it.customName?.trim()) : Boolean(it.ingredientId);
      const hasQty = Number(it.quantity) > 0;
      return hasName && hasQty;
    });

    if (validItems.length === 0) {
      toast.warning('Vui lòng chọn hoặc nhập tên nguyên liệu và số lượng > 0 cho các dòng!');
      return;
    }

    try {
      const payloadItems = validItems.map((item) => {
        if (item.ingredientId === '__NEW__') {
          return {
            ingredientId: `NEW-${Date.now()}-${Math.floor(Math.random() * 100)}`,
            name: item.customName.trim(),
            quantity: Number(item.quantity),
            cost: Number(item.cost),
            unit: item.unit || 'kg'
          };
        }
        const ing = ingredients.find((i) => i.id === item.ingredientId);
        return {
          ingredientId: item.ingredientId,
          name: ing?.name || item.customName || 'Nguyên liệu',
          quantity: Number(item.quantity),
          cost: Number(item.cost),
          unit: item.unit || ing?.unit || 'kg'
        };
      });

      const res = await createImport({
        supplier: importForm.supplier.trim(),
        importDate: new Date(importForm.importDate).toISOString(),
        note: importForm.note.trim(),
        items: payloadItems
      });

      setIsImportModalOpen(false);
      toast.success(
        'Lập phiếu nhập kho thành công!',
        `Phiếu ${res.data?.id || ''} đã được lưu và tự động cập nhật số lượng tồn kho ${payloadItems.length} mặt hàng.`
      );
    } catch (err: unknown) {
      const validationErrors = extractValidationErrors(err);
      if (validationErrors) {
        toast.error('Lỗi xác thực dữ liệu từ máy chủ (DTO Validation)', Object.values(validationErrors).join(', '));
      } else {
        toast.error('Lỗi khi lập phiếu nhập kho', extractErrorMessage(err));
      }
    }
  };

  // Cancel Import Voucher
  const handleCancelImport = async (imp: StockImport) => {
    if (!window.confirm(`Bạn có chắc muốn hủy phiếu nhập "${imp.id}"? Số lượng nguyên liệu trong phiếu sẽ được tự động hoàn tác trừ tồn kho.`)) {
      return;
    }

    try {
      await cancelImport(imp.id);
      toast.success('Hủy phiếu nhập thành công', `Đã hoàn tác số lượng tồn kho của phiếu ${imp.id}`);
      if (viewingReceipt?.id === imp.id) {
        setViewingReceipt(null);
      }
    } catch (err: unknown) {
      toast.error('Hủy phiếu nhập thất bại', extractErrorMessage(err));
    }
  };

  const importGrandTotal = useMemo(() => {
    return importForm.items.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.cost) || 0), 0);
  }, [importForm.items]);

  const isLoading = isLoadingIngredients || isLoadingImports;

  if (isLoading && ingredients.length === 0) {
    return (
      <div className="page-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', color: 'var(--text-secondary)' }}>
          <RefreshCw size={36} className="spin" style={{ color: 'var(--accent-color)' }} />
          <span>Đang đồng bộ dữ liệu tồn kho và lịch sử nhập hàng từ máy chủ...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '3rem' }}>
      
      {/* 1. Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 14px rgba(2, 132, 199, 0.35)'
            }}>
              <Boxes size={22} style={{ color: '#fff' }} />
            </div>
            <div>
              <h1 style={{ fontSize: '1.8rem', fontWeight: 800, margin: 0, letterSpacing: '-0.5px' }}>
                Quản Lý Kho & Nhập Hàng Vật Tư
              </h1>
              <p style={{ color: 'var(--text-secondary)', margin: '4px 0 0', fontSize: '0.9rem' }}>
                Kiểm soát biến động tồn kho nguyên vật liệu, cảnh báo thiếu hàng và lập phiếu nhập kho theo từng đợt hàng từ nhà cung cấp.
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              refetchIngredients();
              refetchImports();
              toast.info('Đang làm mới dữ liệu từ server...');
            }}
            title="Đồng bộ lại dữ liệu từ máy chủ"
            style={{ padding: '0.65rem 0.9rem' }}
          >
            <RefreshCw size={16} />
          </button>

          <button
            type="button"
            className="btn-primary"
            onClick={() => handleOpenImportModal()}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.65rem 1.3rem',
              fontSize: '0.9rem',
              background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
              boxShadow: '0 4px 14px rgba(37, 99, 235, 0.4)'
            }}
          >
            <Plus size={18} />
            Lập Phiếu Nhập Kho
          </button>
        </div>
      </div>

      {/* 2. KPI Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
        <div className="glass-card" style={{ padding: '1.1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: '12px',
            background: 'rgba(2, 132, 199, 0.15)',
            border: '1px solid rgba(2, 132, 199, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#38bdf8'
          }}>
            <Package size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Tổng Mặt Hàng Vật Tư
            </div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary, #0f172a)', marginTop: '2px' }}>
              {stats.totalItems} <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>loại</span>
            </div>
          </div>
        </div>

        <div className="glass-card" style={{ padding: '1.1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: '12px',
            background: 'rgba(16, 185, 129, 0.15)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#10b981'
          }}>
            <DollarSign size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Tổng Giá Trị Tồn Kho
            </div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#10b981', marginTop: '2px' }}>
              {formatCurrency(stats.totalValuation)}
            </div>
          </div>
        </div>

        <div className="glass-card" style={{ padding: '1.1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: '12px',
            background: stats.lowStockCount > 0 ? 'rgba(239, 68, 68, 0.15)' : 'rgba(0, 0, 0, 0.04)',
            border: stats.lowStockCount > 0 ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: stats.lowStockCount > 0 ? '#ef4444' : 'var(--text-muted)'
          }}>
            <AlertTriangle size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Cần Nhập Gấp (Dưới Định Mức)
            </div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: stats.lowStockCount > 0 ? '#ef4444' : 'var(--text-primary, #0f172a)', marginTop: '2px' }}>
              {stats.lowStockCount} <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>mặt hàng</span>
            </div>
          </div>
        </div>

        <div className="glass-card" style={{ padding: '1.1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: '12px',
            background: 'rgba(168, 85, 247, 0.15)',
            border: '1px solid rgba(168, 85, 247, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#c084fc'
          }}>
            <Truck size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Tổng Nhập Tháng Này
            </div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#c084fc', marginTop: '2px' }}>
              {formatCurrency(stats.monthlyImportsTotal)}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Navigation Tabs */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        paddingBottom: '0.5rem'
      }}>
        <button
          type="button"
          onClick={() => setActiveTab('stock')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.65rem 1.25rem',
            borderRadius: '10px',
            fontSize: '0.9rem',
            fontWeight: activeTab === 'stock' ? 700 : 500,
            background: activeTab === 'stock' ? 'rgba(59, 130, 246, 0.15)' : 'transparent',
            color: activeTab === 'stock' ? '#60a5fa' : 'var(--text-secondary)',
            border: '1px solid',
            borderColor: activeTab === 'stock' ? 'rgba(59, 130, 246, 0.3)' : 'transparent',
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
        >
          <Layers size={16} />
          Tồn Kho & Nguyên Liệu ({ingredients.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('imports')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.65rem 1.25rem',
            borderRadius: '10px',
            fontSize: '0.9rem',
            fontWeight: activeTab === 'imports' ? 700 : 500,
            background: activeTab === 'imports' ? 'rgba(59, 130, 246, 0.15)' : 'transparent',
            color: activeTab === 'imports' ? '#60a5fa' : 'var(--text-secondary)',
            border: '1px solid',
            borderColor: activeTab === 'imports' ? 'rgba(59, 130, 246, 0.3)' : 'transparent',
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
        >
          <FileText size={16} />
          Lịch Sử Phiếu Nhập Kho ({stockImports.length})
        </button>
      </div>

      {/* ============================================================== */}
      {/* TAB 1: DANH MỤC & TỒN KHO NGUYÊN LIỆU                           */}
      {/* ============================================================== */}
      {activeTab === 'stock' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Filter and Search Bar */}
          <div className="glass-card" style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            padding: '1rem 1.25rem'
          }}>
            <div style={{ position: 'relative', minWidth: '320px', flex: 1 }}>
              <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                placeholder="Tìm nguyên liệu theo tên hoặc mã SKU..."
                value={stockSearch}
                onChange={(e) => setStockSearch(e.target.value)}
                className="form-input"
                style={{ paddingLeft: '2.4rem', fontSize: '0.85rem' }}
              />
              {stockSearch && (
                <button
                  type="button"
                  onClick={() => setStockSearch('')}
                  style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Filter Pills */}
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              {[
                { key: 'all', label: 'Tất cả' },
                { key: 'low', label: '⚠ Cần nhập gấp' },
                { key: 'healthy', label: '✔ Tồn an toàn' },
                { key: 'out', label: '✖ Hết hàng' }
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setStockFilterStatus(f.key as 'all' | 'low' | 'healthy' | 'out')}
                  style={{
                    padding: '0.4rem 0.85rem',
                    borderRadius: '20px',
                    fontSize: '0.78rem',
                    fontWeight: stockFilterStatus === f.key ? 600 : 500,
                    background: stockFilterStatus === f.key ? 'var(--accent-color)' : '#f1f5f9',
                    color: stockFilterStatus === f.key ? '#fff' : 'var(--text-secondary)',
                    border: '1px solid',
                    borderColor: stockFilterStatus === f.key ? 'var(--accent-color)' : 'rgba(255,255,255,0.08)',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Stock Table */}
          <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Nguyên Liệu / SKU</th>
                  <th>Đơn Vị Tính</th>
                  <th>Tồn Kho Hiện Tại</th>
                  <th>Mức Tối Thiểu</th>
                  <th>Đơn Giá Chuẩn</th>
                  <th>Tổng Giá Trị</th>
                  <th>Trạng Thái</th>
                  <th style={{ textAlign: 'right' }}>Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredIngredients.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '3.5rem', color: 'var(--text-muted)' }}>
                      Không tìm thấy nguyên liệu nào phù hợp với điều kiện tìm kiếm.
                    </td>
                  </tr>
                ) : (
                  filteredIngredients.map((ing) => {
                    const isLow = ing.stock < ing.minStock;
                    const isOut = ing.stock <= 0;
                    const totalVal = ing.stock * (ing.pricePerUnit || 0);
                    const percentOfMin = ing.minStock > 0 ? Math.min(100, Math.round((ing.stock / ing.minStock) * 100)) : 100;

                    return (
                      <tr key={ing.id} style={{ background: isLow ? 'rgba(245, 158, 11, 0.04)' : 'transparent', transition: 'background-color 0.15s ease' }}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                            <div style={{
                              width: '34px',
                              height: '34px',
                              borderRadius: '8px',
                              background: 'rgba(37, 99, 235, 0.08)',
                              border: '1px solid rgba(37, 99, 235, 0.15)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#2563eb',
                              flexShrink: 0
                            }}>
                              <Package size={17} />
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                              <span style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.94rem', letterSpacing: '-0.2px' }}>
                                {ing.name}
                              </span>
                              <span style={{ fontSize: '0.74rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                <span>Mã SKU:</span>
                                <code style={{
                                  color: '#0284c7',
                                  background: 'rgba(2, 132, 199, 0.08)',
                                  border: '1px solid rgba(2, 132, 199, 0.15)',
                                  padding: '1px 5px',
                                  borderRadius: '4px',
                                  fontWeight: 600,
                                  fontFamily: 'monospace'
                                }}>
                                  {ing.sku}
                                </code>
                              </span>
                            </div>
                          </div>
                        </td>

                        <td>
                          <span style={{
                            fontSize: '0.8rem',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            background: 'rgba(2, 132, 199, 0.08)',
                            border: '1px solid rgba(2, 132, 199, 0.18)',
                            color: '#0369a1',
                            fontWeight: 600
                          }}>
                            {ing.unit}
                          </span>
                        </td>

                        {/* Stock Balance & Visual Progress Bar */}
                        <td style={{ minWidth: '150px' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                              <span style={{
                                fontWeight: 800,
                                fontSize: '1rem',
                                color: isOut ? '#dc2626' : isLow ? '#d97706' : '#059669'
                              }}>
                                {ing.stock} <span style={{ fontSize: '0.75rem', fontWeight: 500, color: '#64748b' }}>{ing.unit}</span>
                              </span>
                              <span style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 500 }}>
                                {percentOfMin}% định mức
                              </span>
                            </div>
                            <div style={{ width: '100%', height: '6px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                              <div style={{
                                width: `${percentOfMin}%`,
                                height: '100%',
                                background: isOut ? '#dc2626' : isLow ? '#f59e0b' : '#10b981',
                                borderRadius: '4px',
                                transition: 'width 0.3s ease'
                              }} />
                            </div>
                          </div>
                        </td>

                        <td>
                          <span style={{ fontSize: '0.86rem', color: '#475569', fontWeight: 500 }}>
                            {ing.minStock} {ing.unit}
                          </span>
                        </td>

                        <td>
                          <span style={{ fontSize: '0.88rem', color: '#1e293b', fontWeight: 600 }}>
                            {formatCurrency(ing.pricePerUnit)} <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 400 }}>/{ing.unit}</span>
                          </span>
                        </td>

                        <td>
                          <span style={{ fontWeight: 700, color: '#0284c7', fontSize: '0.92rem' }}>
                            {formatCurrency(totalVal)}
                          </span>
                        </td>

                        <td>
                          {isOut ? (
                            <span className="badge badge-danger" style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '0.72rem' }}>
                              <AlertTriangle size={11} /> Hết hàng
                            </span>
                          ) : isLow ? (
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                              padding: '2px 8px',
                              borderRadius: '6px',
                              background: 'rgba(245, 158, 11, 0.15)',
                              color: '#f59e0b',
                              fontSize: '0.72rem',
                              fontWeight: 600
                            }}>
                              <AlertTriangle size={11} /> Cần nhập thêm
                            </span>
                          ) : (
                            <span className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '0.72rem' }}>
                              <CheckCircle2 size={11} /> Tồn an toàn
                            </span>
                          )}
                        </td>

                        {/* Quick Actions */}
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                            <button
                              type="button"
                              className="btn-secondary"
                              onClick={() => handleOpenImportModal(ing)}
                              title="Tạo phiếu nhập hàng cho mặt hàng này"
                              style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '3px' }}
                            >
                              <ArrowDownLeft size={13} style={{ color: 'var(--accent-color)' }} />
                              Nhập thêm
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenEditIngredient(ing)}
                              title="Sửa thông tin nguyên liệu"
                              style={{
                                background: 'transparent',
                                border: '1px solid rgba(255,255,255,0.1)',
                                color: 'var(--text-secondary)',
                                padding: '5px',
                                borderRadius: '6px',
                                cursor: 'pointer'
                              }}
                            >
                              <Edit2 size={14} />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteIngredient(ing)}
                              title="Xóa nguyên liệu"
                              style={{
                                background: 'transparent',
                                border: '1px solid rgba(239,68,68,0.2)',
                                color: '#ef4444',
                                padding: '5px',
                                borderRadius: '6px',
                                cursor: 'pointer'
                              }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 2: LỊCH SỬ PHIẾU NHẬP KHO                                   */}
      {/* ============================================================== */}
      {activeTab === 'imports' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Search and Filters */}
          <div className="glass-card" style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            padding: '1rem 1.25rem'
          }}>
            <div style={{ position: 'relative', minWidth: '320px', flex: 1 }}>
              <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                placeholder="Tìm theo mã phiếu, nhà cung cấp hoặc tên mặt hàng..."
                value={importSearch}
                onChange={(e) => setImportSearch(e.target.value)}
                className="form-input"
                style={{ paddingLeft: '2.4rem', fontSize: '0.85rem' }}
              />
              {importSearch && (
                <button
                  type="button"
                  onClick={() => setImportSearch('')}
                  style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.4rem' }}>
              {[
                { key: 'all', label: 'Tất cả phiếu' },
                { key: 'completed', label: '✔ Đã nhập kho' },
                { key: 'cancelled', label: '✖ Đã hủy' }
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setImportStatusFilter(f.key as 'all' | 'completed' | 'cancelled')}
                  style={{
                    padding: '0.4rem 0.85rem',
                    borderRadius: '20px',
                    fontSize: '0.78rem',
                    fontWeight: importStatusFilter === f.key ? 600 : 500,
                    background: importStatusFilter === f.key ? 'var(--accent-color)' : '#f1f5f9',
                    color: importStatusFilter === f.key ? '#fff' : 'var(--text-secondary)',
                    border: '1px solid',
                    borderColor: importStatusFilter === f.key ? 'var(--accent-color)' : 'rgba(255,255,255,0.08)',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Imports Table */}
          <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Mã Phiếu</th>
                  <th>Nhà Cung Cấp</th>
                  <th>Ngày Nhập Kho</th>
                  <th>Danh Sách Hàng Nhập</th>
                  <th>Tổng Giá Trị</th>
                  <th>Người Lập</th>
                  <th>Trạng Thái</th>
                  <th style={{ textAlign: 'right' }}>Chi Tiết</th>
                </tr>
              </thead>
              <tbody>
                {filteredImports.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '3.5rem', color: 'var(--text-muted)' }}>
                      Không có lịch sử nhập kho nào được tìm thấy.
                    </td>
                  </tr>
                ) : (
                  filteredImports.map((imp) => {
                    const isCancelled = imp.status === 'cancelled';
                    return (
                      <tr key={imp.id} style={{ opacity: isCancelled ? 0.6 : 1 }}>
                        <td>
                          <span style={{ fontWeight: 700, color: '#38bdf8', fontFamily: 'monospace', fontSize: '0.9rem' }}>
                            {imp.id}
                          </span>
                        </td>

                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-primary, #0f172a)', fontWeight: 600 }}>
                            <Truck size={14} style={{ color: 'var(--accent-color)' }} />
                            <span>{imp.supplier}</span>
                          </div>
                        </td>

                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                            <Clock size={12} />
                            {formatDate(imp.importDate)}
                          </div>
                        </td>

                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '0.78rem' }}>
                            {(imp.items || []).slice(0, 2).map((it, idx) => (
                              <div key={idx} style={{ color: 'var(--text-primary, #0f172a)' }}>
                                • {it.name} <span style={{ color: 'var(--text-muted)' }}>({it.quantity} {it.unit || 'kg'} × {formatCurrency(it.cost)})</span>
                              </div>
                            ))}
                            {(imp.items || []).length > 2 && (
                              <span style={{ color: 'var(--accent-color)', fontSize: '0.72rem', fontStyle: 'italic' }}>
                                + {(imp.items || []).length - 2} mặt hàng khác...
                              </span>
                            )}
                          </div>
                        </td>

                        <td>
                          <span style={{ fontWeight: 800, color: '#10b981', fontSize: '0.95rem' }}>
                            {formatCurrency(imp.totalCost)}
                          </span>
                        </td>

                        <td>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                            {imp.creatorName || 'Quản lý kho'}
                          </span>
                        </td>

                        <td>
                          {isCancelled ? (
                            <span className="badge badge-danger" style={{ fontSize: '0.72rem' }}>
                              Đã Hủy
                            </span>
                          ) : (
                            <span className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '0.72rem' }}>
                              <CheckCircle2 size={11} /> Đã Nhập Kho
                            </span>
                          )}
                        </td>

                        <td style={{ textAlign: 'right' }}>
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => setViewingReceipt(imp)}
                            style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                          >
                            <Eye size={13} />
                            Xem Phiếu
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 1: LẬP PHIẾU NHẬP KHO MỚI (Bulk Inbound Receipt)           */}
      {/* ============================================================== */}
      {isImportModalOpen && (
        <div className="modal-overlay" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div className="glass-card" style={{
            width: '100%',
            maxWidth: '850px',
            background: 'var(--card-bg)',
            border: '1px solid var(--border-color)',
            borderRadius: '16px',
            padding: '1.75rem',
            boxShadow: 'var(--shadow-lg)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.85rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  background: 'rgba(59, 130, 246, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#3b82f6'
                }}>
                  <Truck size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary, #0f172a)' }}>
                    Lập Phiếu Nhập Kho Vật Tư
                  </h3>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Nhập lô hàng từ nhà cung cấp với đầy đủ quy cách đơn vị tính (kg, g, lít, lon, chai, gói, quả...)
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form noValidate onSubmit={handleCreateImportSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              
              {/* Supplier & Date */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: '0.85rem' }}>
                <div>
                  <label className="form-label">Nhà cung cấp thực phẩm <span style={{ color: '#ef4444' }}>*</span></label>
                  <input
                    type="text"
                    list="suppliers-list"
                    placeholder="Chọn hoặc nhập tên nhà cung cấp..."
                    className="form-input"
                    value={importForm.supplier}
                    onChange={(e) => setImportForm({ ...importForm, supplier: e.target.value })}
                  />
                  <datalist id="suppliers-list">
                    {COMMON_SUPPLIERS.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="form-label">Ngày giờ nhập hàng</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={importForm.importDate}
                    onChange={(e) => setImportForm({ ...importForm, importDate: e.target.value })}
                  />
                </div>
              </div>

              {/* Items Table */}
              <div style={{
                background: '#f8fafc',
                border: '1px solid var(--border-color)',
                borderRadius: '12px',
                padding: '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary, #0f172a)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <ShoppingBag size={15} style={{ color: 'var(--accent-color)' }} />
                    Danh Sách Nguyên Vật Liệu Trong Hóa Đơn ({importForm.items.length})
                  </span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Chọn nguyên liệu có sẵn hoặc chọn "+ [Mặt hàng mới]" để thêm trực tiếp
                  </span>
                </div>

                {/* Table Header */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(180px, 2fr) minmax(80px, 0.8fr) minmax(100px, 1fr) minmax(110px, 1.2fr) minmax(90px, 1fr) auto',
                  gap: '0.5rem',
                  fontSize: '0.75rem',
                  color: 'var(--text-muted)',
                  fontWeight: 600,
                  padding: '0 0.5rem'
                }}>
                  <span>Tên Mặt Hàng / Nguyên Liệu</span>
                  <span>Số Lượng</span>
                  <span>Đơn Vị Tính</span>
                  <span>Đơn Giá Nhập (VNĐ)</span>
                  <span style={{ textAlign: 'right' }}>Thành Tiền</span>
                  <span></span>
                </div>

                {/* Line items */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', maxHeight: '300px', overflowY: 'auto', paddingRight: '4px' }}>
                  {importForm.items.map((item, idx) => {
                    const isNewItem = item.ingredientId === '__NEW__';
                    const rowTotal = (Number(item.quantity) || 0) * (Number(item.cost) || 0);

                    return (
                      <div
                        key={idx}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: isNewItem
                            ? 'minmax(120px, 1.2fr) minmax(100px, 1fr) minmax(80px, 0.8fr) minmax(100px, 1fr) minmax(110px, 1.2fr) minmax(90px, 1fr) auto'
                            : 'minmax(180px, 2fr) minmax(80px, 0.8fr) minmax(100px, 1fr) minmax(110px, 1.2fr) minmax(90px, 1fr) auto',
                          gap: '0.5rem',
                          alignItems: 'center',
                          background: '#f8fafc',
                          border: '1px solid var(--border-color)',
                          borderRadius: '8px',
                          padding: '0.5rem 0.6rem'
                        }}
                      >
                        {/* Ingredient Select */}
                        <div>
                          <select
                            className="form-input"
                            value={item.ingredientId}
                            onChange={(e) => handleImportItemChange(idx, 'ingredientId', e.target.value)}
                            style={{ fontSize: '0.82rem', padding: '0.45rem' }}
                          >
                            <option value="">-- Chọn nguyên liệu --</option>
                            <option value="__NEW__" style={{ color: '#38bdf8', fontWeight: 'bold' }}>+ [Mặt hàng mới từ NCC]</option>
                            {ingredients.map((ing) => (
                              <option key={ing.id} value={ing.id}>
                                {ing.name} ({ing.unit})
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Custom Name input if __NEW__ */}
                        {isNewItem && (
                          <div>
                            <input
                              type="text"
                              placeholder="Nhập tên mặt hàng..."
                              className="form-input"
                              value={item.customName}
                              onChange={(e) => handleImportItemChange(idx, 'customName', e.target.value)}
                              style={{ fontSize: '0.82rem', padding: '0.45rem' }}
                            />
                          </div>
                        )}

                        {/* Quantity */}
                        <div>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            placeholder="SL"
                            className="form-input"
                            value={item.quantity}
                            onChange={(e) => handleImportItemChange(idx, 'quantity', e.target.value === '' ? '' : Number(e.target.value))}
                            style={{ fontSize: '0.82rem', padding: '0.45rem', textAlign: 'center' }}
                          />
                        </div>

                        {/* Unit Selector Dropdown */}
                        <div>
                          <select
                            className="form-input"
                            value={item.unit}
                            onChange={(e) => handleImportItemChange(idx, 'unit', e.target.value)}
                            style={{ fontSize: '0.8rem', padding: '0.45rem', color: '#38bdf8', fontWeight: 600 }}
                          >
                            {UNIT_CATEGORIES.map((cat) => (
                              <optgroup key={cat.category} label={cat.label}>
                                {cat.units.map((u) => (
                                  <option key={u.code} value={u.code}>
                                    {u.name}
                                  </option>
                                ))}
                              </optgroup>
                            ))}
                          </select>
                        </div>

                        {/* Unit Cost */}
                        <div>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            placeholder="Đơn giá"
                            className="form-input"
                            value={item.cost}
                            onChange={(e) => handleImportItemChange(idx, 'cost', e.target.value === '' ? '' : Number(e.target.value))}
                            style={{ fontSize: '0.82rem', padding: '0.45rem', textAlign: 'right' }}
                          />
                        </div>

                        {/* Row Total */}
                        <div style={{ textAlign: 'right', fontSize: '0.85rem', fontWeight: 700, color: '#38bdf8' }}>
                          {formatCurrency(rowTotal)}
                        </div>

                        {/* Remove line */}
                        <button
                          type="button"
                          onClick={() => handleRemoveImportLine(idx)}
                          style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleAddImportLine}
                  style={{ alignSelf: 'flex-start', fontSize: '0.8rem', padding: '0.4rem 0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}
                >
                  <Plus size={14} />
                  Thêm Dòng Hàng
                </button>
              </div>

              {/* Note */}
              <div>
                <label className="form-label">Ghi chú phiếu nhập (tùy chọn)</label>
                <textarea
                  rows={2}
                  placeholder="Ghi chú số hóa đơn đỏ, thông tin giao hàng..."
                  className="form-input"
                  value={importForm.note}
                  onChange={(e) => setImportForm({ ...importForm, note: e.target.value })}
                  style={{ resize: 'vertical', fontSize: '0.85rem' }}
                />
              </div>

              {/* Total Summary */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.85rem 1.25rem',
                background: 'rgba(59, 130, 246, 0.08)',
                border: '1px solid rgba(59, 130, 246, 0.2)',
                borderRadius: '10px'
              }}>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-primary, #0f172a)', fontWeight: 600 }}>
                  Tổng Giá Trị Phiếu Nhập Kho:
                </span>
                <span style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0284c7' }}>
                  {formatCurrency(importGrandTotal)}
                </span>
              </div>

              {/* Modal Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setIsImportModalOpen(false)}
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isCreatingImport}
                  className="btn-primary"
                  style={{
                    background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  {isCreatingImport ? <RefreshCw size={16} className="spin" /> : <CheckCircle2 size={16} />}
                  Xác Nhận Nhập Kho
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 2: CHỈNH SỬA NGUYÊN LIỆU (TỪ NÚT SỬA TRONG BẢNG)         */}
      {/* ============================================================== */}
      {isEditIngredientModalOpen && editingIngredient && (
        <div className="modal-overlay" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div className="glass-card" style={{
            width: '100%',
            maxWidth: '480px',
            background: 'var(--card-bg)',
            border: '1px solid var(--border-color)',
            borderRadius: '16px',
            padding: '1.75rem',
            boxShadow: 'var(--shadow-lg)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.85rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: 'rgba(2, 132, 199, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#38bdf8'
                }}>
                  <Package size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary, #0f172a)' }}>
                    Chỉnh Sửa Thông Tin Nguyên Liệu
                  </h3>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Cập nhật đơn vị tính chuẩn và định mức cảnh báo
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditIngredientModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form noValidate onSubmit={handleSaveIngredientEdit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="form-label">Tên nguyên vật liệu <span style={{ color: '#ef4444' }}>*</span></label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="form-label">Mã SKU</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.sku}
                    onChange={(e) => setEditForm({ ...editForm, sku: e.target.value })}
                  />
                </div>

                <div>
                  <label className="form-label">Đơn vị tính <span style={{ color: '#ef4444' }}>*</span></label>
                  <select
                    className="form-input"
                    value={editForm.unit}
                    onChange={(e) => setEditForm({ ...editForm, unit: e.target.value })}
                  >
                    {UNIT_CATEGORIES.map((cat) => (
                      <optgroup key={cat.category} label={cat.label}>
                        {cat.units.map((u) => (
                          <option key={u.code} value={u.code}>{u.name}</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="form-label">Đơn giá nhập chuẩn (VNĐ / ĐVT) <span style={{ color: '#ef4444' }}>*</span></label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  className="form-input"
                  value={editForm.pricePerUnit}
                  onChange={(e) => setEditForm({ ...editForm, pricePerUnit: Number(e.target.value) })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label className="form-label">Số lượng tồn kho</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    className="form-input"
                    value={editForm.stock}
                    onChange={(e) => setEditForm({ ...editForm, stock: Number(e.target.value) })}
                  />
                </div>

                <div>
                  <label className="form-label">Mức tồn tối thiểu (cảnh báo)</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    className="form-input"
                    value={editForm.minStock}
                    onChange={(e) => setEditForm({ ...editForm, minStock: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setIsEditIngredientModalOpen(false)}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingIngredient}
                  className="btn-primary"
                  style={{ background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)' }}
                >
                  Lưu Thay Đổi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 3: XEM CHI TIẾT PHIẾU NHẬP KHO (INVOICE DRAWER)          */}
      {/* ============================================================== */}
      {viewingReceipt && (
        <div className="modal-overlay" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div className="glass-card" style={{
            width: '100%',
            maxWidth: '650px',
            background: 'var(--card-bg)',
            border: '1px solid var(--border-color)',
            borderRadius: '16px',
            padding: '2rem',
            boxShadow: 'var(--shadow-lg)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem'
          }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--accent-color)', fontWeight: 700, textTransform: 'uppercase' }}>
                  HÓA ĐƠN NHẬP VẬT TƯ
                </span>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 800, margin: '4px 0 0', color: 'var(--text-primary, #0f172a)' }}>
                  Phiếu Nhập #{viewingReceipt.id}
                </h2>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Ngày nhập: {formatDate(viewingReceipt.importDate)}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="btn-secondary"
                  style={{ padding: '0.4rem 0.75rem', fontSize: '0.75rem' }}
                >
                  <Printer size={14} />
                  In Phiếu
                </button>
                <button
                  type="button"
                  onClick={() => setViewingReceipt(null)}
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Supplier & Creator Details */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '1rem',
              background: '#f8fafc',
              padding: '1rem',
              borderRadius: '10px',
              border: '1px solid var(--border-color)'
            }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Nhà Cung Cấp:</div>
                <div style={{ fontWeight: 700, color: 'var(--text-primary, #0f172a)', fontSize: '0.95rem', marginTop: '2px' }}>
                  {viewingReceipt.supplier}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Trạng Thái Phiếu:</div>
                <div style={{ marginTop: '2px' }}>
                  {viewingReceipt.status === 'cancelled' ? (
                    <span className="badge badge-danger">Đã Hủy</span>
                  ) : (
                    <span className="badge badge-success">✔ Đã Hoàn Thành Nhập Kho</span>
                  )}
                </div>
              </div>
            </div>

            {/* Items Table */}
            <div>
              <h4 style={{ fontSize: '0.9rem', color: 'var(--text-primary, #0f172a)', margin: '0 0 0.5rem' }}>Chi tiết hàng hóa nhập kho:</h4>
              <div style={{ border: '1px solid var(--border-color)', borderRadius: '10px', overflow: 'hidden' }}>
                <table className="custom-table" style={{ margin: 0 }}>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Tên Mặt Hàng</th>
                      <th>Số Lượng</th>
                      <th>Đơn Vị Tính</th>
                      <th>Đơn Giá Nhập</th>
                      <th style={{ textAlign: 'right' }}>Thành Tiền</th>
                    </tr>
                  </thead>
                  <tbody>
                    {viewingReceipt.items.map((it, idx) => (
                      <tr key={idx}>
                        <td>{idx + 1}</td>
                        <td style={{ fontWeight: 600, color: 'var(--text-primary, #0f172a)' }}>{it.name}</td>
                        <td>{it.quantity}</td>
                        <td>
                          <span style={{
                            padding: '2px 6px',
                            borderRadius: '4px',
                            background: 'rgba(2, 132, 199, 0.08)',
                            fontSize: '0.8rem',
                            color: '#0284c7'
                          }}>
                            {it.unit || 'kg'}
                          </span>
                        </td>
                        <td>{formatCurrency(it.cost)}</td>
                        <td style={{ textAlign: 'right', fontWeight: 700, color: '#0284c7' }}>
                          {formatCurrency(it.quantity * it.cost)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Grand Total */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '1rem',
              background: 'rgba(16, 185, 129, 0.08)',
              border: '1px solid rgba(16, 185, 129, 0.2)',
              borderRadius: '10px'
            }}>
              <span style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary, #0f172a)' }}>Tổng Tiền Thanh Toán:</span>
              <span style={{ fontSize: '1.4rem', fontWeight: 800, color: '#10b981' }}>
                {formatCurrency(viewingReceipt.totalCost)}
              </span>
            </div>

            {viewingReceipt.note && (
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                <strong>Ghi chú:</strong> {viewingReceipt.note}
              </div>
            )}

            {/* Actions */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem' }}>
              {viewingReceipt.status !== 'cancelled' ? (
                <button
                  type="button"
                  onClick={() => handleCancelImport(viewingReceipt)}
                  className="btn-danger"
                  style={{ fontSize: '0.8rem', padding: '0.5rem 0.9rem' }}
                >
                  Hủy Phiếu & Hoàn Tồn
                </button>
              ) : (
                <span />
              )}

              <button
                type="button"
                className="btn-secondary"
                onClick={() => setViewingReceipt(null)}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
