import React, { useState, useMemo } from 'react';
import { useBranch } from '../../hooks/useBranch';
import { useInventory } from '../../hooks/queries/useInventory';
import { useDailyAllocations } from '../../hooks/queries/useDailyAllocations';
import { formatCurrency } from '../../utils/formatCurrency';
import { UNIT_CATEGORIES } from '@/utils/unitHelpers';
import { extractErrorMessage, extractValidationErrors } from '@/utils/errorHelpers';
import { toast } from '@/stores/toastStore';
import {
  DailyIngredientAllocation,
  CreateDailyAllocationItemDto,
  ReconcileItemDto
} from '../../types/inventory.types';
import {
  ChefHat,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Flame,
  Calendar,
  Building2,
  Boxes,
  Truck,
  RotateCcw,
  SlidersHorizontal,
  Info,
  Clock,
  Trash2,
  X,
  Layers,
  Search,
  CheckCheck,
  TrendingDown,
  ArrowRightLeft
} from 'lucide-react';

const LOSS_REASONS = [
  'Không có hao hụt (Chuẩn định mức)',
  'Cháy khét / Lỗi sơ chế khi nấu',
  'Rã đông thừa không tái sử dụng được',
  'Đổ vỡ / Rơi rớt trong quá trình phục vụ',
  'Hết hạn / Hỏng do nhiệt độ bảo quản',
  'Sai số hao hụt tự nhiên (bay hơi, cắt tỉa)',
  'Khác (ghi chú cụ thể)'
];

