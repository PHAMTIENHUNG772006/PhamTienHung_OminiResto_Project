import React, { useState, useRef, useEffect } from 'react';
import { useBranch } from '../../hooks/useBranch';
import { Branch, BranchStatus } from '../../types/api.types';
import { uploadBranchImageApi } from '@/api/upload.api';
import { extractErrorMessage, extractValidationErrors } from '@/utils/errorHelpers';
import { toast } from '@/stores/toastStore';
import { Modal } from '../../components/common/Modal';
import {
  Building2,
  Plus,
  Search,
  MapPin,
  Phone,
  Mail,
  FileText,
  Clock,
  Utensils,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Building,
  Store,
  Check,
  RefreshCw,
  Image as ImageIcon,
  Calendar,
  Eye,
  XCircle,
  Wrench,
  Upload,
  Loader2,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  LayoutGrid,
  List as ListIcon
} from 'lucide-react';

export const BranchListPage: React.FC = () => {
  const {
    currentBranchId,
    branches,
    loading,
    error: storeError,
    setCurrentBranch,
    fetchBranches,
    addBranch,
    updateBranch,
    deleteBranch
  } = useBranch(true);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | BranchStatus>('ALL');
  const [viewMode, setViewMode] = useState<'GRID' | 'TABLE'>('GRID');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  // Auto-reset to page 1 on filter or search or pageSize change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, pageSize]);

  // Modal State: Create / Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Modal State: View Details
  const [viewingBranch, setViewingBranch] = useState<Branch | null>(null);

  // Modal State: Delete Confirm
  const [deletingBranch, setDeletingBranch] = useState<Branch | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Form State (All Backend Entity Attributes)
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [formCode, setFormCode] = useState('');
  const [formName, setFormName] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formTaxCode, setFormTaxCode] = useState('');
  const [formOpeningTime, setFormOpeningTime] = useState('08:00');
  const [formClosingTime, setFormClosingTime] = useState('22:30');
  const [formImage, setFormImage] = useState('');
  const [formStatus, setFormStatus] = useState<BranchStatus>('ACTIVE');
  const [formManagerName, setFormManagerName] = useState('');
  const [formTotalTables, setFormTotalTables] = useState<number>(20);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const clearFieldError = (field: string) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      const msg = 'Vui lòng chỉ chọn file định dạng ảnh (JPG, PNG, WebP, GIF)';
      setUploadMessage({ type: 'error', text: msg });
      toast.error('Định dạng ảnh không hợp lệ', msg);
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      const msg = 'Kích thước ảnh tối đa 10MB';
      setUploadMessage({ type: 'error', text: msg });
      toast.error('Ảnh quá lớn', msg);
      return;
    }

    setUploadingImage(true);
    setUploadMessage(null);

    try {
      const res = await uploadBranchImageApi(file, editingBranch?.id);
      if (res.data && res.data.url) {
        setFormImage(res.data.url);
        setUploadMessage({ type: 'success', text: 'Đã tải ảnh lên Cloudinary thành công!' });
        toast.success('Tải ảnh thành công', 'Ảnh chi nhánh đã được lưu lên Cloudinary');
      } else {
        throw new Error(res.message || 'Không nhận được đường dẫn ảnh từ máy chủ');
      }
    } catch (err: unknown) {
      console.error('[Upload Error]', err);
      const msg = extractErrorMessage(err, 'Lỗi tải ảnh lên Cloudinary');
      setUploadMessage({ type: 'error', text: msg });
      toast.error('Tải ảnh thất bại', msg);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const openCreateModal = () => {
    setEditingBranch(null);
    setFormCode('');
    setFormName('');
    setFormAddress('');
    setFormPhone('');
    setFormEmail('');
    setFormTaxCode('');
    setFormOpeningTime('08:00');
    setFormClosingTime('22:30');
    setFormImage('');
    setFormStatus('ACTIVE');
    setFormManagerName('');
    setFormTotalTables(20);
    setFormError('');
    setFieldErrors({});
    setUploadMessage(null);
    setIsModalOpen(true);
  };

  const openEditModal = (branch: Branch) => {
    setEditingBranch(branch);
    const branchWithCode = branch as Branch & { code?: string };
    setFormCode(branchWithCode.code || '');
    setFormName(branch.name);
    setFormAddress(branch.address);
    setFormPhone(branch.phone);
    setFormEmail(branch.email || '');
    setFormTaxCode(branch.taxCode || '');
    setFormOpeningTime(branch.openingTime ? branch.openingTime.substring(0, 5) : '08:00');
    setFormClosingTime(branch.closingTime ? branch.closingTime.substring(0, 5) : '22:30');
    setFormImage(branch.image || '');
    setFormStatus((branch.status as BranchStatus) || 'ACTIVE');
    setFormManagerName(branch.managerName || '');
    setFormTotalTables(branch.totalTables || 20);
    setFormError('');
    setFieldErrors({});
    setUploadMessage(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingBranch(null);
    setFormError('');
    setFieldErrors({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');
    setFieldErrors({});

    try {
      const branchPayload: Partial<Branch> & { code?: string } = {
        code: formCode.trim() || undefined,
        name: formName.trim(),
        address: formAddress.trim(),
        phone: formPhone.trim(),
        email: formEmail.trim() || undefined,
        taxCode: formTaxCode.trim() || undefined,
        openingTime: formOpeningTime ? (formOpeningTime.length === 5 ? `${formOpeningTime}:00` : formOpeningTime) : '08:00:00',
        closingTime: formClosingTime ? (formClosingTime.length === 5 ? `${formClosingTime}:00` : formClosingTime) : '22:30:00',
        image: formImage.trim() || undefined,
        status: formStatus,
        managerName: formManagerName.trim() || undefined,
        totalTables: Number(formTotalTables) || 20,
      };

      if (editingBranch) {
        // Edit PUT /api/branches/{id}
        await updateBranch(editingBranch.id, branchPayload);
        toast.success('Cập nhật thành công', `Đã cập nhật chi nhánh "${formName.trim()}"`);
      } else {
        // Create POST /api/branches
        await addBranch(branchPayload);
        toast.success('Tạo chi nhánh thành công', `Đã thêm chi nhánh "${formName.trim()}" vào hệ thống`);
      }
      closeModal();
    } catch (err: unknown) {
      console.error('[Branch Submit Error]', err);
      const validationErrors = extractValidationErrors(err);
      if (validationErrors && Object.keys(validationErrors).length > 0) {
        const errorsMap: Record<string, string> = { ...validationErrors };
        if (errorsMap.openingTimeBeforeClosingTime) {
          errorsMap.closingTime = errorsMap.openingTimeBeforeClosingTime;
        }
        setFieldErrors(errorsMap);
        toast.error('Lỗi dữ liệu đầu vào', 'Vui lòng kiểm tra các trường báo lỗi bên dưới');
      } else {
        toast.error('Lưu chi nhánh thất bại', extractErrorMessage(err, 'Thao tác không thành công, vui lòng thử lại'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (branch: Branch) => {
    if (branches.length <= 1) {
      toast.warning('Không thể xóa', 'Hệ thống cần duy trì tối thiểu 1 chi nhánh hoạt động');
      return;
    }
    setDeletingBranch(branch);
  };

  const handleExecuteDelete = async () => {
    if (!deletingBranch) return;
    setDeleting(true);
    try {
      await deleteBranch(deletingBranch.id);
      toast.success('Xóa thành công', `Đã xóa chi nhánh "${deletingBranch.name}" khỏi hệ thống`);
      setDeletingBranch(null);
    } catch (err: unknown) {
      toast.error('Lỗi khi xóa chi nhánh', extractErrorMessage(err, 'Không thể xóa chi nhánh'));
    } finally {
      setDeleting(false);
    }
  };

  const handleSelectActiveBranch = (branchId: string | number) => {
    setCurrentBranch(String(branchId));
    toast.info('Chuyển chi nhánh', `Đang chuyển sang làm việc tại chi nhánh #${branchId}`);
    setTimeout(() => {
      window.location.reload();
    }, 400);
  };

  const handleSyncBranches = async () => {
    try {
      await fetchBranches();
      toast.success('Đồng bộ thành công', 'Đã tải danh sách chi nhánh mới nhất từ hệ thống');
    } catch (err: unknown) {
      toast.error('Đồng bộ thất bại', extractErrorMessage(err, 'Không thể tải dữ liệu từ server'));
    }
  };

  // Status helper badge info
  const getStatusBadge = (status?: BranchStatus) => {
    const norm = (status || 'ACTIVE').toUpperCase();
    switch (norm) {
      case 'ACTIVE':
        return {
          label: 'Đang hoạt động',
          bg: 'rgba(76, 175, 80, 0.15)',
          color: '#4caf50',
          borderColor: 'rgba(76, 175, 80, 0.3)',
          icon: <CheckCircle2 size={13} />
        };
      case 'MAINTENANCE':
        return {
          label: 'Bảo trì',
          bg: 'rgba(255, 152, 0, 0.15)',
          color: '#ff9800',
          borderColor: 'rgba(255, 152, 0, 0.3)',
          icon: <Wrench size={13} />
        };
      case 'CLOSED':
      case 'INACTIVE':
      default:
        return {
          label: 'Tạm dừng',
          bg: 'rgba(244, 67, 54, 0.15)',
          color: '#f44336',
          borderColor: 'rgba(244, 67, 54, 0.3)',
          icon: <XCircle size={13} />
        };
    }
  };

  // Filter branches
  const filteredBranches = branches.filter((branch) => {
    const q = searchTerm.toLowerCase();
    const matchSearch =
      branch.name.toLowerCase().includes(q) ||
      String(branch.id).toLowerCase().includes(q) ||
      branch.address.toLowerCase().includes(q) ||
      (branch.phone && branch.phone.includes(q)) ||
      (branch.email && branch.email.toLowerCase().includes(q)) ||
      (branch.taxCode && branch.taxCode.toLowerCase().includes(q)) ||
      (branch.managerName && branch.managerName.toLowerCase().includes(q));

    const branchNormStatus = (branch.status || 'ACTIVE').toUpperCase();
    const matchStatus =
      statusFilter === 'ALL' || branchNormStatus === statusFilter.toUpperCase();

    return matchSearch && matchStatus;
  });

  const totalBranches = branches.length;
  const activeBranchesCount = branches.filter((b) => (b.status || 'ACTIVE').toUpperCase() === 'ACTIVE').length;
  const maintenanceBranchesCount = branches.filter((b) => (b.status || '').toUpperCase() === 'MAINTENANCE').length;
  const inactiveBranchesCount = branches.filter((b) => {
    const s = (b.status || '').toUpperCase();
    return s === 'INACTIVE' || s === 'SUSPENDED' || s === 'CLOSED';
  }).length;
  const totalTablesCount = branches.reduce((sum, b) => sum + (b.totalTables || 20), 0);

  // Pagination calculation
  const totalItems = filteredBranches.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedBranches = filteredBranches.slice(startIndex, endIndex);

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('vi-VN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateStr;
    }
  };

  const formatHours = (branch: Branch) => {
    if (branch.openingTime && branch.closingTime) {
      const open = branch.openingTime.substring(0, 5);
      const close = branch.closingTime.substring(0, 5);
      return `${open} - ${close}`;
    }
    return branch.openingHours || '08:00 - 22:30';
  };

  return (
    <div className="page-container" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '1rem', minHeight: '100%' }}>
      {/* 1. Header Section - Compact */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Building2 size={26} style={{ color: 'var(--accent-color)' }} />
            Hệ Thống Chi Nhánh
          </h1>
          <p style={{ color: 'var(--text-secondary)', margin: '0.2rem 0 0 0', fontSize: '0.84rem' }}>
            Quản lý và điều phối các điểm bán, bàn ăn, giờ hoạt động và trạng thái phục vụ.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
          <button
            className="btn-secondary"
            onClick={() => fetchBranches()}
            disabled={loading}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.45rem 0.85rem',
              fontSize: '0.82rem',
              borderRadius: '8px'
            }}
            title="Đồng bộ lại từ Database Backend"
          >
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            <span>{loading ? 'Đang tải...' : 'Đồng bộ BE'}</span>
          </button>

          <button
            className="btn-primary"
            onClick={openCreateModal}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.45rem 0.95rem',
              fontSize: '0.85rem',
              borderRadius: '8px'
            }}
          >
            <Plus size={16} />
            <span>Thêm Chi Nhánh</span>
          </button>
        </div>
      </div>

      {/* 2. Mini KPI Metric Strip - Siêu gọn (chiều cao ~52px) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '0.75rem'
        }}
      >
        <div
          className="glass-card"
          style={{
            padding: '0.6rem 0.9rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            borderRadius: '10px'
          }}
        >
          <div
            style={{
              background: 'rgba(30, 144, 255, 0.12)',
              padding: '0.5rem',
              borderRadius: '8px',
              color: 'var(--accent-color)',
              display: 'flex'
            }}
          >
            <Building size={18} />
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
              Tổng Số Chi Nhánh
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '1px' }}>
              {totalBranches} <span style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--text-muted)' }}>điểm</span>
            </div>
          </div>
        </div>

        <div
          className="glass-card"
          style={{
            padding: '0.6rem 0.9rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            borderRadius: '10px'
          }}
        >
          <div
            style={{
              background: 'rgba(76, 175, 80, 0.12)',
              padding: '0.5rem',
              borderRadius: '8px',
              color: '#4caf50',
              display: 'flex'
            }}
          >
            <CheckCircle2 size={18} />
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
              Đang Hoạt Động
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#4caf50', marginTop: '1px' }}>
              {activeBranchesCount} / {totalBranches} <span style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--text-muted)' }}>điểm</span>
            </div>
          </div>
        </div>

        <div
          className="glass-card"
          style={{
            padding: '0.6rem 0.9rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            borderRadius: '10px'
          }}
        >
          <div
            style={{
              background: 'rgba(255, 152, 0, 0.12)',
              padding: '0.5rem',
              borderRadius: '8px',
              color: '#ff9800',
              display: 'flex'
            }}
          >
            <Utensils size={18} />
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
              Sức Chứa Toàn Hệ Thống
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '1px' }}>
              ~{totalTablesCount} <span style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--text-muted)' }}>bàn ăn</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Toolbar: Search, Status Filter & View Toggle */}
      <div
        className="glass-card"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.75rem',
          padding: '0.55rem 0.85rem',
          borderRadius: '10px'
        }}
      >
        {/* Search input */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1, minWidth: '240px' }}>
          <Search size={16} style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder="Tìm chi nhánh theo tên, mã, MST, địa chỉ, SĐT..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'var(--text-primary)',
              width: '100%',
              fontFamily: 'inherit',
              fontSize: '0.86rem'
            }}
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                display: 'flex'
              }}
              title="Xóa tìm kiếm"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Status filter pills */}
        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', alignItems: 'center' }}>
          {[
            { key: 'ALL', label: 'Tất cả', count: totalBranches },
            { key: 'ACTIVE', label: 'Hoạt động', count: activeBranchesCount },
            { key: 'MAINTENANCE' as const, label: 'Bảo trì', count: maintenanceBranchesCount },
            { key: 'INACTIVE' as const, label: 'Tạm dừng', count: inactiveBranchesCount }
          ].map((item) => {
            const isSelected = statusFilter === item.key;
            return (
              <button
                key={item.key}
                onClick={() => setStatusFilter(item.key as 'ALL' | BranchStatus)}
                style={{
                  padding: '0.3rem 0.65rem',
                  fontSize: '0.78rem',
                  borderRadius: '7px',
                  border: isSelected ? 'none' : '1px solid var(--border-color)',
                  background: isSelected ? 'linear-gradient(135deg, #1e90ff, #0073e6)' : 'var(--bg-secondary)',
                  color: isSelected ? '#ffffff' : 'var(--text-secondary)',
                  fontWeight: isSelected ? 700 : 500,
                  cursor: 'pointer',
                  boxShadow: isSelected ? '0 2px 8px rgba(30, 144, 255, 0.3)' : 'none',
                  transition: 'all 0.15s',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem'
                }}
              >
                <span>{item.label}</span>
                <span
                  style={{
                    fontSize: '0.7rem',
                    opacity: isSelected ? 0.9 : 0.7,
                    background: isSelected ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.06)',
                    padding: '0.05rem 0.35rem',
                    borderRadius: '10px'
                  }}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* View Mode Toggle: Grid vs Table */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: '7px',
            padding: '2px'
          }}
        >
          <button
            onClick={() => setViewMode('GRID')}
            style={{
              padding: '0.28rem 0.5rem',
              borderRadius: '5px',
              border: 'none',
              background: viewMode === 'GRID' ? 'rgba(30, 144, 255, 0.15)' : 'transparent',
              color: viewMode === 'GRID' ? 'var(--accent-color)' : 'var(--text-muted)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem',
              fontSize: '0.76rem',
              fontWeight: 600
            }}
            title="Dạng lưới thẻ thon gọn"
          >
            <LayoutGrid size={14} />
            <span>Lưới</span>
          </button>
          <button
            onClick={() => setViewMode('TABLE')}
            style={{
              padding: '0.28rem 0.5rem',
              borderRadius: '5px',
              border: 'none',
              background: viewMode === 'TABLE' ? 'rgba(30, 144, 255, 0.15)' : 'transparent',
              color: viewMode === 'TABLE' ? 'var(--accent-color)' : 'var(--text-muted)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem',
              fontSize: '0.76rem',
              fontWeight: 600
            }}
            title="Dạng bảng tóm tắt"
          >
            <ListIcon size={14} />
            <span>Bảng</span>
          </button>
        </div>
      </div>

      {/* 4. Branch Content: Grid View (Compact Cards) or Table View */}
      {filteredBranches.length > 0 ? (
        viewMode === 'GRID' ? (
          /* COMPACT CARDS GRID - 4 cards / row baseline */
          <div className="branch-cards-grid">
            {paginatedBranches.map((branch) => {
              const isCurrent = String(branch.id) === String(currentBranchId);
              const badge = getStatusBadge(branch.status);

              return (
                <div
                  key={branch.id}
                  className="glass-card"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    padding: 0,
                    overflow: 'hidden',
                    borderRadius: '12px',
                    border: isCurrent ? '2px solid var(--accent-color)' : '1px solid var(--card-border)',
                    boxShadow: isCurrent ? '0 4px 18px rgba(30, 144, 255, 0.18)' : undefined,
                    transition: 'transform 0.15s, box-shadow 0.15s'
                  }}
                >
                  {/* Top Image Banner - Tăng chiều cao lên 120px cân đối */}
                  <div
                    style={{
                      position: 'relative',
                      height: '120px',
                      background: branch.image
                        ? `url(${branch.image}) center/cover no-repeat`
                        : 'linear-gradient(135deg, #1e293b, #0f172a)',
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      padding: '0.65rem 0.85rem',
                    }}
                  >
                    {/* Soft gradient overlay */}
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background: 'linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.2) 50%, rgba(0,0,0,0.88) 100%)',
                        zIndex: 1,
                      }}
                    />

                    {/* Top tags in banner */}
                    <div style={{ position: 'relative', zIndex: 2, display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                      <span
                        style={{
                          background: 'rgba(0, 0, 0, 0.7)',
                          backdropFilter: 'blur(6px)',
                          color: '#ffffff',
                          padding: '0.15rem 0.45rem',
                          borderRadius: '4px',
                          fontWeight: 700,
                          fontSize: '0.72rem',
                          border: '1px solid rgba(255,255,255,0.2)'
                        }}
                      >
                        #{branch.id}
                      </span>

                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          background: badge.bg,
                          color: badge.color,
                          border: `1px solid ${badge.borderColor}`,
                          padding: '0.15rem 0.5rem',
                          borderRadius: '12px',
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          backdropFilter: 'blur(6px)'
                        }}
                      >
                        {badge.icon}
                        {badge.label}
                      </span>
                    </div>

                    {isCurrent && (
                      <span
                        style={{
                          position: 'relative',
                          zIndex: 2,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          background: 'linear-gradient(135deg, #1e90ff, #0073e6)',
                          color: '#ffffff',
                          padding: '0.15rem 0.55rem',
                          borderRadius: '12px',
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          boxShadow: '0 2px 8px rgba(30, 144, 255, 0.5)'
                        }}
                      >
                        <Check size={11} strokeWidth={3} />
                        Đang Chọn
                      </span>
                    )}

                    {/* Title in banner */}
                    <div style={{ position: 'absolute', bottom: '0.65rem', left: '0.85rem', right: '0.85rem', zIndex: 2 }}>
                      <h3
                        style={{
                          fontSize: '1.05rem',
                          fontWeight: 700,
                          margin: 0,
                          color: '#ffffff',
                          textShadow: '0 2px 4px rgba(0,0,0,0.85)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                        title={branch.name}
                      >
                        {branch.name}
                      </h3>
                    </div>
                  </div>

                  {/* Body Content - Thon gọn & thông tin trực quan */}
                  <div style={{ padding: '0.65rem 0.8rem', display: 'flex', flexDirection: 'column', gap: '0.42rem', flex: 1 }}>
                    {/* Address with ellipsis */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        fontSize: '0.78rem',
                        color: 'var(--text-secondary)'
                      }}
                      title={branch.address}
                    >
                      <MapPin size={13} style={{ color: 'var(--accent-color)', flexShrink: 0 }} />
                      <span
                        style={{
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          lineHeight: 1.3
                        }}
                      >
                        {branch.address}
                      </span>
                    </div>

                    {/* Contact row: Phone & MST */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Phone size={12} style={{ color: 'var(--accent-color)', flexShrink: 0 }} />
                        <span>{branch.phone}</span>
                      </div>

                      {branch.taxCode && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: 'var(--text-muted)' }}>
                          <FileText size={12} style={{ flexShrink: 0 }} />
                          <span>MST: <strong style={{ color: 'var(--text-primary)' }}>{branch.taxCode}</strong></span>
                        </div>
                      )}
                    </div>

                    {/* Compact strip: Hours & Tables */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.32rem 0.6rem',
                        background: 'rgba(255, 255, 255, 0.03)',
                        borderRadius: '6px',
                        border: '1px solid var(--border-color)',
                        fontSize: '0.74rem',
                        marginTop: '0.15rem'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: 'var(--text-secondary)' }}>
                        <Clock size={12} style={{ color: 'var(--accent-color)' }} />
                        <span>{formatHours(branch)}</span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                        <Utensils size={12} style={{ color: 'var(--text-muted)' }} />
                        <span>{branch.totalTables || 20} bàn</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions Footer - Nút bấm thon gọn */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      borderTop: '1px solid var(--border-color)',
                      padding: '0.45rem 0.8rem',
                      background: 'rgba(0, 0, 0, 0.03)'
                    }}
                  >
                    {!isCurrent ? (
                      <button
                        className="btn-primary"
                        style={{
                          flex: 1,
                          padding: '0.35rem 0.65rem',
                          fontSize: '0.78rem',
                          justifyContent: 'center',
                          borderRadius: '6px'
                        }}
                        onClick={() => handleSelectActiveBranch(branch.id)}
                      >
                        <Store size={13} />
                        <span>Chọn Làm Việc</span>
                      </button>
                    ) : (
                      <div
                        style={{
                          flex: 1,
                          padding: '0.35rem',
                          fontSize: '0.76rem',
                          textAlign: 'center',
                          fontWeight: 700,
                          color: 'var(--accent-color)',
                          background: 'rgba(30, 144, 255, 0.1)',
                          borderRadius: '6px',
                          border: '1px solid rgba(30, 144, 255, 0.25)'
                        }}
                      >
                        Chi nhánh hiện tại
                      </div>
                    )}

                    {/* 3 compact action buttons (28x28px) */}
                    <button
                      className="btn-secondary"
                      style={{
                        width: '28px',
                        height: '28px',
                        padding: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: '6px'
                      }}
                      onClick={() => setViewingBranch(branch)}
                      title="Xem chi tiết"
                    >
                      <Eye size={13} />
                    </button>

                    <button
                      className="btn-secondary"
                      style={{
                        width: '28px',
                        height: '28px',
                        padding: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: '6px'
                      }}
                      onClick={() => openEditModal(branch)}
                      title="Chỉnh sửa chi nhánh"
                    >
                      <Edit2 size={13} />
                    </button>

                    <button
                      className="btn-secondary"
                      style={{
                        width: '28px',
                        height: '28px',
                        padding: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: '6px',
                        color: '#ff4d4d',
                        borderColor: 'rgba(255, 77, 77, 0.25)'
                      }}
                      onClick={() => handleDelete(branch)}
                      title="Xóa chi nhánh"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* COMPACT TABLE VIEW */
          <div className="glass-card" style={{ padding: '0', overflowX: 'auto', borderRadius: '10px' }}>
            <table className="custom-table" style={{ margin: 0, fontSize: '0.82rem' }}>
              <thead>
                <tr>
                  <th style={{ padding: '0.65rem 0.9rem' }}>Chi Nhánh</th>
                  <th style={{ padding: '0.65rem 0.9rem' }}>Địa Chỉ</th>
                  <th style={{ padding: '0.65rem 0.9rem' }}>Liên Hệ</th>
                  <th style={{ padding: '0.65rem 0.9rem' }}>Hoạt Động</th>
                  <th style={{ padding: '0.65rem 0.9rem' }}>Trạng Thái</th>
                  <th style={{ padding: '0.65rem 0.9rem', textAlign: 'right' }}>Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                {paginatedBranches.map((branch) => {
                  const isCurrent = String(branch.id) === String(currentBranchId);
                  const badge = getStatusBadge(branch.status);

                  return (
                    <tr
                      key={branch.id}
                      style={{
                        background: isCurrent ? 'rgba(30, 144, 255, 0.04)' : undefined,
                        borderLeft: isCurrent ? '3px solid var(--accent-color)' : 'none'
                      }}
                    >
                      <td style={{ padding: '0.65rem 0.9rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                          {branch.image ? (
                            <img
                              src={branch.image}
                              alt=""
                              style={{ width: '32px', height: '32px', borderRadius: '6px', objectFit: 'cover' }}
                            />
                          ) : (
                            <div
                              style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '6px',
                                background: 'rgba(30,144,255,0.1)',
                                color: 'var(--accent-color)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                            >
                              <Store size={16} />
                            </div>
                          )}
                          <div>
                            <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                              {branch.name}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                              #{branch.id} {branch.code ? `• ${branch.code}` : ''}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td style={{ padding: '0.65rem 0.9rem', maxWidth: '240px' }}>
                        <div
                          style={{
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}
                          title={branch.address}
                        >
                          {branch.address}
                        </div>
                      </td>

                      <td style={{ padding: '0.65rem 0.9rem' }}>
                        <div style={{ fontWeight: 600 }}>{branch.phone}</div>
                        {branch.taxCode && (
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                            MST: {branch.taxCode}
                          </div>
                        )}
                      </td>

                      <td style={{ padding: '0.65rem 0.9rem' }}>
                        <div>{formatHours(branch)}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          {branch.totalTables || 20} bàn ăn
                        </div>
                      </td>

                      <td style={{ padding: '0.65rem 0.9rem' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            background: badge.bg,
                            color: badge.color,
                            border: `1px solid ${badge.borderColor}`,
                            padding: '0.15rem 0.5rem',
                            borderRadius: '12px',
                            fontSize: '0.7rem',
                            fontWeight: 700
                          }}
                        >
                          {badge.icon}
                          {badge.label}
                        </span>
                      </td>

                      <td style={{ padding: '0.65rem 0.9rem', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                          {!isCurrent ? (
                            <button
                              className="btn-primary"
                              style={{
                                padding: '0.28rem 0.55rem',
                                fontSize: '0.74rem',
                                borderRadius: '5px'
                              }}
                              onClick={() => handleSelectActiveBranch(branch.id)}
                            >
                              Chọn
                            </button>
                          ) : (
                            <span
                              style={{
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                color: 'var(--accent-color)',
                                background: 'rgba(30, 144, 255, 0.1)',
                                padding: '0.25rem 0.5rem',
                                borderRadius: '5px'
                              }}
                            >
                              Hiện tại
                            </span>
                          )}

                          <button
                            className="btn-secondary"
                            style={{ width: '26px', height: '26px', padding: 0, borderRadius: '5px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            onClick={() => setViewingBranch(branch)}
                            title="Xem chi tiết"
                          >
                            <Eye size={12} />
                          </button>

                          <button
                            className="btn-secondary"
                            style={{ width: '26px', height: '26px', padding: 0, borderRadius: '5px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            onClick={() => openEditModal(branch)}
                            title="Chỉnh sửa"
                          >
                            <Edit2 size={12} />
                          </button>

                          <button
                            className="btn-secondary"
                            style={{
                              width: '26px',
                              height: '26px',
                              padding: 0,
                              borderRadius: '5px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#ff4d4d',
                              borderColor: 'rgba(255, 77, 77, 0.25)'
                            }}
                            onClick={() => handleDelete(branch)}
                            title="Xóa"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      ) : (
        /* EMPTY STATE */
        <div
          className="glass-card"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2.5rem 1rem',
            textAlign: 'center',
            gap: '0.65rem',
            borderRadius: '10px'
          }}
        >
          <Building2 size={38} style={{ color: 'var(--text-muted)' }} />
          <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Không tìm thấy chi nhánh nào</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.84rem', maxWidth: '400px', margin: 0 }}>
            Thử thay đổi từ khóa tìm kiếm, chọn lại bộ lọc trạng thái hoặc bấm "Thêm Chi Nhánh".
          </p>
        </div>
      )}

      {/* 5. Pagination Bar (Thanh Phân Trang) - Canh ngang chân nav (Hệ thống KDS kết nối) */}
      {filteredBranches.length > 0 && (
        <div
          className="glass-card"
          style={{
            marginTop: 'auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.65rem',
            padding: '0.65rem 1rem',
            borderRadius: '10px'
          }}
        >
          {/* Info & Page Size */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            <span>
              Hiển thị <strong style={{ color: 'var(--text-primary)' }}>{totalItems > 0 ? startIndex + 1 : 0} - {endIndex}</strong> / <strong style={{ color: 'var(--text-primary)' }}>{totalItems}</strong> chi nhánh
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>Mỗi trang:</span>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                style={{
                  padding: '0.2rem 0.45rem',
                  borderRadius: '5px',
                  border: '1px solid var(--border-color)',
                  background: 'var(--bg-secondary)',
                  color: 'var(--text-primary)',
                  fontSize: '0.78rem',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value={4}>4 / trang (1 dòng)</option>
                <option value={8}>8 / trang (2 dòng)</option>
                <option value={12}>12 / trang (3 dòng)</option>
                <option value={16}>16 / trang (4 dòng)</option>
              </select>
            </div>
          </div>

          {/* Page Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <button
              onClick={() => setCurrentPage(1)}
              disabled={safeCurrentPage === 1}
              style={{
                width: '28px',
                height: '28px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '5px',
                border: '1px solid var(--border-color)',
                background: 'var(--bg-secondary)',
                color: safeCurrentPage === 1 ? 'var(--text-muted)' : 'var(--text-primary)',
                cursor: safeCurrentPage === 1 ? 'not-allowed' : 'pointer',
                opacity: safeCurrentPage === 1 ? 0.4 : 1,
                transition: 'all 0.15s'
              }}
              title="Trang đầu"
            >
              <ChevronsLeft size={13} />
            </button>

            <button
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={safeCurrentPage === 1}
              style={{
                width: '28px',
                height: '28px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '5px',
                border: '1px solid var(--border-color)',
                background: 'var(--bg-secondary)',
                color: safeCurrentPage === 1 ? 'var(--text-muted)' : 'var(--text-primary)',
                cursor: safeCurrentPage === 1 ? 'not-allowed' : 'pointer',
                opacity: safeCurrentPage === 1 ? 0.4 : 1,
                transition: 'all 0.15s'
              }}
              title="Trang trước"
            >
              <ChevronLeft size={13} />
            </button>

            {/* Numeric page buttons */}
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
              const isActive = pageNum === safeCurrentPage;
              return (
                <button
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  style={{
                    minWidth: '28px',
                    height: '28px',
                    padding: '0 0.35rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '5px',
                    border: isActive ? 'none' : '1px solid var(--border-color)',
                    background: isActive ? 'linear-gradient(135deg, #1e90ff, #0073e6)' : 'var(--bg-secondary)',
                    color: isActive ? '#ffffff' : 'var(--text-primary)',
                    fontWeight: isActive ? 700 : 500,
                    fontSize: '0.78rem',
                    cursor: 'pointer',
                    boxShadow: isActive ? '0 2px 6px rgba(30, 144, 255, 0.35)' : 'none',
                    transition: 'all 0.15s'
                  }}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={safeCurrentPage === totalPages}
              style={{
                width: '28px',
                height: '28px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '5px',
                border: '1px solid var(--border-color)',
                background: 'var(--bg-secondary)',
                color: safeCurrentPage === totalPages ? 'var(--text-muted)' : 'var(--text-primary)',
                cursor: safeCurrentPage === totalPages ? 'not-allowed' : 'pointer',
                opacity: safeCurrentPage === totalPages ? 0.4 : 1,
                transition: 'all 0.15s'
              }}
              title="Trang sau"
            >
              <ChevronRight size={13} />
            </button>

            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={safeCurrentPage === totalPages}
              style={{
                width: '28px',
                height: '28px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '5px',
                border: '1px solid var(--border-color)',
                background: 'var(--bg-secondary)',
                color: safeCurrentPage === totalPages ? 'var(--text-muted)' : 'var(--text-primary)',
                cursor: safeCurrentPage === totalPages ? 'not-allowed' : 'pointer',
                opacity: safeCurrentPage === totalPages ? 0.4 : 1,
                transition: 'all 0.15s'
              }}
              title="Trang cuối"
            >
              <ChevronsRight size={13} />
            </button>
          </div>
        </div>
      )}

      {/* Modal 1: Create / Edit Branch Modal (Full Attributes) */}
      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingBranch ? 'Cập Nhật Thông Tin Chi Nhánh' : 'Thêm Chi Nhánh Mới'}
        subtitle={editingBranch ? `ID: #${editingBranch.id} | Đồng bộ trực tiếp tới cơ sở dữ liệu` : 'Điền đầy đủ các thông tin thực thể chi nhánh'}
        icon={<Building2 size={22} />}
        maxWidth="680px"
      >
        <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          {/* Mã Chi Nhánh & Tên Chi Nhánh */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.8fr', gap: '1rem' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Mã Chi Nhánh (code) *</label>
              <input
                type="text"
                className="form-input"
                placeholder="VD: CN01"
                value={formCode}
                onChange={(e) => {
                  setFormCode(e.target.value);
                  clearFieldError('code');
                }}
                style={{
                  borderColor: fieldErrors.code ? '#ff4d4f' : undefined,
                  boxShadow: fieldErrors.code ? '0 0 0 1px #ff4d4f' : undefined,
                }}
              />
              {fieldErrors.code && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#ff4d4f', fontSize: '0.78rem', marginTop: '0.35rem', fontWeight: 500 }}>
                  <AlertCircle size={13} style={{ flexShrink: 0 }} />
                  <span>{fieldErrors.code}</span>
                </div>
              )}
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Tên Chi Nhánh *</label>
              <input
                type="text"
                className="form-input"
                placeholder="VD: Chi nhánh Landmark 81"
                value={formName}
                onChange={(e) => {
                  setFormName(e.target.value);
                  clearFieldError('name');
                }}
                style={{
                  borderColor: fieldErrors.name ? '#ff4d4f' : undefined,
                  boxShadow: fieldErrors.name ? '0 0 0 1px #ff4d4f' : undefined,
                }}
              />
              {fieldErrors.name && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#ff4d4f', fontSize: '0.78rem', marginTop: '0.35rem', fontWeight: 500 }}>
                  <AlertCircle size={13} style={{ flexShrink: 0 }} />
                  <span>{fieldErrors.name}</span>
                </div>
              )}
            </div>
          </div>

          {/* Địa chỉ */}
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Địa Chỉ Hoạt Động (address) *</label>
            <input
              type="text"
              className="form-input"
              placeholder="VD: 720A Điện Biên Phủ, Phường 22, Quận Bình Thạnh, TP.HCM"
              value={formAddress}
              onChange={(e) => {
                setFormAddress(e.target.value);
                clearFieldError('address');
              }}
              style={{
                borderColor: fieldErrors.address ? '#ff4d4f' : undefined,
                boxShadow: fieldErrors.address ? '0 0 0 1px #ff4d4f' : undefined,
              }}
            />
            {fieldErrors.address && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#ff4d4f', fontSize: '0.78rem', marginTop: '0.35rem', fontWeight: 500 }}>
                <AlertCircle size={13} style={{ flexShrink: 0 }} />
                <span>{fieldErrors.address}</span>
              </div>
            )}
          </div>

          {/* SĐT & Email */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Số Điện Thoại (phone) *</label>
              <input
                type="text"
                className="form-input"
                placeholder="VD: 0912345678"
                value={formPhone}
                onChange={(e) => {
                  setFormPhone(e.target.value);
                  clearFieldError('phone');
                }}
                style={{
                  borderColor: fieldErrors.phone ? '#ff4d4f' : undefined,
                  boxShadow: fieldErrors.phone ? '0 0 0 1px #ff4d4f' : undefined,
                }}
              />
              {fieldErrors.phone && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#ff4d4f', fontSize: '0.78rem', marginTop: '0.35rem', fontWeight: 500 }}>
                  <AlertCircle size={13} style={{ flexShrink: 0 }} />
                  <span>{fieldErrors.phone}</span>
                </div>
              )}
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Email Liên Hệ (email) *</label>
              <input
                type="text"
                className="form-input"
                placeholder="VD: landmark@restaurant.vn"
                value={formEmail}
                onChange={(e) => {
                  setFormEmail(e.target.value);
                  clearFieldError('email');
                }}
                style={{
                  borderColor: fieldErrors.email ? '#ff4d4f' : undefined,
                  boxShadow: fieldErrors.email ? '0 0 0 1px #ff4d4f' : undefined,
                }}
              />
              {fieldErrors.email && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#ff4d4f', fontSize: '0.78rem', marginTop: '0.35rem', fontWeight: 500 }}>
                  <AlertCircle size={13} style={{ flexShrink: 0 }} />
                  <span>{fieldErrors.email}</span>
                </div>
              )}
            </div>
          </div>

          {/* Mã số thuế & Tên Quản lý */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Mã Số Thuế (taxCode) *</label>
              <input
                type="text"
                className="form-input"
                placeholder="VD: 0315891234-001"
                value={formTaxCode}
                onChange={(e) => {
                  setFormTaxCode(e.target.value);
                  clearFieldError('taxCode');
                }}
                style={{
                  borderColor: fieldErrors.taxCode ? '#ff4d4f' : undefined,
                  boxShadow: fieldErrors.taxCode ? '0 0 0 1px #ff4d4f' : undefined,
                }}
              />
              {fieldErrors.taxCode && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#ff4d4f', fontSize: '0.78rem', marginTop: '0.35rem', fontWeight: 500 }}>
                  <AlertCircle size={13} style={{ flexShrink: 0 }} />
                  <span>{fieldErrors.taxCode}</span>
                </div>
              )}
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Người Quản Lý (managerName) *</label>
              <input
                type="text"
                className="form-input"
                placeholder="VD: Nguyễn Văn Quản Lý"
                value={formManagerName}
                onChange={(e) => {
                  setFormManagerName(e.target.value);
                  clearFieldError('managerName');
                }}
                style={{
                  borderColor: fieldErrors.managerName ? '#ff4d4f' : undefined,
                  boxShadow: fieldErrors.managerName ? '0 0 0 1px #ff4d4f' : undefined,
                }}
              />
              {fieldErrors.managerName && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#ff4d4f', fontSize: '0.78rem', marginTop: '0.35rem', fontWeight: 500 }}>
                  <AlertCircle size={13} style={{ flexShrink: 0 }} />
                  <span>{fieldErrors.managerName}</span>
                </div>
              )}
            </div>
          </div>

          {/* Giờ Mở Cửa & Giờ Đóng Cửa */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Giờ Mở Cửa (openingTime) *</label>
              <input
                type="time"
                className="form-input"
                value={formOpeningTime}
                onChange={(e) => {
                  setFormOpeningTime(e.target.value);
                  clearFieldError('openingTime');
                }}
                style={{
                  borderColor: fieldErrors.openingTime ? '#ff4d4f' : undefined,
                  boxShadow: fieldErrors.openingTime ? '0 0 0 1px #ff4d4f' : undefined,
                }}
              />
              {fieldErrors.openingTime && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#ff4d4f', fontSize: '0.78rem', marginTop: '0.35rem', fontWeight: 500 }}>
                  <AlertCircle size={13} style={{ flexShrink: 0 }} />
                  <span>{fieldErrors.openingTime}</span>
                </div>
              )}
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Giờ Đóng Cửa (closingTime) *</label>
              <input
                type="time"
                className="form-input"
                value={formClosingTime}
                onChange={(e) => {
                  setFormClosingTime(e.target.value);
                  clearFieldError('closingTime');
                }}
                style={{
                  borderColor: fieldErrors.closingTime ? '#ff4d4f' : undefined,
                  boxShadow: fieldErrors.closingTime ? '0 0 0 1px #ff4d4f' : undefined,
                }}
              />
              {fieldErrors.closingTime && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#ff4d4f', fontSize: '0.78rem', marginTop: '0.35rem', fontWeight: 500 }}>
                  <AlertCircle size={13} style={{ flexShrink: 0 }} />
                  <span>{fieldErrors.closingTime}</span>
                </div>
              )}
            </div>
          </div>

          {/* Trạng Thái & Tổng Số Bàn */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Trạng Thái (status)</label>
              <select
                className="form-input"
                value={formStatus}
                onChange={(e) => {
                  setFormStatus(e.target.value as BranchStatus);
                  clearFieldError('status');
                }}
                style={{
                  borderColor: fieldErrors.status ? '#ff4d4f' : undefined,
                  boxShadow: fieldErrors.status ? '0 0 0 1px #ff4d4f' : undefined,
                }}
              >
                <option value="ACTIVE">Hoạt Động (ACTIVE)</option>
                <option value="MAINTENANCE">Bảo Trì (MAINTENANCE)</option>
                <option value="INACTIVE">Tạm Dừng (INACTIVE)</option>
              </select>
              {fieldErrors.status && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#ff4d4f', fontSize: '0.78rem', marginTop: '0.35rem', fontWeight: 500 }}>
                  <AlertCircle size={13} style={{ flexShrink: 0 }} />
                  <span>{fieldErrors.status}</span>
                </div>
              )}
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Tổng Số Bàn Ăn (totalTables) *</label>
              <input
                type="number"
                className="form-input"
                min={1}
                max={500}
                value={formTotalTables}
                onChange={(e) => {
                  setFormTotalTables(Number(e.target.value));
                  clearFieldError('totalTables');
                }}
                style={{
                  borderColor: fieldErrors.totalTables ? '#ff4d4f' : undefined,
                  boxShadow: fieldErrors.totalTables ? '0 0 0 1px #ff4d4f' : undefined,
                }}
              />
              {fieldErrors.totalTables && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#ff4d4f', fontSize: '0.78rem', marginTop: '0.35rem', fontWeight: 500 }}>
                  <AlertCircle size={13} style={{ flexShrink: 0 }} />
                  <span>{fieldErrors.totalTables}</span>
                </div>
              )}
            </div>
          </div>

          {/* Hình Ảnh / Banner Chi Nhánh - Tự tải ảnh lên Cloudinary */}
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <ImageIcon size={16} style={{ color: 'var(--accent-color)' }} />
                <span>Ảnh Đại Diện Chi Nhánh (Cloudinary Image)</span>
              </span>
              <span style={{ fontSize: '0.75rem', color: 'var(--accent-color)', fontWeight: 600 }}>
                Lưu trữ tự động trên Cloudinary
              </span>
            </label>

            {/* Hidden native file input */}
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFileUpload(e.target.files[0]);
                }
              }}
            />

            {/* Upload Notification Message */}
            {uploadMessage && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.55rem 0.85rem',
                  borderRadius: '8px',
                  fontSize: '0.8rem',
                  marginBottom: '0.5rem',
                  background: uploadMessage.type === 'success' ? 'rgba(76, 175, 80, 0.15)' : 'rgba(255, 77, 77, 0.15)',
                  border: `1px solid ${uploadMessage.type === 'success' ? 'rgba(76, 175, 80, 0.3)' : 'rgba(255, 77, 77, 0.3)'}`,
                  color: uploadMessage.type === 'success' ? '#4caf50' : '#ff4d4d',
                }}
              >
                {uploadMessage.type === 'success' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
                <span>{uploadMessage.text}</span>
              </div>
            )}

            {/* Drag & Drop / Upload Card */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => !uploadingImage && fileInputRef.current?.click()}
              style={{
                border: isDragging
                  ? '2px dashed var(--accent-color)'
                  : formImage
                  ? '1px solid var(--border-color)'
                  : '2px dashed var(--border-strong)',
                background: isDragging
                  ? '#eff6ff'
                  : '#f8fafc',
                borderRadius: '10px',
                padding: formImage ? '0.75rem' : '1.5rem 1rem',
                textAlign: 'center',
                cursor: uploadingImage ? 'wait' : 'pointer',
                transition: 'all 0.2s',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.65rem'
              }}
            >
              {uploadingImage ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', padding: '1rem' }}>
                  <Loader2 size={32} className="spin" style={{ color: 'var(--accent-color)' }} />
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--accent-color)' }}>
                    Đang tải ảnh lên Cloudinary...
                  </span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Vui lòng đợi trong giây lát</span>
                </div>
              ) : formImage ? (
                <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {/* Image Preview with overlay actions */}
                  <div
                    style={{
                      position: 'relative',
                      height: '140px',
                      borderRadius: '8px',
                      overflow: 'hidden',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <img
                      src={formImage}
                      alt="Branch preview"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        bottom: '0.5rem',
                        right: '0.5rem',
                        display: 'flex',
                        gap: '0.35rem',
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        style={{
                          background: 'rgba(0, 0, 0, 0.75)',
                          color: '#ffffff',
                          border: '1px solid rgba(255,255,255,0.3)',
                          padding: '0.3rem 0.65rem',
                          borderRadius: '6px',
                          fontSize: '0.75rem',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                          cursor: 'pointer'
                        }}
                      >
                        <Upload size={12} />
                        <span>Đổi Ảnh Khác</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFormImage('')}
                        style={{
                          background: 'rgba(244, 67, 54, 0.85)',
                          color: '#ffffff',
                          border: 'none',
                          padding: '0.3rem 0.5rem',
                          borderRadius: '6px',
                          fontSize: '0.75rem',
                          display: 'inline-flex',
                          alignItems: 'center',
                          cursor: 'pointer'
                        }}
                        title="Xóa ảnh"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    <span style={{ maxWidth: '380px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      URL: {formImage}
                    </span>
                    <span style={{ color: '#4caf50', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                      <CheckCircle2 size={13} /> Sẵn sàng
                    </span>
                  </div>
                </div>
              ) : (
                <>
                  <div
                    style={{
                      background: 'rgba(30, 144, 255, 0.1)',
                      color: 'var(--accent-color)',
                      padding: '0.75rem',
                      borderRadius: '50%',
                    }}
                  >
                    <Upload size={24} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      Kéo & thả ảnh vào đây hoặc <span style={{ color: 'var(--accent-color)' }}>bấm để chọn từ máy</span>
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                      Hỗ trợ JPG, PNG, WebP (Tối đa 10MB) - Tự động đồng bộ Cloudinary
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.25rem' }}>
            <button type="button" className="btn-secondary" style={{ flex: 1, justifyContent: 'center' }} onClick={closeModal} disabled={submitting}>
              Hủy Bỏ
            </button>
            <button type="submit" className="btn-primary" style={{ flex: 1.5, justifyContent: 'center' }} disabled={submitting}>
              {submitting ? 'Đang lưu...' : editingBranch ? 'Lưu Thay Đổi' : 'Tạo Chi Nhánh'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 2: View Full Details Modal */}
      {viewingBranch && (
        <Modal
          isOpen={!!viewingBranch}
          onClose={() => setViewingBranch(null)}
          title={`Chi Tiết Chi Nhánh #${viewingBranch.id}`}
          subtitle={viewingBranch.name}
          icon={<Building2 size={22} />}
          maxWidth="600px"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Large Image Banner */}
            {viewingBranch.image && (
              <div style={{ width: '100%', height: '180px', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                <img
                  src={viewingBranch.image}
                  alt={viewingBranch.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div style={{ background: '#f8fafc', padding: '0.85rem', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Trạng Thái</span>
                <div style={{ marginTop: '0.25rem', fontWeight: 700, color: getStatusBadge(viewingBranch.status).color }}>
                  {getStatusBadge(viewingBranch.status).label}
                </div>
              </div>

              <div style={{ background: '#f8fafc', padding: '0.85rem', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Mã Số Thuế</span>
                <div style={{ marginTop: '0.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {viewingBranch.taxCode || 'Chưa cập nhật'}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem', fontSize: '0.9rem' }}>
                <MapPin size={18} style={{ color: 'var(--accent-color)', flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Địa chỉ:</div>
                  <div style={{ fontWeight: 500 }}>{viewingBranch.address}</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', fontSize: '0.9rem' }}>
                <Phone size={18} style={{ color: 'var(--accent-color)', flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Số điện thoại:</div>
                  <div style={{ fontWeight: 500 }}>{viewingBranch.phone}</div>
                </div>
              </div>

              {viewingBranch.email && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', fontSize: '0.9rem' }}>
                  <Mail size={18} style={{ color: 'var(--accent-color)', flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Email:</div>
                    <div style={{ fontWeight: 500 }}>{viewingBranch.email}</div>
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', fontSize: '0.9rem' }}>
                <Clock size={18} style={{ color: 'var(--accent-color)', flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Giờ phục vụ:</div>
                  <div style={{ fontWeight: 500 }}>{formatHours(viewingBranch)}</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', fontSize: '0.9rem' }}>
                <Utensils size={18} style={{ color: 'var(--accent-color)', flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Sức chứa:</div>
                  <div style={{ fontWeight: 500 }}>{viewingBranch.totalTables || 20} bàn ăn</div>
                </div>
              </div>
            </div>

            {/* Audit info */}
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              <div>Ngày khởi tạo: {formatDate(viewingBranch.createdAt)}</div>
              <div>Cập nhật gần nhất: {formatDate(viewingBranch.updatedAt)}</div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
              <button
                type="button"
                className="btn-secondary"
                style={{
                  width: '42px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 0,
                  color: '#ff4d4d',
                  borderColor: 'rgba(255, 77, 77, 0.3)'
                }}
                onClick={() => {
                  const b = viewingBranch;
                  setViewingBranch(null);
                  handleDelete(b);
                }}
                title="Xóa chi nhánh này"
              >
                <Trash2 size={16} />
              </button>
              <button
                className="btn-secondary"
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => setViewingBranch(null)}
              >
                Đóng
              </button>
              <button
                className="btn-primary"
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => {
                  const b = viewingBranch;
                  setViewingBranch(null);
                  openEditModal(b);
                }}
              >
                <Edit2 size={16} />
                <span>Chỉnh Sửa</span>
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* MODAL: XÁC NHẬN XÓA CHI NHÁNH */}
      {deletingBranch && (
        <Modal
          isOpen={!!deletingBranch}
          onClose={() => {
            if (!deleting) setDeletingBranch(null);
          }}
          title="Xác nhận xóa chi nhánh"
          subtitle="Hành động này sẽ xóa dữ liệu chi nhánh khỏi hệ thống"
          icon={<AlertTriangle size={22} color="#ff4d4d" />}
          maxWidth="480px"
          backdropCloseMode="singleClick"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Warning banner */}
            <div
              style={{
                display: 'flex',
                gap: '1rem',
                padding: '1.1rem',
                borderRadius: '12px',
                background: 'rgba(255, 77, 77, 0.08)',
                border: '1px solid rgba(255, 77, 77, 0.25)',
                alignItems: 'flex-start'
              }}
            >
              <div
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '10px',
                  background: 'rgba(255, 77, 77, 0.16)',
                  color: '#ff4d4d',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                <Trash2 size={22} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#ff6b6b', marginBottom: '0.35rem' }}>
                  Cảnh báo: Hành động không thể hoàn tác
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Bạn có chắc chắn muốn xóa chi nhánh <strong style={{ color: 'var(--text-primary)' }}>"{deletingBranch.name}"</strong>? Toàn bộ thiết lập khu vực, bàn và dữ liệu vận hành liên quan tại chi nhánh này có thể bị ảnh hưởng.
                </div>
              </div>
            </div>

            {/* Chi tiết chi nhánh chuẩn bị xóa */}
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid var(--border-color)',
                borderRadius: '10px',
                padding: '1rem 1.15rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.65rem',
                fontSize: '0.85rem'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-muted)' }}>Mã chi nhánh:</span>
                <span
                  style={{
                    fontFamily: 'monospace',
                    fontWeight: 700,
                    color: 'var(--accent-color)',
                    background: 'rgba(30, 144, 255, 0.1)',
                    padding: '2px 8px',
                    borderRadius: '4px'
                  }}
                >
                  {deletingBranch.code || `#${deletingBranch.id}`}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-muted)' }}>Tên chi nhánh:</span>
                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{deletingBranch.name}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <span style={{ color: 'var(--text-muted)', flexShrink: 0 }}>Địa chỉ:</span>
                <span style={{ color: 'var(--text-secondary)', textAlign: 'right', maxWidth: '65%' }}>
                  {deletingBranch.address}
                </span>
              </div>
              {deletingBranch.phone && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Số điện thoại:</span>
                  <span style={{ color: 'var(--text-secondary)' }}>{deletingBranch.phone}</span>
                </div>
              )}
              {deletingBranch.managerName && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Quản lý:</span>
                  <span style={{ color: 'var(--text-secondary)' }}>{deletingBranch.managerName}</span>
                </div>
              )}
            </div>

            {/* Action buttons */}
            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => setDeletingBranch(null)}
                disabled={deleting}
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  padding: '0.7rem 1.25rem',
                  borderRadius: '8px',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  color: '#ffffff',
                  background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                  border: '1px solid rgba(255, 77, 77, 0.4)',
                  boxShadow: '0 4px 14px rgba(239, 68, 68, 0.35)',
                  cursor: deleting ? 'not-allowed' : 'pointer',
                  opacity: deleting ? 0.75 : 1,
                  transition: 'all 0.2s'
                }}
                onClick={handleExecuteDelete}
                disabled={deleting}
              >
                {deleting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Đang xóa...</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={16} />
                    <span>Xác nhận xóa</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
