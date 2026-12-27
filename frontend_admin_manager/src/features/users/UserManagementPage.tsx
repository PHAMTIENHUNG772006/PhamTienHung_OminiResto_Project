import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createUserApi,
  fetchUsersApi,
  resetUserPasswordApi,
  updateUserApi,
  updateUserStatusApi
} from '@/api/user.api';
import { useAuth } from '@/hooks/useAuth';
import { useBranch } from '@/hooks/useBranch';
import { toast } from '@/stores/toastStore';
import { extractErrorMessage, extractValidationErrors } from '@/utils/errorHelpers';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { EmptyState, LoadingState } from '@/components/ui/StateViews';
import { Modal } from '@/components/common/Modal';
import {
  getManagedRoleMeta,
  MANAGED_ROLE_OPTIONS,
  ManagedUser,
  ManagedUserRole
} from '@/types/user.types';
import {
  Users,
  UserPlus,
  UserCheck,
  UserX,
  ShieldCheck,
  Search,
  RefreshCw,
  Edit2,
  KeyRound,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Building2,
  Phone
} from 'lucide-react';

interface UserFormState {
  fullName: string;
  username: string;
  password: string;
  phoneNumber: string;
  role: ManagedUserRole;
  branchId: string;
  pinCode: string;
  isActive: boolean;
}

const DEFAULT_FORM_STATE: UserFormState = {
  fullName: '',
  username: '',
  password: '',
  phoneNumber: '',
  role: 'WAITER',
  branchId: '1',
  pinCode: '',
  isActive: true
};