export const DailyAllocationPage: React.FC = () => {
  const { currentBranchId, setCurrentBranch, branches, activeBranch } = useBranch(true);
  const { ingredients } = useInventory();

  // Active Date Selection (default: Today)
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );

  // Active View Tab
  const [activeTab, setActiveTab] = useState<'monitor' | 'reconcile' | 'central' | 'log'>('monitor');

  // Search Filter
  const [searchQuery, setSearchQuery] = useState('');

  // Daily Allocations Hook
  const {
    allocations,
    isLoadingAllocations,
    centralBatches,
    isLoadingCentralBatches,
    transactions,
    createDailyAllocation,
    isCreatingAllocation,
    reconcileDailyAllocations,
    isReconciling,
    receiveCentralKitchen,
    isReceivingCentral
  } = useDailyAllocations(currentBranchId || '1', selectedDate);

  // -------------------------------------------------------------
  // MODAL STATES
  // -------------------------------------------------------------
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [issueItems, setIssueItems] = useState<CreateDailyAllocationItemDto[]>([
    { ingredientId: '', ingredientName: '', unit: 'kg', costPerUnit: 0, allocatedQuantity: 5 }
  ]);

  const [isReceiveCentralModalOpen, setIsReceiveCentralModalOpen] = useState(false);
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [receiveQuantity, setReceiveQuantity] = useState<number>(5);
  const [receiveNote, setReceiveNote] = useState('');

  // Reconciliation state: map allocationId -> { actualRemaining, lossReason }
  const [reconcileInputs, setReconcileInputs] = useState<Record<string, { actual: number; reason: string }>>({});


  // Is whole day reconciled?
  const isDayReconciled = useMemo(() => {
    return allocations.length > 0 && allocations.every((a) => a.status === 'RECONCILED');
  }, [allocations]);

  // Filtered allocations
  const filteredAllocations = useMemo(() => {
    return allocations.filter((a) => {
      const q = searchQuery.toLowerCase();
      return (
        a.ingredientName.toLowerCase().includes(q) ||
        (a.sku && a.sku.toLowerCase().includes(q)) ||
        (a.centralBatchNo && a.centralBatchNo.toLowerCase().includes(q))
      );
    });
  }, [allocations, searchQuery]);

  // Summary Metrics
  const summary = useMemo(() => {
    const totalAllocatedCost = allocations.reduce((sum, a) => sum + a.allocatedQuantity * a.costPerUnit, 0);
    const totalUsedCost = allocations.reduce((sum, a) => sum + a.usedQuantity * a.costPerUnit, 0);
    const totalLossCost = allocations.reduce((sum, a) => sum + (a.lossCost || 0), 0);
    const totalReturnedCost = allocations.reduce((sum, a) => sum + a.returnedQuantity * a.costPerUnit, 0);

    const totalAllocatedQty = allocations.reduce((sum, a) => sum + a.allocatedQuantity, 0);
    const totalUsedQty = allocations.reduce((sum, a) => sum + a.usedQuantity, 0);
    const avgUsagePercent = totalAllocatedQty > 0 ? ((totalUsedQty / totalAllocatedQty) * 100).toFixed(1) : '0';

    return {
      itemCount: allocations.length,
      totalAllocatedCost,
      totalUsedCost,
      totalLossCost,
      totalReturnedCost,
      avgUsagePercent
    };
  }, [allocations]);

  // -------------------------------------------------------------
  // HANDLERS: CREATE ALLOCATION (XUẤT CẤP ĐẦU NGÀY)
  // -------------------------------------------------------------
  const handleOpenIssueModal = () => {
    setIssueItems([{ ingredientId: '', ingredientName: '', unit: 'kg', costPerUnit: 0, allocatedQuantity: 5 }]);
    setIsIssueModalOpen(true);
  };

  const handleIssueItemChange = (
    idx: number,
    field: keyof CreateDailyAllocationItemDto,
    value: string | number
  ) => {
    setIssueItems((prev) => {
      const next = [...prev];
      if (field === 'ingredientId') {
        const ingredientId = String(value);
        const found = ingredients.find((i) => i.id === ingredientId);
        next[idx] = {
          ...next[idx],
          ingredientId,
          ingredientName: found?.name || '',
          unit: found?.unit || 'kg',
          costPerUnit: found?.pricePerUnit || 0
        };
      } else {
        next[idx] = { ...next[idx], [field]: value };
      }
      return next;
    });
  };

  const handleAddIssueRow = () => {
    setIssueItems((prev) => [
      ...prev,
      { ingredientId: '', ingredientName: '', unit: 'kg', costPerUnit: 0, allocatedQuantity: 2 }
    ]);
  };

  const handleRemoveIssueRow = (idx: number) => {
    setIssueItems((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleSubmitIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = issueItems.filter((it) => it.ingredientId && Number(it.allocatedQuantity) > 0);
    if (validItems.length === 0) {
      toast.warning('Vui lòng chọn nguyên liệu và số lượng xuất cấp > 0!');
      return;
    }

    try {
      await createDailyAllocation({
        branchId: currentBranchId || '1',
        allocationDate: selectedDate,
        items: validItems,
        creatorName: 'Quản Lý Kho'
      });
      toast.success(
        'Xuất cấp nguyên liệu cho bếp thành công!',
        `Đã tạo định mức cho ${validItems.length} mặt hàng ngày ${selectedDate}.`
      );
      setIsIssueModalOpen(false);
    } catch (err: unknown) {
      const validationErrors = extractValidationErrors(err);
      if (validationErrors) {
        toast.error('Lỗi kiểm tra dữ liệu từ Server (DTO Validation)', Object.values(validationErrors).join(', '));
      } else {
        toast.error('Lỗi xuất cấp nguyên liệu', extractErrorMessage(err));
      }
    }
  };

  // -------------------------------------------------------------
  // HANDLERS: RECEIVE FROM CENTRAL KITCHEN (TIẾP NHẬN BẾP TỔNG)
  // -------------------------------------------------------------
  const handleOpenReceiveCentral = (batchId?: string) => {
    if (batchId) {
      setSelectedBatchId(batchId);
      const b = centralBatches.find((batch) => batch.id === batchId);
      if (b) setReceiveQuantity(Math.min(10, b.availableQuantity));
    } else if (centralBatches.length > 0) {
      setSelectedBatchId(centralBatches[0].id);
      setReceiveQuantity(Math.min(10, centralBatches[0].availableQuantity));
    }
    setReceiveNote('');
    setIsReceiveCentralModalOpen(true);
  };

  const handleSubmitReceiveCentral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatchId || receiveQuantity <= 0) {
      toast.warning('Vui lòng chọn lô hàng và nhập số lượng hợp lệ!');
      return;
    }

    try {
      await receiveCentralKitchen({
        batchId: selectedBatchId,
        branchId: currentBranchId || '1',
        quantity: receiveQuantity,
        allocationDate: selectedDate,
        note: receiveNote
      });
      toast.success(
        'Tiếp nhận từ Bếp Tổng thành công!',
        `Đã nhận ${receiveQuantity} vào hạn mức ngày ${selectedDate} của bếp.`
      );
      setIsReceiveCentralModalOpen(false);
    } catch (err: unknown) {
      const validationErrors = extractValidationErrors(err);
      if (validationErrors) {
        toast.error('Lỗi kiểm tra dữ liệu từ Server (DTO Validation)', Object.values(validationErrors).join(', '));
      } else {
        toast.error('Lỗi tiếp nhận Bếp Tổng', extractErrorMessage(err));
      }
    }
  };

  // -------------------------------------------------------------
  // HANDLERS: RECONCILIATION & RETURN (KIỂM KÊ & HOÀN KHO CUỐI NGÀY)
  // -------------------------------------------------------------
  const handleReconcileInputChange = (allocId: string, field: 'actual' | 'reason', value: string | number) => {
    setReconcileInputs((prev) => ({
      ...prev,
      [allocId]: {
        actual: field === 'actual' ? Number(value) : (prev[allocId]?.actual ?? 0),
        reason: field === 'reason' ? String(value) : (prev[allocId]?.reason ?? LOSS_REASONS[0])
      }
    }));
  };

  const handleSubmitReconciliation = async () => {
    if (allocations.length === 0) {
      toast.warning('Không có nguyên liệu nào trong ngày để kiểm kê!');
      return;
    }

    if (!window.confirm(`Xác nhận chốt sổ kiểm kê và hoàn kho cho ngày ${selectedDate} tại chi nhánh "${activeBranch?.name || 'Hiện tại'}"?`)) {
      return;
    }

    const itemsToReconcile: ReconcileItemDto[] = allocations.map((alloc) => {
      const input = reconcileInputs[alloc.id];
      const expected = Math.max(0, alloc.allocatedQuantity - alloc.usedQuantity);
      const actualRemaining = input !== undefined && input.actual !== undefined ? input.actual : expected;
      const lossReason = input?.reason || (actualRemaining < expected ? LOSS_REASONS[1] : LOSS_REASONS[0]);

      return {
        allocationId: alloc.id,
        actualRemaining,
        lossReason,
        returnToStock: true
      };
    });

    try {
      await reconcileDailyAllocations({
        branchId: currentBranchId || '1',
        allocationDate: selectedDate,
        reconciledBy: 'Bếp Trưởng / Quản Lý Ca',
        items: itemsToReconcile,
        generalNote: `Chốt ca kiểm kê ngày ${selectedDate}`
      });
      toast.success(
        'Chốt kiểm kê & Hoàn kho tổng thành công!',
        `Toàn bộ nguyên liệu thừa đã được cộng trả vào Kho Tổng và ghi nhận hao hụt.`
      );
    } catch (err: unknown) {
      toast.error('Lỗi chốt kiểm kê', extractErrorMessage(err));
    }
  };

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '3rem' }}>
      
      {/* 1. Header & Controls Bar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        paddingBottom: '1.25rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 14px rgba(245, 158, 11, 0.4)'
          }}>
            <Flame size={24} style={{ color: '#fff' }} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0, letterSpacing: '-0.5px' }}>
                Cấp Phát Hạn Mức & Kiểm Kê Bếp
              </h1>
              {isDayReconciled ? (
                <span className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem' }}>
                  <CheckCheck size={12} /> Đã Chốt Hoàn Kho
                </span>
              ) : (
                <span className="badge badge-warning" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem' }}>
                  <Clock size={12} /> Đang Vận Hành Trong Ca
                </span>
              )}
            </div>
            <p style={{ color: 'var(--text-secondary)', margin: '4px 0 0', fontSize: '0.88rem' }}>
              Kiểm soát định mức xuất bếp đầu ngày $\rightarrow$ Khấu trừ tự động $\rightarrow$ Kiểm kê & Hoàn kho tổng cuối ngày.
            </p>
          </div>
        </div>

        {/* Global Controls: Branch & Date & Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          {/* Branch Picker */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: 'rgba(255,255,255,0.04)', padding: '0.35rem 0.75rem', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.08)' }}>
            <Building2 size={16} style={{ color: 'var(--accent-color)' }} />
            <select
              className="form-input"
              value={currentBranchId}
              onChange={(e) => setCurrentBranch(e.target.value)}
              style={{ border: 'none', background: 'transparent', padding: '0.2rem', fontSize: '0.85rem', color: '#fff', fontWeight: 600 }}
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id} style={{ background: '#1e293b' }}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          {/* Date Picker */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: 'rgba(255,255,255,0.04)', padding: '0.35rem 0.75rem', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.08)' }}>
            <Calendar size={16} style={{ color: '#38bdf8' }} />
            <input
              type="date"
              className="form-input"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              style={{ border: 'none', background: 'transparent', padding: '0.2rem', fontSize: '0.85rem', color: '#fff', fontWeight: 600 }}
            />
          </div>

          {/* Action: Receive from Central Kitchen */}
          <button
            type="button"
            className="btn-secondary"
            onClick={() => handleOpenReceiveCentral()}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.55rem 1rem',
              fontSize: '0.85rem',
              border: '1px solid rgba(147, 51, 234, 0.4)',
              color: '#c084fc',
              background: 'rgba(147, 51, 234, 0.1)'
            }}
          >
            <Truck size={15} />
            Nhận Bếp Tổng
          </button>

          {/* Action: Issue Daily Allocation */}
          <button
            type="button"
            className="btn-primary"
            onClick={handleOpenIssueModal}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.55rem 1.1rem',
              fontSize: '0.85rem',
              background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
              boxShadow: '0 4px 12px rgba(245, 158, 11, 0.35)'
            }}
          >
            <Plus size={16} />
            Cấp Hạn Mức Đầu Ngày
          </button>
        </div>
      </div>

      {/* 2. Top Summary KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
        
        {/* Card 1: Total Allocated Cost */}
        <div className="glass-card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '12px',
            background: 'rgba(245, 158, 11, 0.15)',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#f59e0b'
          }}>
            <Boxes size={24} />
          </div>
          <div>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
              Tổng Giá Trị Xuất Bếp
            </span>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '2px' }}>
              {formatCurrency(summary.totalAllocatedCost)}
            </div>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
              {summary.itemCount} loại nguyên liệu cấp ca
            </span>
          </div>
        </div>

        {/* Card 2: Used Cost */}
        <div className="glass-card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '12px',
            background: 'rgba(59, 130, 246, 0.15)',
            border: '1px solid rgba(59, 130, 246, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#3b82f6'
          }}>
            <ChefHat size={24} />
          </div>
          <div>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
              Tiêu Hao Nấu Nướng (POS/KDS)
            </span>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#38bdf8', marginTop: '2px' }}>
              {formatCurrency(summary.totalUsedCost)}
            </div>
            <span style={{ fontSize: '0.72rem', color: '#10b981', fontWeight: 600 }}>
              {summary.avgUsagePercent}% định mức ca
            </span>
          </div>
        </div>

        {/* Card 3: Returned Cost */}
        <div className="glass-card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '12px',
            background: 'rgba(16, 185, 129, 0.15)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#10b981'
          }}>
            <RotateCcw size={24} />
          </div>
          <div>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
              Hoàn Trả Kho Tổng
            </span>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#10b981', marginTop: '2px' }}>
              {formatCurrency(summary.totalReturnedCost)}
            </div>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              Thu hồi lượng thừa cuối ngày
            </span>
          </div>
        </div>

        {/* Card 4: Loss / Waste Cost */}
        <div className="glass-card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '12px',
            background: summary.totalLossCost > 0 ? 'rgba(239, 68, 68, 0.15)' : 'rgba(255, 255, 255, 0.05)',
            border: '1px solid',
            borderColor: summary.totalLossCost > 0 ? 'rgba(239, 68, 68, 0.3)' : 'rgba(255, 255, 255, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: summary.totalLossCost > 0 ? '#ef4444' : 'var(--text-muted)'
          }}>
            <TrendingDown size={24} />
          </div>
          <div>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
              Hao Hụt & Thất Thoát
            </span>
            <div style={{
              fontSize: '1.4rem',
              fontWeight: 800,
              color: summary.totalLossCost > 0 ? '#ef4444' : '#94a3b8',
              marginTop: '2px'
            }}>
              {formatCurrency(summary.totalLossCost)}
            </div>
            <span style={{ fontSize: '0.72rem', color: summary.totalLossCost > 0 ? '#f87171' : 'var(--text-muted)' }}>
              {summary.totalLossCost > 0 ? 'Đã ghi nhận vào Cost hao hụt' : 'Không có thất thoát'}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Navigation Tabs */}
      <div style={{
        display: 'flex',
        gap: '0.5rem',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        paddingBottom: '0.5rem',
        flexWrap: 'wrap'
      }}>
        {[
          { key: 'monitor', label: '1. Giám Sát Hạn Mức & Tiêu Hao', icon: <SlidersHorizontal size={15} />, badge: allocations.length },
          { key: 'reconcile', label: '2. Kiểm Kê & Chốt Hoàn Kho', icon: <CheckCheck size={15} /> },
          { key: 'central', label: '3. Tiếp Nhận Bếp Tổng (Commisary)', icon: <Truck size={15} />, badge: centralBatches.length },
          { key: 'log', label: '4. Nhật Ký Giao Dịch Kho', icon: <Clock size={15} /> }
        ].map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key as 'monitor' | 'reconcile' | 'central' | 'log')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.65rem 1.1rem',
                borderRadius: '10px',
                fontSize: '0.85rem',
                fontWeight: isActive ? 700 : 500,
                color: isActive ? '#fff' : 'var(--text-secondary)',
                background: isActive ? 'var(--accent-color, #2563eb)' : 'transparent',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              {tab.icon}
              {tab.label}
              {tab.badge !== undefined && (
                <span style={{
                  fontSize: '0.7rem',
                  padding: '1px 6px',
                  borderRadius: '10px',
                  background: isActive ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.08)',
                  color: '#fff',
                  fontWeight: 600
                }}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ============================================================== */}
      {/* TAB 1: GIÁM SÁT HẠN MỨC & TIÊU HAO VẬN HÀNH                  */}
      {/* ============================================================== */}
      {activeTab === 'monitor' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Search bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ position: 'relative', width: '320px' }}>
              <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                placeholder="Tìm theo tên nguyên liệu, SKU..."
                className="form-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ paddingLeft: '2.4rem', fontSize: '0.85rem' }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              <span>Chú thích tiến độ:</span>
              <span style={{ color: '#10b981', fontWeight: 600 }}>● &lt;80% An toàn</span>
              <span style={{ color: '#f59e0b', fontWeight: 600 }}>● 80-99% Sắp hết</span>
              <span style={{ color: '#ef4444', fontWeight: 600 }}>● 100% Cạn định mức</span>
            </div>
          </div>

          {/* Allocation Table */}
          <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Nguyên Liệu / Mã Lô</th>
                  <th>Nguồn Cung Cấp</th>
                  <th>Đơn Vị</th>
                  <th>Hạn Mức Cấp (Đầu ngày)</th>
                  <th>Đã Nấu (POS/KDS)</th>
                  <th>Còn Lại Lý Thuyết</th>
                  <th>Tiến Độ Tiêu Hao</th>
                  <th>Đơn Giá / Thành Tiền</th>
                  <th>Trạng Thái</th>
                </tr>
              </thead>
              <tbody>
                {filteredAllocations.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: 'center', padding: '3.5rem', color: 'var(--text-muted)' }}>
                      Chưa có định mức nguyên liệu nào được cấp cho bếp trong ngày {selectedDate}.
                      <div style={{ marginTop: '0.75rem' }}>
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={handleOpenIssueModal}
                          style={{ fontSize: '0.8rem', padding: '0.45rem 0.9rem', background: '#f59e0b' }}
                        >
                          <Plus size={14} /> Cấp phát ngay cho bếp
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredAllocations.map((alloc) => {
                    const expectedRemain = Math.max(0, alloc.allocatedQuantity - alloc.usedQuantity);
                    const usagePercent = alloc.allocatedQuantity > 0
                      ? Math.min(100, Math.round((alloc.usedQuantity / alloc.allocatedQuantity) * 100))
                      : 0;
                    const isExhausted = alloc.usedQuantity >= alloc.allocatedQuantity;
                    const isWarning = usagePercent >= 80 && !isExhausted;

                    return (
                      <tr key={alloc.id} style={{ background: isExhausted ? 'rgba(239, 68, 68, 0.04)' : 'transparent' }}>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                              {alloc.ingredientName}
                            </span>
                            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                              Mã: <code style={{ color: '#38bdf8' }}>{alloc.sku || alloc.id}</code>
                              {alloc.centralBatchNo && (
                                <span style={{ marginLeft: '6px', color: '#c084fc' }}>
                                  [Lô Bếp Tổng: {alloc.centralBatchNo}]
                                </span>
                              )}
                            </span>
                          </div>
                        </td>

                        <td>
                          {alloc.source === 'CENTRAL_KITCHEN' ? (
                            <span style={{
                              fontSize: '0.75rem',
                              padding: '2px 8px',
                              borderRadius: '6px',
                              background: 'rgba(147, 51, 234, 0.15)',
                              color: '#c084fc',
                              fontWeight: 600,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px'
                            }}>
                              <Truck size={12} /> Bếp Tổng
                            </span>
                          ) : (
                            <span style={{
                              fontSize: '0.75rem',
                              padding: '2px 8px',
                              borderRadius: '6px',
                              background: 'rgba(59, 130, 246, 0.15)',
                              color: '#60a5fa',
                              fontWeight: 600,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px'
                            }}>
                              <Boxes size={12} /> Kho Chi Nhánh
                            </span>
                          )}
                        </td>

                        <td>
                          <span style={{ fontSize: '0.8rem', padding: '2px 8px', borderRadius: '6px', background: '#eff6ff', color: '#1d4ed8', fontWeight: 600 }}>
                            {alloc.unit}
                          </span>
                        </td>

                        <td>
                          <span style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.95rem' }}>
                            {alloc.allocatedQuantity} {alloc.unit}
                          </span>
                        </td>

                        <td>
                          <span style={{ fontWeight: 700, color: isExhausted ? '#ef4444' : isWarning ? '#f59e0b' : '#38bdf8', fontSize: '0.95rem' }}>
                            {alloc.usedQuantity} {alloc.unit}
                          </span>
                        </td>

                        <td>
                          <span style={{ fontWeight: 700, color: expectedRemain === 0 ? '#ef4444' : '#10b981', fontSize: '0.95rem' }}>
                            {expectedRemain.toFixed(2)} {alloc.unit}
                          </span>
                        </td>

                        {/* Progress Bar */}
                        <td style={{ minWidth: '140px' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem' }}>
                              <span style={{ color: isExhausted ? '#ef4444' : isWarning ? '#f59e0b' : '#10b981', fontWeight: 700 }}>
                                {usagePercent}%
                              </span>
                              <span style={{ color: 'var(--text-muted)' }}>
                                {isExhausted ? 'Cháy hàng' : isWarning ? 'Cần bổ sung' : 'Ổn định'}
                              </span>
                            </div>
                            <div style={{ width: '100%', height: '6px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                              <div style={{
                                width: `${usagePercent}%`,
                                height: '100%',
                                background: isExhausted ? '#ef4444' : isWarning ? '#f59e0b' : '#10b981',
                                borderRadius: '3px',
                                transition: 'width 0.3s ease'
                              }} />
                            </div>
                          </div>
                        </td>

                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontWeight: 700, color: '#e2e8f0', fontSize: '0.85rem' }}>
                              {formatCurrency(alloc.allocatedQuantity * alloc.costPerUnit)}
                            </span>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                              {formatCurrency(alloc.costPerUnit)}/{alloc.unit}
                            </span>
                          </div>
                        </td>

                        <td>
                          {alloc.status === 'RECONCILED' ? (
                            <span className="badge badge-success" style={{ fontSize: '0.72rem' }}>
                              Đã Hoàn Kho
                            </span>
                          ) : isExhausted ? (
                            <span className="badge badge-danger" style={{ fontSize: '0.72rem' }}>
                              Hết Hạn Mức
                            </span>
                          ) : (
                            <span className="badge badge-warning" style={{ fontSize: '0.72rem' }}>
                              Đang Phục Vụ
                            </span>
                          )}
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
      {/* TAB 2: KIỂM KÊ CUỐI NGÀY & HOÀN KHO TỔNG (RECONCILIATION)     */}
      {/* ============================================================== */}
      {activeTab === 'reconcile' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          
          <div style={{
            background: 'rgba(59, 130, 246, 0.08)',
            border: '1px solid rgba(59, 130, 246, 0.2)',
            borderRadius: '12px',
            padding: '1rem 1.25rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Info size={20} style={{ color: 'var(--accent-color)', flexShrink: 0 }} />
              <div style={{ fontSize: '0.85rem', color: '#e2e8f0' }}>
                <strong>Quy trình kiểm kê cuối ca:</strong> Nhập số lượng thực tế đầu bếp đếm được tại bàn sơ chế.
                Hệ thống sẽ tự động tính lượng <strong>Hao Hụt (Loss)</strong> và <strong>Cộng trả lại Kho Tổng (Return)</strong>.
              </div>
            </div>

            <button
              type="button"
              className="btn-primary"
              disabled={isReconciling || allocations.length === 0 || isDayReconciled}
              onClick={handleSubmitReconciliation}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.65rem 1.5rem',
                fontSize: '0.9rem',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)'
              }}
            >
              <CheckCheck size={18} />
              {isDayReconciled ? 'Đã Chốt Kiểm Kê Hôm Nay' : 'Xác Nhận Chốt Kiểm Kê & Hoàn Kho'}
            </button>
          </div>

          {/* Reconcile Input Table */}
          <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Nguyên Liệu</th>
                  <th>Hạn Mức Cấp</th>
                  <th>Đã Nấu (Lý Thuyết)</th>
                  <th>Còn Lại Theo Sổ Sách</th>
                  <th style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#38bdf8' }}>
                    Số Đếm Thực Tế Tại Bếp (*)
                  </th>
                  <th>Hao Hụt / Thất Thoát</th>
                  <th>Lý Do Hao Hụt</th>
                  <th style={{ textAlign: 'right' }}>Giá Trị Hoàn Kho</th>
                </tr>
              </thead>
              <tbody>
                {allocations.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '3.5rem', color: 'var(--text-muted)' }}>
                      Không có dữ liệu định mức để kiểm kê trong ngày {selectedDate}.
                    </td>
                  </tr>
                ) : (
                  allocations.map((alloc) => {
                    const expected = Math.max(0, alloc.allocatedQuantity - alloc.usedQuantity);
                    const currentInput = reconcileInputs[alloc.id];
                    const actualValue = currentInput !== undefined && currentInput.actual !== undefined
                      ? currentInput.actual
                      : alloc.actualRemaining !== null
                      ? alloc.actualRemaining
                      : expected;
                    const diff = expected - actualValue;
                    const isLoss = diff > 0.0001;
                    const isSurplus = diff < -0.0001;

                    return (
                      <tr key={alloc.id}>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                              {alloc.ingredientName}
                            </span>
                            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                              Giá vốn: {formatCurrency(alloc.costPerUnit)}/{alloc.unit}
                            </span>
                          </div>
                        </td>

                        <td>
                          <span style={{ color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 600 }}>
                            {alloc.allocatedQuantity} {alloc.unit}
                          </span>
                        </td>

                        <td>
                          <span style={{ color: '#2563eb', fontSize: '0.85rem', fontWeight: 600 }}>
                            {alloc.usedQuantity} {alloc.unit}
                          </span>
                        </td>

                        <td>
                          <span style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: '0.9rem' }}>
                            {expected.toFixed(2)} {alloc.unit}
                          </span>
                        </td>

                        {/* Actual input */}
                        <td style={{ background: 'rgba(59, 130, 246, 0.05)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <input
                              type="number"
                              step="0.01"
                              min={0}
                              disabled={isDayReconciled}
                              value={actualValue}
                              onChange={(e) => handleReconcileInputChange(alloc.id, 'actual', e.target.value)}
                              className="form-input"
                              style={{
                                width: '100px',
                                fontWeight: 800,
                                fontSize: '0.95rem',
                                textAlign: 'center',
                                color: '#38bdf8',
                                border: '1px solid #3b82f6'
                              }}
                            />
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{alloc.unit}</span>
                          </div>
                        </td>

                        {/* Loss / Waste result */}
                        <td>
                          {isLoss ? (
                            <span style={{
                              fontWeight: 800,
                              color: '#ef4444',
                              fontSize: '0.9rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}>
                              <AlertTriangle size={13} /> -{diff.toFixed(2)} {alloc.unit} ({formatCurrency(diff * alloc.costPerUnit)})
                            </span>
                          ) : isSurplus ? (
                            <span style={{ fontWeight: 800, color: '#10b981', fontSize: '0.85rem' }}>
                              +{Math.abs(diff).toFixed(2)} {alloc.unit} (Dư)
                            </span>
                          ) : (
                            <span style={{ color: '#10b981', fontSize: '0.85rem', fontWeight: 600 }}>
                              ✔ Khớp 100%
                            </span>
                          )}
                        </td>

                        {/* Loss Reason Dropdown */}
                        <td>
                          <select
                            disabled={isDayReconciled || !isLoss}
                            className="form-input"
                            value={currentInput?.reason || alloc.lossReason || LOSS_REASONS[0]}
                            onChange={(e) => handleReconcileInputChange(alloc.id, 'reason', e.target.value)}
                            style={{ fontSize: '0.78rem', padding: '0.35rem', maxWidth: '220px' }}
                          >
                            {LOSS_REASONS.map((r) => (
                              <option key={r} value={r}>{r}</option>
                            ))}
                          </select>
                        </td>

                        {/* Returned value */}
                        <td style={{ textAlign: 'right' }}>
                          <span style={{ fontWeight: 800, color: '#10b981', fontSize: '0.95rem' }}>
                            {formatCurrency(actualValue * alloc.costPerUnit)}
                          </span>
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
      {/* TAB 3: TIẾP NHẬN TỪ BẾP TỔNG (CENTRAL KITCHEN)                */}
      {/* ============================================================== */}
      {activeTab === 'central' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{
            background: 'linear-gradient(135deg, rgba(147, 51, 234, 0.1) 0%, rgba(79, 70, 229, 0.05) 100%)',
            border: '1px solid rgba(147, 51, 234, 0.25)',
            borderRadius: '12px',
            padding: '1.25rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem'
          }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Truck size={20} style={{ color: '#c084fc' }} />
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  Trung Tâm Chế Biến & Bếp Tổng (Commisary Center)
                </h3>
              </div>
              <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Cung ứng các loại nước dùng đặc chế, cốt lẩu Tomyum, sốt tiêu đen, thịt tẩm ướp tiêu chuẩn cho toàn hệ thống chi nhánh.
              </p>
            </div>

            <button
              type="button"
              className="btn-primary"
              onClick={() => handleOpenReceiveCentral()}
              style={{
                background: 'linear-gradient(135deg, #9333ea 0%, #7e22ce 100%)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                boxShadow: '0 4px 12px rgba(147, 51, 234, 0.4)'
              }}
            >
              <Plus size={16} /> Tiếp Nhận Lô Mới Vào Bếp
            </button>
          </div>

          {/* Batches Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
            {centralBatches.map((b) => (
              <div
                key={b.id}
                className="glass-card"
                style={{
                  padding: '1.25rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  border: '1px solid rgba(147, 51, 234, 0.2)'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <span style={{ fontSize: '0.72rem', color: '#c084fc', fontFamily: 'monospace', fontWeight: 700 }}>
                      {b.batchNo}
                    </span>
                    <span className="badge badge-success" style={{ fontSize: '0.68rem' }}>
                      {b.status}
                    </span>
                  </div>

                  <h4 style={{ fontSize: '1.05rem', fontWeight: 700, margin: '6px 0 2px', color: 'var(--text-primary)' }}>
                    {b.itemName}
                  </h4>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
                    {b.note || 'Sản xuất đạt chuẩn VSATTP Bếp Trung Tâm'}
                  </p>
                </div>

                <div style={{
                  background: '#f8fafc',
                  border: '1px solid var(--border-color)',
                  borderRadius: '8px',
                  padding: '0.75rem',
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '0.5rem',
                  fontSize: '0.78rem'
                }}>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Tồn Bếp Tổng:</span>
                    <div style={{ fontWeight: 800, color: '#38bdf8', fontSize: '0.95rem' }}>
                      {b.availableQuantity} {b.unit}
                    </div>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Đơn giá chuẩn:</span>
                    <div style={{ fontWeight: 800, color: '#10b981', fontSize: '0.95rem' }}>
                      {formatCurrency(b.standardCostPerUnit)}
                    </div>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Ngày SX:</span>
                    <div style={{ color: '#e2e8f0' }}>{b.productionDate}</div>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Hạn Dùng:</span>
                    <div style={{ color: '#f59e0b', fontWeight: 600 }}>{b.expiryDate}</div>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => handleOpenReceiveCentral(b.id)}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    fontSize: '0.82rem',
                    background: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px'
                  }}
                >
                  <Truck size={14} /> Tiếp Nhận Về Bếp Này
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 4: NHẬT KÝ GIAO DỊCH KHO (STOCK TRANSACTION LOG)          */}
      {/* ============================================================== */}
      {activeTab === 'log' && (
        <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
          <table className="custom-table">
            <thead>
              <tr>
                <th>Thời Gian</th>
                <th>Loại Giao Dịch</th>
                <th>Nguyên Liệu</th>
                <th>Số Lượng</th>
                <th>Đơn Giá</th>
                <th>Tổng Giá Trị</th>
                <th>Lý Do / Ghi Chú</th>
                <th>Người Thực Hiện</th>
              </tr>
            </thead>
            <tbody>
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '3.5rem', color: 'var(--text-muted)' }}>
                    Chưa có giao dịch kho nào được ghi nhận.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => {
                  let badgeColor = 'badge-primary';
                  let typeLabel = tx.type;
                  if (tx.type === 'DAILY_ISSUE') {
                    badgeColor = 'badge-warning';
                    typeLabel = 'Xuất Cấp Bếp (Issue)';
                  } else if (tx.type === 'DAILY_RETURN') {
                    badgeColor = 'badge-success';
                    typeLabel = 'Hoàn Kho (Return)';
                  } else if (tx.type === 'WASTE_DISCREPANCY') {
                    badgeColor = 'badge-danger';
                    typeLabel = 'Hao Hụt / Hủy (Waste)';
                  } else if (tx.type === 'CENTRAL_KITCHEN_TRANSFER') {
                    badgeColor = 'badge-purple';
                    typeLabel = 'Tiếp Nhận Bếp Tổng';
                  }

                  return (
                    <tr key={tx.id}>
                      <td>
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {new Date(tx.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} •{' '}
                          {new Date(tx.createdAt).toLocaleDateString('vi-VN')}
                        </span>
                      </td>

                      <td>
                        <span className={`badge ${badgeColor}`} style={{ fontSize: '0.72rem' }}>
                          {typeLabel}
                        </span>
                      </td>

                      <td>
                        <strong style={{ color: 'var(--text-primary)', fontSize: '0.88rem' }}>{tx.ingredientName}</strong>
                      </td>

                      <td>
                        <span style={{ fontWeight: 700, color: '#38bdf8' }}>
                          {tx.quantity} {tx.unit}
                        </span>
                      </td>

                      <td>
                        <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                          {formatCurrency(tx.unitCost)}
                        </span>
                      </td>

                      <td>
                        <span style={{ fontWeight: 800, color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                          {formatCurrency(tx.totalValue)}
                        </span>
                      </td>

                      <td>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {tx.reason || tx.referenceId || '---'}
                        </span>
                      </td>

                      <td>
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                          {tx.createdByName || 'Hệ thống'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 1: XUẤT CẤP HẠN MỨC ĐẦU NGÀY (DAILY KITCHEN ISSUE)       */}
      {/* ============================================================== */}
      {isIssueModalOpen && (
        <div className="modal-overlay" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.75)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div className="glass-card" style={{
            width: '100%',
            maxWidth: '750px',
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  background: 'rgba(245, 158, 11, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#f59e0b'
                }}>
                  <Boxes size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                    Xuất Cấp Hạn Mức Cho Bếp (Đầu Ngày)
                  </h3>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Chi nhánh: <strong>{activeBranch?.name}</strong> • Ngày áp dụng: <strong>{selectedDate}</strong>
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsIssueModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form noValidate onSubmit={handleSubmitIssue} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              
              {/* Rows List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', maxHeight: '350px', overflowY: 'auto' }}>
                {issueItems.map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '2fr 1fr 1fr 1fr auto',
                      gap: '0.5rem',
                      alignItems: 'center',
                      background: '#f8fafc',
                      padding: '0.5rem 0.75rem',
                      borderRadius: '8px',
                      border: '1px solid var(--border-color)'
                    }}
                  >
                    <div>
                      <select
                        className="form-input"
                        value={item.ingredientId}
                        onChange={(e) => handleIssueItemChange(idx, 'ingredientId', e.target.value)}
                        style={{ fontSize: '0.82rem', padding: '0.45rem' }}
                      >
                        <option value="">-- Chọn nguyên liệu trong kho --</option>
                        {ingredients.map((ing) => (
                          <option key={ing.id} value={ing.id}>
                            {ing.name} (Tồn kho: {ing.stock} {ing.unit})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        placeholder="Số lượng cấp"
                        className="form-input"
                        value={item.allocatedQuantity}
                        onChange={(e) => handleIssueItemChange(idx, 'allocatedQuantity', Number(e.target.value))}
                        style={{ fontSize: '0.85rem', padding: '0.45rem', textAlign: 'center' }}
                      />
                    </div>

                    <div>
                      <select
                        className="form-input"
                        value={item.unit}
                        onChange={(e) => handleIssueItemChange(idx, 'unit', e.target.value)}
                        style={{ fontSize: '0.8rem', padding: '0.45rem', color: '#38bdf8', fontWeight: 600 }}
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

                    <div style={{ textAlign: 'right', fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {formatCurrency(Number(item.allocatedQuantity) * (item.costPerUnit || 0))}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveIssueRow(idx)}
                      style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                className="btn-secondary"
                onClick={handleAddIssueRow}
                style={{ alignSelf: 'flex-start', fontSize: '0.8rem', padding: '0.4rem 0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}
              >
                <Plus size={14} /> Thêm dòng nguyên liệu
              </button>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.75rem' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setIsIssueModalOpen(false)}
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isCreatingAllocation}
                  className="btn-primary"
                  style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' }}
                >
                  Xác Nhận Xuất Cấp Cho Bếp
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 2: TIẾP NHẬN TỪ BẾP TỔNG (CENTRAL KITCHEN)               */}
      {/* ============================================================== */}
      {isReceiveCentralModalOpen && (
        <div className="modal-overlay" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.75)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div className="glass-card" style={{
            width: '100%',
            maxWidth: '550px',
            background: 'var(--card-bg, #1a202c)',
            border: '1px solid rgba(147, 51, 234, 0.3)',
            borderRadius: '16px',
            padding: '2rem',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem'
          }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  background: 'rgba(147, 51, 234, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#c084fc'
                }}>
                  <Truck size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                    Tiếp Nhận Từ Bếp Tổng (Central Kitchen)
                  </h3>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Bàn giao trực tiếp vào hạn mức ngày của bếp chi nhánh
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsReceiveCentralModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form noValidate onSubmit={handleSubmitReceiveCentral} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              
              <div>
                <label className="form-label">Chọn lô hàng từ Bếp Tổng (*)</label>
                <select
                  className="form-input"
                  value={selectedBatchId}
                  onChange={(e) => setSelectedBatchId(e.target.value)}
                >
                  <option value="">-- Chọn lô sốt / nguyên liệu --</option>
                  {centralBatches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.itemName} (Lô: {b.batchNo} • Tồn: {b.availableQuantity} {b.unit})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="form-label">Số lượng tiếp nhận (*)</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  className="form-input"
                  value={receiveQuantity}
                  onChange={(e) => setReceiveQuantity(Number(e.target.value))}
                />
              </div>

              <div>
                <label className="form-label">Ghi chú bàn giao</label>
                <input
                  type="text"
                  placeholder="Ví dụ: Nhận ca sáng 2 can 5L..."
                  className="form-input"
                  value={receiveNote}
                  onChange={(e) => setReceiveNote(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.75rem' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setIsReceiveCentralModalOpen(false)}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isReceivingCentral}
                  className="btn-primary"
                  style={{ background: 'linear-gradient(135deg, #9333ea 0%, #7e22ce 100%)' }}
                >
                  Xác Nhận Nhận Hàng
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