export const UserManagementPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const { branches } = useBranch(true);
  const queryClient = useQueryClient();

  const {
    data: users = [],
    isLoading: loading,
    isFetching: refreshing,
    refetch
  } = useQuery<ManagedUser[]>({
    queryKey: ['admin-users'],
    queryFn: async () => {
      try {
        const res = await fetchUsersApi();
        return res.success && Array.isArray(res.data) ? res.data : [];
      } catch (err: unknown) {
        toast.error('Không thể tải danh sách người dùng', extractErrorMessage(err));
        throw err;
      }
    }
  });

  // Filter states
  const [searchKeyword, setSearchKeyword] = useState('');
  const [roleFilter, setRoleFilter] = useState<ManagedUserRole | ''>('');
  const [branchFilter, setBranchFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'' | 'true' | 'false'>('');

  // Create / Edit modal state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [formState, setFormState] = useState<UserFormState>(DEFAULT_FORM_STATE);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Reset password modal state
  const [resetTarget, setResetTarget] = useState<ManagedUser | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetting, setResetting] = useState(false);

  // Toggle status busy tracker
  const [togglingUserId, setTogglingUserId] = useState<number | null>(null);

  const filteredUsers = useMemo(() => {
    const keyword = searchKeyword.trim().toLowerCase();
    return users.filter((item) => {
      const normalizedRole = item.role.toUpperCase() === 'KITCHEN' ? 'CHEF' : item.role.toUpperCase();
      if (roleFilter && normalizedRole !== roleFilter) return false;
      if (branchFilter && String(item.branchId ?? '') !== branchFilter) return false;
      if (statusFilter === 'true' && !item.isActive) return false;
      if (statusFilter === 'false' && item.isActive) return false;
      if (!keyword) return true;

      return (
        item.fullName.toLowerCase().includes(keyword) ||
        item.username.toLowerCase().includes(keyword) ||
        (item.phoneNumber || '').toLowerCase().includes(keyword)
      );
    });
  }, [users, searchKeyword, roleFilter, branchFilter, statusFilter]);

  const summary = useMemo(() => {
    const activeCount = users.filter((u) => u.isActive).length;
    const inactiveCount = users.length - activeCount;
    const managementCount = users.filter((u) => {
      const role = u.role.toUpperCase();
      return role === 'ADMIN' || role === 'MANAGER' || role === 'STORE_MANAGER';
    }).length;
    return {
      total: users.length,
      activeCount,
      inactiveCount,
      managementCount,
      staffCount: users.length - managementCount
    };
  }, [users]);

  const isSelfAccount = (target: ManagedUser): boolean => {
    if (!currentUser) return false;
    const sameId = String(currentUser.id) === String(target.id);
    const sameUsername =
      Boolean(currentUser.username) &&
      currentUser.username?.toLowerCase() === target.username.toLowerCase();
    return sameId || sameUsername;
  };

  const openCreateModal = () => {
    setEditingUser(null);
    setFormState({
      ...DEFAULT_FORM_STATE,
      branchId: branches[0]?.id ? String(branches[0].id) : '1'
    });
    setFieldErrors({});
    setShowPassword(false);
    setIsFormModalOpen(true);
  };

  const openEditModal = (target: ManagedUser) => {
    const normalizedRole = (
      target.role.toUpperCase() === 'KITCHEN' ? 'CHEF' : target.role.toUpperCase()
    ) as ManagedUserRole;
    const isManaged = MANAGED_ROLE_OPTIONS.some((opt) => opt.value === normalizedRole);

    setEditingUser(target);
    setFormState({
      fullName: target.fullName,
      username: target.username,
      password: '',
      phoneNumber: target.phoneNumber || '',
      role: isManaged ? normalizedRole : 'WAITER',
      branchId: target.branchId ? String(target.branchId) : branches[0]?.id ? String(branches[0].id) : '',
      pinCode: '',
      isActive: target.isActive
    });
    setFieldErrors({});
    setIsFormModalOpen(true);
  };

  const handleSaveUser = async (event: React.FormEvent) => {
    event.preventDefault();
    const errors: Record<string, string> = {};

    if (formState.fullName.trim().length < 2) {
      errors.fullName = 'Họ và tên phải có ít nhất 2 ký tự';
    }
    if (!editingUser) {
      if (formState.username.trim().length < 3) {
        errors.username = 'Tên đăng nhập tối thiểu 3 ký tự';
      } else if (!/^[a-zA-Z0-9._@-]+$/.test(formState.username.trim())) {
        errors.username = 'Tên đăng nhập chỉ chứa chữ, số và ký tự . _ @ -';
      }
      if (formState.password.length < 6) {
        errors.password = 'Mật khẩu tối thiểu 6 ký tự';
      }
    }
    if (formState.role !== 'ADMIN' && !formState.branchId) {
      errors.branchId = 'Vui lòng chọn chi nhánh trực thuộc';
    }
    if (formState.phoneNumber.trim() && !/^(0|\+84)[0-9]{9,10}$/.test(formState.phoneNumber.trim())) {
      errors.phoneNumber = 'Số điện thoại không hợp lệ (10-11 chữ số)';
    }
    if (formState.pinCode.trim() && !/^[0-9]{4,6}$/.test(formState.pinCode.trim())) {
      errors.pinCode = 'Mã PIN phải gồm 4 đến 6 chữ số';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});

    try {
      const parsedBranchId = formState.branchId ? Number(formState.branchId) : null;
      const cleanPhone = formState.phoneNumber.trim() || undefined;
      const cleanPin = formState.pinCode.trim() || undefined;

      if (editingUser) {
        const res = await updateUserApi(editingUser.id, {
          branchId: parsedBranchId,
          fullName: formState.fullName.trim(),
          phoneNumber: cleanPhone,
          role: formState.role,
          pinCode: cleanPin,
          isActive: formState.isActive
        });
        if (res.success) {
          toast.success('Cập nhật thành công', `Đã cập nhật tài khoản "${res.data.fullName}".`);
          setIsFormModalOpen(false);
          await queryClient.invalidateQueries({ queryKey: ['admin-users'] });
        }
      } else {
        const res = await createUserApi({
          branchId: parsedBranchId,
          fullName: formState.fullName.trim(),
          username: formState.username.trim(),
          password: formState.password,
          phoneNumber: cleanPhone,
          role: formState.role,
          pinCode: cleanPin,
          isActive: formState.isActive
        });
        if (res.success) {
          toast.success(
            'Thêm người dùng thành công',
            `Tài khoản "${res.data.username}" (${res.data.role}) đã sẵn sàng đăng nhập.`
          );
          setIsFormModalOpen(false);
          await queryClient.invalidateQueries({ queryKey: ['admin-users'] });
        }
      }
    } catch (err: unknown) {
      const validationMap = extractValidationErrors(err);
      if (validationMap) {
        setFieldErrors(validationMap);
        toast.error('Dữ liệu không hợp lệ', 'Vui lòng kiểm tra lại các trường báo lỗi.');
      } else {
        toast.error('Lưu người dùng thất bại', extractErrorMessage(err));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (target: ManagedUser) => {
    if (isSelfAccount(target)) {
      toast.warning('Không thể thao tác', 'Bạn không thể tự khóa tài khoản đang đăng nhập.');
      return;
    }

    const nextActive = !target.isActive;
    const actionText = nextActive ? 'mở khóa' : 'khóa';
    if (!window.confirm(`Xác nhận ${actionText} tài khoản "${target.fullName}" (${target.username})?`)) {
      return;
    }

    setTogglingUserId(target.id);
    try {
      const res = await updateUserStatusApi(target.id, nextActive);
      if (res.success) {
        queryClient.setQueryData<ManagedUser[]>(['admin-users'], (prev) =>
          (prev || []).map((item) => (item.id === target.id ? res.data : item))
        );
        toast.success(
          nextActive ? 'Đã mở khóa tài khoản' : 'Đã khóa tài khoản',
          `Tài khoản ${target.username} đã chuyển sang ${nextActive ? 'Hoạt động' : 'Đã khóa'}.`
        );
      }
    } catch (err: unknown) {
      toast.error('Không thể đổi trạng thái', extractErrorMessage(err));
    } finally {
      setTogglingUserId(null);
    }
  };

  const handleResetPasswordSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!resetTarget) return;

    if (newPassword.length < 6) {
      toast.warning('Mật khẩu quá ngắn', 'Mật khẩu mới phải có tối thiểu 6 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.warning('Mật khẩu không khớp', 'Xác nhận mật khẩu chưa trùng khớp.');
      return;
    }

    setResetting(true);
    try {
      await resetUserPasswordApi(resetTarget.id, newPassword);
      toast.success('Đã đặt lại mật khẩu', `Mật khẩu mới đã được áp dụng cho "${resetTarget.username}".`);
      setResetTarget(null);
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: unknown) {
      toast.error('Đặt lại mật khẩu thất bại', extractErrorMessage(err));
    } finally {
      setResetting(false);
    }
  };

  if (loading) {
    return <LoadingState message="Đang tải danh sách tài khoản hệ thống..." />;
  }

  const activeRoleMeta = getManagedRoleMeta(formState.role);

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <PageHeader
        eyebrow="Admin · Phân quyền & Tài khoản"
        title="Quản Lý Người Dùng"
        subtitle="Thêm tài khoản mới, phân vai trò nội bộ (Admin, Manager, Thu ngân, Phục vụ, Bếp) và gán chi nhánh làm việc."
        icon={<Users size={22} />}
        actions={
          <>
            <button
              type="button"
              className="btn-secondary"
              disabled={refreshing}
              onClick={() => void refetch()}
            >
              <RefreshCw size={15} className={refreshing ? 'spin' : undefined} />
              <span>Làm mới</span>
            </button>
            <button type="button" className="btn-primary" onClick={openCreateModal}>
              <UserPlus size={16} />
              <span>Thêm Người Dùng</span>
            </button>
          </>
        }
      />

      {/* KPI Summary Strip */}
      <div className="bo-kpi-grid">
        <StatCard
          label="Tổng Tài Khoản"
          value={`${summary.total} người dùng`}
          icon={<Users size={20} />}
          tone="blue"
          footnote="Toàn bộ nhân sự & quản trị chuỗi"
        />
        <StatCard
          label="Đang Hoạt Động"
          value={`${summary.activeCount} tài khoản`}
          icon={<UserCheck size={20} />}
          tone="emerald"
          footnote="Được phép đăng nhập hệ thống"
        />
        <StatCard
          label="Đã Khóa / Ngưng"
          value={`${summary.inactiveCount} tài khoản`}
          icon={<UserX size={20} />}
          tone="rose"
          footnote="Bị chặn đăng nhập trên cả 3 FE"
        />
        <StatCard
          label="Cơ Cấu Phân Quyền"
          value={`${summary.managementCount} QL · ${summary.staffCount} NV`}
          icon={<ShieldCheck size={20} />}
          tone="teal"
          footnote="Back-Office vs Staff Terminal"
        />
      </div>

      {/* Filter Bar */}
      <div
        className="bo-card"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(220px, 2fr) repeat(3, minmax(150px, 1fr))',
          gap: '0.85rem',
          alignItems: 'center',
          padding: '1rem 1.25rem'
        }}
      >
        <div style={{ position: 'relative' }}>
          <Search
            size={16}
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)'
            }}
          />
          <input
            type="text"
            className="form-input"
            placeholder="Tìm theo họ tên, username hoặc số điện thoại..."
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            style={{ paddingLeft: '2.4rem' }}
          />
        </div>

        <select
          className="form-input"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as ManagedUserRole | '')}
        >
          <option value="">Tất cả vai trò</option>
          {MANAGED_ROLE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          className="form-input"
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
        >
          <option value="">Tất cả chi nhánh</option>
          {branches.map((branch) => (
            <option key={branch.id} value={String(branch.id)}>
              {branch.name}
            </option>
          ))}
        </select>

        <select
          className="form-input"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as '' | 'true' | 'false')}
        >
          <option value="">Mọi trạng thái</option>
          <option value="true">Đang hoạt động</option>
          <option value="false">Đã khóa</option>
        </select>
      </div>

      {/* Users Table */}
      {filteredUsers.length === 0 ? (
        <EmptyState
          title="Không tìm thấy tài khoản phù hợp"
          description="Thử thay đổi bộ lọc hoặc nhấn Thêm Người Dùng để tạo tài khoản mới."
          action={
            <button type="button" className="btn-primary" onClick={openCreateModal}>
              <UserPlus size={16} />
              <span>Thêm Người Dùng</span>
            </button>
          }
        />
      ) : (
        <div className="bo-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div
            style={{
              padding: '1rem 1.35rem',
              borderBottom: '1px solid var(--border-color)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}
          >
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>
              Danh Sách Tài Khoản ({filteredUsers.length})
            </h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Chỉ tài khoản có trạng thái <strong>Hoạt động</strong> mới đăng nhập được
            </span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="custom-table" style={{ minWidth: '900px' }}>
              <thead>
                <tr>
                  <th>Người Dùng</th>
                  <th>Vai Trò &amp; Cổng Truy Cập</th>
                  <th>Chi Nhánh</th>
                  <th>Liên Hệ</th>
                  <th>Trạng Thái</th>
                  <th style={{ textAlign: 'right' }}>Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((item) => {
                  const roleMeta = getManagedRoleMeta(item.role);
                  const isSelf = isSelfAccount(item);

                  return (
                    <tr key={item.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <div
                            style={{
                              width: '36px',
                              height: '36px',
                              borderRadius: '10px',
                              background: item.isActive ? '#eff6ff' : '#f1f5f9',
                              color: item.isActive ? '#1d4ed8' : '#64748b',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 700,
                              fontSize: '0.9rem',
                              flexShrink: 0
                            }}
                          >
                            {item.fullName.charAt(0).toUpperCase()}
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                              <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                                {item.fullName}
                              </span>
                              {isSelf && (
                                <span className="badge badge-info" style={{ fontSize: '0.66rem', padding: '0.1rem 0.45rem' }}>
                                  Bạn
                                </span>
                              )}
                            </div>
                            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                              @{item.username}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '0.22rem' }}>
                          <span className={`badge ${roleMeta.badgeClass}`}>{item.role}</span>
                          <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                            {roleMeta.portalLabel}
                          </span>
                        </div>
                      </td>

                      <td>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            fontWeight: 500,
                            color: 'var(--text-primary)'
                          }}
                        >
                          <Building2 size={14} style={{ color: 'var(--text-muted)' }} />
                          {item.branchName || 'Hệ Thống Trung Tâm'}
                        </span>
                      </td>

                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.84rem' }}>
                          <Phone size={13} style={{ color: 'var(--text-muted)' }} />
                          {item.phoneNumber || 'Chưa cập nhật'}
                        </span>
                      </td>

                      <td>
                        <span className={`badge ${item.isActive ? 'badge-success' : 'badge-danger'}`}>
                          {item.isActive ? 'Hoạt động' : 'Đã khóa'}
                        </span>
                      </td>

                      <td>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.4rem' }}>
                          <button
                            type="button"
                            className="btn-icon"
                            title="Chỉnh sửa thông tin & vai trò"
                            onClick={() => openEditModal(item)}
                          >
                            <Edit2 size={15} />
                          </button>
                          <button
                            type="button"
                            className="btn-icon"
                            title="Đặt lại mật khẩu"
                            onClick={() => {
                              setResetTarget(item);
                              setNewPassword('');
                              setConfirmPassword('');
                            }}
                          >
                            <KeyRound size={15} />
                          </button>
                          <button
                            type="button"
                            className="btn-icon"
                            disabled={isSelf || togglingUserId === item.id}
                            title={
                              isSelf
                                ? 'Không thể tự khóa tài khoản đang đăng nhập'
                                : item.isActive
                                  ? 'Khóa tài khoản'
                                  : 'Mở khóa tài khoản'
                            }
                            onClick={() => void handleToggleStatus(item)}
                            style={{
                              color: isSelf
                                ? '#cbd5e1'
                                : item.isActive
                                  ? '#be123c'
                                  : '#047857',
                              cursor: isSelf ? 'not-allowed' : 'pointer'
                            }}
                          >
                            {item.isActive ? <Lock size={15} /> : <Unlock size={15} />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit User Modal */}
      <Modal
        isOpen={isFormModalOpen}
        onClose={() => !submitting && setIsFormModalOpen(false)}
        title={editingUser ? `Chỉnh sửa tài khoản @${editingUser.username}` : 'Thêm Người Dùng Mới'}
        subtitle={
          editingUser
            ? 'Cập nhật hồ sơ, vai trò nội bộ và chi nhánh làm việc.'
            : 'Tạo tài khoản và gán vai trò trực tiếp vào hệ thống OmniResto.'
        }
        icon={<UserPlus size={20} />}
        maxWidth="620px"
      >
        <form onSubmit={(e) => void handleSaveUser(e)} noValidate>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.9rem' }}>
            <div className="form-group">
              <label className="form-label">Họ và tên *</label>
              <input
                type="text"
                className="form-input"
                placeholder="Ví dụ: Trần Minh Quân"
                value={formState.fullName}
                onChange={(e) => setFormState((prev) => ({ ...prev, fullName: e.target.value }))}
              />
              {fieldErrors.fullName && (
                <span style={{ fontSize: '0.76rem', color: '#be123c' }}>{fieldErrors.fullName}</span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Tên đăng nhập (Username) *</label>
              <input
                type="text"
                className="form-input"
                placeholder="Ví dụ: waiter_hd01"
                disabled={Boolean(editingUser)}
                value={formState.username}
                onChange={(e) => setFormState((prev) => ({ ...prev, username: e.target.value }))}
                style={editingUser ? { background: '#f1f5f9', cursor: 'not-allowed' } : undefined}
              />
              {fieldErrors.username && (
                <span style={{ fontSize: '0.76rem', color: '#be123c' }}>{fieldErrors.username}</span>
              )}
            </div>
          </div>

          {!editingUser && (
            <div className="form-group">
              <label className="form-label">Mật khẩu khởi tạo *</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Tối thiểu 6 ký tự"
                  value={formState.password}
                  onChange={(e) => setFormState((prev) => ({ ...prev, password: e.target.value }))}
                  style={{ paddingRight: '2.6rem' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer'
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {fieldErrors.password && (
                <span style={{ fontSize: '0.76rem', color: '#be123c' }}>{fieldErrors.password}</span>
              )}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.9rem' }}>
            <div className="form-group">
              <label className="form-label">Vai trò hệ thống *</label>
              <select
                className="form-input"
                value={formState.role}
                disabled={Boolean(editingUser && isSelfAccount(editingUser))}
                onChange={(e) => setFormState((prev) => ({ ...prev, role: e.target.value as ManagedUserRole }))}
              >
                {MANAGED_ROLE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {fieldErrors.role && (
                <span style={{ fontSize: '0.76rem', color: '#be123c' }}>{fieldErrors.role}</span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">
                Chi nhánh trực thuộc {formState.role === 'ADMIN' ? '(Tùy chọn)' : '*'}
              </label>
              <select
                className="form-input"
                value={formState.branchId}
                onChange={(e) => setFormState((prev) => ({ ...prev, branchId: e.target.value }))}
              >
                {formState.role === 'ADMIN' && <option value="">Toàn chuỗi (Hệ thống trung tâm)</option>}
                {branches.map((branch) => (
                  <option key={branch.id} value={String(branch.id)}>
                    {branch.name}
                  </option>
                ))}
              </select>
              {fieldErrors.branchId && (
                <span style={{ fontSize: '0.76rem', color: '#be123c' }}>{fieldErrors.branchId}</span>
              )}
            </div>
          </div>

          {/* Role Scope Preview Banner */}
          <div
            style={{
              background: '#f8fafc',
              border: '1px solid var(--border-color)',
              borderRadius: '10px',
              padding: '0.75rem 0.95rem',
              marginBottom: '1.15rem',
              fontSize: '0.82rem'
            }}
          >
            <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.2rem' }}>
              Cổng đăng nhập áp dụng: <span style={{ color: 'var(--accent-color)' }}>{activeRoleMeta.portalLabel}</span>
            </div>
            <div style={{ color: 'var(--text-secondary)' }}>{activeRoleMeta.description}</div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.9rem' }}>
            <div className="form-group">
              <label className="form-label">Số điện thoại</label>
              <input
                type="text"
                className="form-input"
                placeholder="0912345678"
                value={formState.phoneNumber}
                onChange={(e) => setFormState((prev) => ({ ...prev, phoneNumber: e.target.value }))}
              />
              {fieldErrors.phoneNumber && (
                <span style={{ fontSize: '0.76rem', color: '#be123c' }}>{fieldErrors.phoneNumber}</span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">
                Mã PIN POS/KDS {editingUser ? '(Bỏ trống nếu giữ cũ)' : '(4–6 số, tùy chọn)'}
              </label>
              <input
                type="text"
                className="form-input"
                placeholder="1234"
                maxLength={6}
                value={formState.pinCode}
                onChange={(e) => setFormState((prev) => ({ ...prev, pinCode: e.target.value }))}
              />
              {fieldErrors.pinCode && (
                <span style={{ fontSize: '0.76rem', color: '#be123c' }}>{fieldErrors.pinCode}</span>
              )}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0.75rem 0.95rem',
              borderRadius: '10px',
              background: '#f8fafc',
              border: '1px solid var(--border-color)',
              marginBottom: '1.35rem'
            }}
          >
            <div>
              <div style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                Trạng thái kích hoạt tài khoản
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                Cho phép người dùng này đăng nhập ngay sau khi lưu
              </div>
            </div>
            <input
              type="checkbox"
              checked={formState.isActive}
              disabled={Boolean(editingUser && isSelfAccount(editingUser))}
              onChange={(e) => setFormState((prev) => ({ ...prev, isActive: e.target.checked }))}
              style={{ width: '18px', height: '18px', cursor: 'pointer' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
            <button
              type="button"
              className="btn-secondary"
              disabled={submitting}
              onClick={() => setIsFormModalOpen(false)}
            >
              Hủy
            </button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Đang lưu...' : editingUser ? 'Lưu thay đổi' : 'Tạo tài khoản'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        isOpen={Boolean(resetTarget)}
        onClose={() => !resetting && setResetTarget(null)}
        title="Đặt Lại Mật Khẩu"
        subtitle={resetTarget ? `Cấp mật khẩu mới cho ${resetTarget.fullName} (@${resetTarget.username})` : ''}
        icon={<KeyRound size={20} />}
        maxWidth="460px"
      >
        <form onSubmit={(e) => void handleResetPasswordSubmit(e)} noValidate>
          <div className="form-group">
            <label className="form-label">Mật khẩu mới *</label>
            <input
              type="password"
              className="form-input"
              placeholder="Tối thiểu 6 ký tự"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Xác nhận mật khẩu mới *</label>
            <input
              type="password"
              className="form-input"
              placeholder="Nhập lại mật khẩu mới"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1.25rem' }}>
            <button
              type="button"
              className="btn-secondary"
              disabled={resetting}
              onClick={() => setResetTarget(null)}
            >
              Hủy
            </button>
            <button type="submit" className="btn-primary" disabled={resetting}>
              {resetting ? 'Đang cập nhật...' : 'Xác nhận đổi mật khẩu'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
