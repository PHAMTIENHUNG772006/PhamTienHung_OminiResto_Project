import React, { useState, useEffect, useMemo } from 'react';
import {
  fetchAttendanceApi,
  checkInEmployeeApi,
  checkOutEmployeeApi,
  checkInApi,
  AttendanceRecord
} from '../../api/hrm.api';
import { useBranch } from '../../hooks/useBranch';
import { toast } from '../../stores/toastStore';
import { Modal } from '../../components/common/Modal';
import {
  UserCheck,
  Clock,
  LogIn,
  LogOut,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Camera,
  QrCode,
  Calendar,
  Users,
  ShieldCheck,
  Check,
  XCircle,
  Sparkles,
  Info
} from 'lucide-react';

interface ManualModalState {
  isOpen: boolean;
  type: 'in' | 'out';
  employee: AttendanceRecord | null;
  time: string;
  notes: string;
}

interface SmartModalState {
  isOpen: boolean;
  method: 'face' | 'qr';
  selectedEmployeeId: string;
  isScanning: boolean;
}

export const AttendancePage: React.FC = () => {
  const { currentBranchId, branches } = useBranch();
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Current real-time clock
  const [currentTime, setCurrentTime] = useState<string>(
    new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
  );

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Ontime' | 'Late' | 'Pending' | 'Absent'>('ALL');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');

  // Manual Check-in/out Modal state
  const [manualModal, setManualModal] = useState<ManualModalState>({
    isOpen: false,
    type: 'in',
    employee: null,
    time: '',
    notes: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Smart Check-in Modal (Face ID / QR)
  const [smartModal, setSmartModal] = useState<SmartModalState>({
    isOpen: false,
    method: 'face',
    selectedEmployeeId: '',
    isScanning: false
  });

  // Current branch name
  const currentBranch = useBranchName(currentBranchId, branches);

  // Live ticking clock
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(
        new Date().toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false
        })
      );
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const loadAttendance = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    try {
      const res = await fetchAttendanceApi(currentBranchId);
      if (res.success && Array.isArray(res.data)) {
        setRecords(res.data);
      }
    } catch {
      toast.error('Lỗi tải dữ liệu', 'Không thể kết nối đến máy chủ chấm công.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAttendance();
  }, [currentBranchId]);

  // Extract roles for filter
  const uniqueRoles = useMemo(() => {
    const roles = new Set<string>();
    records.forEach((r) => {
      if (r.role) roles.add(r.role);
    });
    return Array.from(roles);
  }, [records]);

  // Statistics calculation
  const totalEmployees = records.length;
  const ontimeCount = records.filter((r) => r.status === 'Ontime').length;
  const lateCount = records.filter((r) => r.status === 'Late').length;
  const pendingCount = records.filter((r) => r.status === 'Pending' || (!r.checkIn && r.status !== 'Absent')).length;
  const absentCount = records.filter((r) => r.status === 'Absent').length;

  const ontimePercent = totalEmployees > 0 ? Math.round((ontimeCount / totalEmployees) * 100) : 0;
  const latePercent = totalEmployees > 0 ? Math.round((lateCount / totalEmployees) * 100) : 0;
  const pendingPercent = totalEmployees > 0 ? Math.round((pendingCount / totalEmployees) * 100) : 0;

  // Filtered records
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      const matchSearch =
        !searchTerm.trim() ||
        r.employeeName.toLowerCase().includes(searchTerm.toLowerCase().trim()) ||
        r.employeeId.toLowerCase().includes(searchTerm.toLowerCase().trim()) ||
        r.role.toLowerCase().includes(searchTerm.toLowerCase().trim());

      const matchStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'Pending' ? !r.checkIn && r.status !== 'Absent' : r.status === statusFilter);

      const matchRole = roleFilter === 'ALL' || r.role === roleFilter;

      return matchSearch && matchStatus && matchRole;
    });
  }, [records, searchTerm, statusFilter, roleFilter]);

  // Handle open manual modal
  const handleOpenManual = (employee: AttendanceRecord, type: 'in' | 'out') => {
    const nowHHMM = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false });
    setManualModal({
      isOpen: true,
      type,
      employee,
      time: nowHHMM,
      notes: ''
    });
  };

  const handleConfirmManualTime = async () => {
    if (!manualModal.employee) return;
    if (!/^[0-9]{2}:[0-9]{2}$/.test(manualModal.time)) {
      toast.warning('Sai định dạng', 'Vui lòng nhập định dạng giờ hợp lệ (HH:MM), ví dụ: 08:30');
      return;
    }

    setIsSubmitting(true);
    try {
      if (manualModal.type === 'in') {
        const res = await checkInEmployeeApi(currentBranchId, manualModal.employee.employeeId, manualModal.time);
        if (res.success) {
          setRecords(res.data);
          toast.success(
            'Điểm danh thành công',
            `Đã ghi nhận nhân viên ${manualModal.employee.employeeName} vào ca lúc ${manualModal.time}.`
          );
        }
      } else {
        const res = await checkOutEmployeeApi(currentBranchId, manualModal.employee.employeeId, manualModal.time);
        if (res.success) {
          setRecords(res.data);
          toast.success(
            'Tan ca thành công',
            `Đã ghi nhận nhân viên ${manualModal.employee.employeeName} ra ca lúc ${manualModal.time}.`
          );
        }
      }
      setManualModal((prev) => ({ ...prev, isOpen: false }));
    } catch {
      toast.error('Lỗi điểm danh', 'Không thể hoàn tất thao tác chấm công.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Smart Modal Scan
  const handleOpenSmartCheckIn = () => {
    setSmartModal({
      isOpen: true,
      method: 'face',
      selectedEmployeeId: records.length > 0 ? records[0].employeeId : '',
      isScanning: false
    });
  };

  const handleTriggerSmartScan = async () => {
    if (!smartModal.selectedEmployeeId) {
      toast.warning('Chọn nhân viên', 'Vui lòng chọn nhân sự cần xác thực.');
      return;
    }

    setSmartModal((prev) => ({ ...prev, isScanning: true }));

    setTimeout(async () => {
      try {
        const res = await checkInApi(smartModal.selectedEmployeeId, smartModal.method);
        if (res.success) {
          toast.success(
            smartModal.method === 'face' ? 'Xác thực Face ID thành công' : 'Quét mã QR thành công',
            'Nhân viên đã được xác thực danh tính và ghi nhận giờ vào ca.'
          );
          setSmartModal((prev) => ({ ...prev, isOpen: false, isScanning: false }));
          loadAttendance(true);
        }
      } catch {
        toast.error('Xác thực thất bại', 'Hệ thống AI không nhận diện được danh tính. Vui lòng thử lại.');
        setSmartModal((prev) => ({ ...prev, isScanning: false }));
      }
    }, 1200);
  };

  // Helper calculate worked duration
  const getWorkDuration = (checkIn: string | null, checkOut: string | null) => {
    if (!checkIn) return '--';
    if (!checkOut) return 'Đang trực ca';
    const [hIn, mIn] = checkIn.split(':').map(Number);
    const [hOut, mOut] = checkOut.split(':').map(Number);
    let totalMinutes = hOut * 60 + mOut - (hIn * 60 + mIn);
    if (totalMinutes < 0) totalMinutes += 24 * 60; // Crosses midnight
    const hours = (totalMinutes / 60).toFixed(1);
    return `${hours} giờ`;
  };

  // Loading skeleton state
  if (loading) {
    return (
      <div
        className="page-container"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '65vh',
          gap: '1rem'
        }}
      >
        <div
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '50%',
            border: '3px solid rgba(30, 144, 255, 0.2)',
            borderTopColor: 'var(--accent-color)',
            animation: 'spin 0.8s linear infinite'
          }}
        />
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
        <div style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
          Đang đồng bộ dữ liệu chấm công nhân viên...
        </div>
      </div>
    );
  }

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* 1. Header Section - Consistent with HRM and OmniResto Design System */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '1.25rem'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.4rem' }}>
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.8px',
                color: 'var(--accent-color)',
                background: 'rgba(30, 144, 255, 0.1)',
                padding: '0.2rem 0.6rem',
                borderRadius: '6px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem'
              }}
            >
              <ShieldCheck size={12} />
              HRM & Chấm Công
            </span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>• Chi nhánh: {currentBranch}</span>
          </div>

          <h1
            style={{
              fontSize: '2rem',
              fontWeight: 800,
              margin: 0,
              color: 'var(--text-primary)',
              letterSpacing: '-0.5px'
            }}
          >
            Chấm Công Nhân Viên
          </h1>
          <p style={{ color: 'var(--text-secondary)', margin: '0.35rem 0 0 0', fontSize: '0.95rem' }}>
            Theo dõi thời gian ra/vào ca, kiểm soát tình trạng đi trễ và xác thực chấm công nhân sự theo chi nhánh.
          </p>
        </div>

        {/* Live Digital Clock & Action Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          {/* Digital Clock Badge */}
          <div
            style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              borderRadius: '12px',
              padding: '0.5rem 1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              boxShadow: '0 4px 12px rgba(30, 144, 255, 0.04)'
            }}
          >
            <div
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: '#4caf50',
                boxShadow: '0 0 8px #4caf50'
              }}
            />
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
                Giờ Trực Tuyến
              </span>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem' }}>
                <span style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'monospace' }}>
                  {currentTime}
                </span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                  ({new Date().toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit' })})
                </span>
              </div>
            </div>
          </div>

          {/* Refresh Button */}
          <button
            onClick={() => loadAttendance(true)}
            disabled={refreshing}
            className="btn-secondary"
            style={{ padding: '0.65rem 0.9rem', borderRadius: '10px' }}
            title="Làm mới bảng chấm công"
          >
            <RefreshCw size={16} className={refreshing ? 'spin-icon' : ''} />
            <span style={{ fontSize: '0.85rem' }}>{refreshing ? 'Đang tải...' : 'Làm Mới'}</span>
          </button>

          {/* Smart Scan Face / QR Button */}
          <button
            onClick={handleOpenSmartCheckIn}
            className="btn-primary"
            style={{ padding: '0.65rem 1.15rem', borderRadius: '10px' }}
          >
            <Camera size={16} />
            <span>Quét Face ID / QR</span>
          </button>
        </div>
      </div>

      {/* 2. KPI Metrics Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1.25rem'
        }}
      >
        {/* Metric 1: Total Employees */}
        <div
          className="glass-card"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            padding: '1.25rem 1.5rem',
            borderLeft: '4px solid var(--accent-color)'
          }}
        >
          <div
            style={{
              background: 'rgba(30, 144, 255, 0.12)',
              color: 'var(--accent-color)',
              padding: '0.85rem',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Users size={24} />
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.5px' }}>
              Tổng Ca Trực Hôm Nay
            </span>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem', marginTop: '0.2rem' }}>
              <h3 style={{ fontSize: '1.6rem', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                {totalEmployees}
              </h3>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>nhân sự</span>
            </div>
          </div>
        </div>

        {/* Metric 2: Ontime */}
        <div
          className="glass-card"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            padding: '1.25rem 1.5rem',
            borderLeft: '4px solid #4caf50'
          }}
        >
          <div
            style={{
              background: 'rgba(76, 175, 80, 0.12)',
              color: '#4caf50',
              padding: '0.85rem',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <CheckCircle2 size={24} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.5px' }}>
                Đúng Giờ
              </span>
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  color: '#2e7d32',
                  background: 'rgba(76, 175, 80, 0.15)',
                  padding: '0.15rem 0.4rem',
                  borderRadius: '4px'
                }}
              >
                {ontimePercent}%
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem', marginTop: '0.2rem' }}>
              <h3 style={{ fontSize: '1.6rem', fontWeight: 800, margin: 0, color: '#4caf50' }}>
                {ontimeCount}
              </h3>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>đúng ca</span>
            </div>
          </div>
        </div>

        {/* Metric 3: Late */}
        <div
          className="glass-card"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            padding: '1.25rem 1.5rem',
            borderLeft: '4px solid #ff9800'
          }}
        >
          <div
            style={{
              background: 'rgba(255, 152, 0, 0.12)',
              color: '#ff9800',
              padding: '0.85rem',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <AlertTriangle size={24} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.5px' }}>
                Đi Muộn
              </span>
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  color: '#ef6c00',
                  background: 'rgba(255, 152, 0, 0.15)',
                  padding: '0.15rem 0.4rem',
                  borderRadius: '4px'
                }}
              >
                {latePercent}%
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem', marginTop: '0.2rem' }}>
              <h3 style={{ fontSize: '1.6rem', fontWeight: 800, margin: 0, color: '#ff9800' }}>
                {lateCount}
              </h3>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>vi phạm</span>
            </div>
          </div>
        </div>

        {/* Metric 4: Pending / Absent */}
        <div
          className="glass-card"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            padding: '1.25rem 1.5rem',
            borderLeft: '4px solid #64748b'
          }}
        >
          <div
            style={{
              background: 'rgba(100, 116, 139, 0.12)',
              color: '#64748b',
              padding: '0.85rem',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Clock size={24} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.5px' }}>
                Chưa Vào Ca / Vắng
              </span>
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  color: '#64748b',
                  background: 'rgba(100, 116, 139, 0.15)',
                  padding: '0.15rem 0.4rem',
                  borderRadius: '4px'
                }}
              >
                {pendingPercent}%
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem', marginTop: '0.2rem' }}>
              <h3 style={{ fontSize: '1.6rem', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                {pendingCount + absentCount}
              </h3>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>chờ xác nhận</span>
            </div>
          </div>
        </div>
      </div>

      {/* Progress Attendance Bar */}
      <div
        className="glass-card"
        style={{
          padding: '1rem 1.5rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.6rem'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem' }}>
          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Tỷ Lệ Chuyên Cần Trong Ngày</span>
          <div style={{ display: 'flex', gap: '1rem', color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#4caf50' }} /> Đúng Giờ: {ontimePercent}%
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#ff9800' }} /> Đi Muộn: {latePercent}%
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#cbd5e1' }} /> Chưa Vào: {pendingPercent}%
            </span>
          </div>
        </div>

        {/* Multi-segmented Progress Bar */}
        <div
          style={{
            height: '8px',
            width: '100%',
            background: 'var(--border-color)',
            borderRadius: '999px',
            overflow: 'hidden',
            display: 'flex'
          }}
        >
          <div
            style={{
              width: `${ontimePercent}%`,
              background: '#4caf50',
              transition: 'width 0.4s ease'
            }}
            title={`Đúng giờ: ${ontimePercent}%`}
          />
          <div
            style={{
              width: `${latePercent}%`,
              background: '#ff9800',
              transition: 'width 0.4s ease'
            }}
            title={`Đi muộn: ${latePercent}%`}
          />
          <div
            style={{
              width: `${pendingPercent}%`,
              background: '#94a3b8',
              transition: 'width 0.4s ease'
            }}
            title={`Chưa vào: ${pendingPercent}%`}
          />
        </div>
      </div>

      {/* 3. Search & Filter Bar */}
      <div
        className="glass-card"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          padding: '1rem 1.25rem'
        }}
      >
        {/* Search Input */}
        <div
          style={{
            flex: '1 1 260px',
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            padding: '0.55rem 0.85rem',
            borderRadius: '10px'
          }}
        >
          <Search size={18} style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder="Tìm theo tên nhân viên, mã hoặc vị trí..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              border: 'none',
              outline: 'none',
              background: 'transparent',
              color: 'var(--text-primary)',
              width: '100%',
              fontSize: '0.9rem'
            }}
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                fontSize: '0.8rem'
              }}
            >
              ✕
            </button>
          )}
        </div>

        {/* Filter Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          {/* Status Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Filter size={15} style={{ color: 'var(--text-muted)' }} />
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Trạng thái:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'Ontime' | 'Late' | 'Pending' | 'Absent')}
              style={{
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                padding: '0.45rem 0.75rem',
                fontSize: '0.85rem',
                color: 'var(--text-primary)',
                cursor: 'pointer',
                outline: 'none'
              }}
            >
              <option value="ALL">Tất cả ({records.length})</option>
              <option value="Ontime">Đúng Giờ ({ontimeCount})</option>
              <option value="Late">Đi Muộn ({lateCount})</option>
              <option value="Pending">Chưa Vào Ca ({pendingCount})</option>
              <option value="Absent">Vắng Mặt ({absentCount})</option>
            </select>
          </div>

          {/* Role Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Vai trò:</span>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              style={{
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                padding: '0.45rem 0.75rem',
                fontSize: '0.85rem',
                color: 'var(--text-primary)',
                cursor: 'pointer',
                outline: 'none'
              }}
            >
              <option value="ALL">Tất cả chức vụ</option>
              {uniqueRoles.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>

          {/* Reset button if filtered */}
          {(searchTerm || statusFilter !== 'ALL' || roleFilter !== 'ALL') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('ALL');
                setRoleFilter('ALL');
              }}
              style={{
                background: 'rgba(255, 77, 77, 0.08)',
                border: '1px solid rgba(255, 77, 77, 0.2)',
                color: '#ff4d4d',
                borderRadius: '8px',
                padding: '0.45rem 0.75rem',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Xóa Lọc
            </button>
          )}
        </div>
      </div>

      {/* 4. Main Attendance Roster Table */}
      <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="custom-table" style={{ minWidth: '850px', margin: 0 }}>
            <thead>
              <tr>
                <th style={{ width: '240px', paddingLeft: '1.5rem' }}>Nhân Viên</th>
                <th style={{ width: '130px' }}>Chức Vụ</th>
                <th style={{ width: '120px' }}>Vào Ca</th>
                <th style={{ width: '120px' }}>Ra Ca</th>
                <th style={{ width: '130px' }}>Thời Lượng</th>
                <th style={{ width: '140px' }}>Tình Trạng</th>
                <th style={{ textAlign: 'right', paddingRight: '1.5rem', width: '200px' }}>Thao Tác Điểm Danh</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '3.5rem 1rem' }}>
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.75rem'
                      }}
                    >
                      <div
                        style={{
                          background: 'rgba(30, 144, 255, 0.08)',
                          color: 'var(--accent-color)',
                          padding: '1rem',
                          borderRadius: '50%'
                        }}
                      >
                        <UserCheck size={32} />
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-primary)' }}>
                        Không tìm thấy nhân viên phù hợp
                      </div>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: 0, maxWidth: '350px' }}>
                        Thử điều chỉnh từ khóa tìm kiếm hoặc bỏ bộ lọc trạng thái để xem danh sách nhân sự trong ngày.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredRecords.map((r) => {
                  const isCheckedIn = !!r.checkIn;
                  const isCheckedOut = !!r.checkOut;
                  const duration = getWorkDuration(r.checkIn, r.checkOut);

                  return (
                    <tr key={r.id}>
                      {/* Employee Info */}
                      <td style={{ paddingLeft: '1.5rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                          <div
                            style={{
                              width: '38px',
                              height: '38px',
                              borderRadius: '10px',
                              background: 'linear-gradient(135deg, rgba(30, 144, 255, 0.15), rgba(0, 115, 230, 0.25))',
                              color: 'var(--accent-color)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 700,
                              fontSize: '0.9rem',
                              border: '1px solid rgba(30, 144, 255, 0.2)'
                            }}
                          >
                            {r.employeeName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.95rem' }}>
                              {r.employeeName}
                            </div>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>ID: {r.employeeId}</span>
                          </div>
                        </div>
                      </td>

                      {/* Role */}
                      <td>
                        <span
                          style={{
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            color: 'var(--accent-color)',
                            background: 'rgba(30, 144, 255, 0.08)',
                            padding: '0.2rem 0.55rem',
                            borderRadius: '6px'
                          }}
                        >
                          {r.role}
                        </span>
                      </td>

                      {/* Check-in time */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <span
                            style={{
                              fontWeight: 600,
                              fontSize: '0.9rem',
                              color: isCheckedIn ? 'var(--text-primary)' : 'var(--text-muted)',
                              fontFamily: 'monospace'
                            }}
                          >
                            {r.checkIn || '--:--'}
                          </span>
                          {isCheckedIn && (
                            <span
                              style={{
                                color: r.status === 'Late' ? '#ff9800' : '#4caf50',
                                display: 'flex',
                                alignItems: 'center'
                              }}
                              title={r.status === 'Late' ? 'Vào ca muộn' : 'Vào ca đúng giờ'}
                            >
                              <Check size={14} />
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Check-out time */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <span
                            style={{
                              fontWeight: 600,
                              fontSize: '0.9rem',
                              color: isCheckedOut ? 'var(--text-primary)' : 'var(--text-muted)',
                              fontFamily: 'monospace'
                            }}
                          >
                            {r.checkOut || '--:--'}
                          </span>
                          {isCheckedOut && (
                            <span style={{ color: '#4caf50', display: 'flex', alignItems: 'center' }} title="Đã ra ca">
                              <Check size={14} />
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Working Duration */}
                      <td>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                          {duration}
                        </span>
                      </td>

                      {/* Status Badge */}
                      <td>
                        <span
                          className={`badge ${
                            r.status === 'Ontime'
                              ? 'badge-success'
                              : r.status === 'Late'
                              ? 'badge-warning'
                              : r.status === 'Absent'
                              ? 'badge-danger'
                              : 'badge-info'
                          }`}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            padding: '0.3rem 0.65rem'
                          }}
                        >
                          {r.status === 'Ontime' && <CheckCircle2 size={12} />}
                          {r.status === 'Late' && <AlertTriangle size={12} />}
                          {r.status === 'Absent' && <XCircle size={12} />}
                          {r.status === 'Pending' && <Clock size={12} />}
                          {r.status === 'Ontime'
                            ? 'Đúng Giờ'
                            : r.status === 'Late'
                            ? 'Đi Muộn'
                            : r.status === 'Absent'
                            ? 'Vắng Mặt'
                            : 'Chưa Vào Ca'}
                        </span>
                      </td>

                      {/* Action buttons */}
                      <td style={{ textAlign: 'right', paddingRight: '1.5rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                          {/* Vào ca button */}
                          <button
                            onClick={() => handleOpenManual(r, 'in')}
                            disabled={isCheckedIn}
                            style={{
                              background: isCheckedIn ? 'rgba(0,0,0,0.03)' : 'rgba(30, 144, 255, 0.1)',
                              border: '1px solid',
                              borderColor: isCheckedIn ? 'var(--border-color)' : 'rgba(30, 144, 255, 0.25)',
                              color: isCheckedIn ? 'var(--text-muted)' : 'var(--accent-color)',
                              padding: '0.45rem 0.85rem',
                              borderRadius: '8px',
                              cursor: isCheckedIn ? 'not-allowed' : 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              fontSize: '0.82rem',
                              fontWeight: 600,
                              transition: 'all 0.2s',
                              opacity: isCheckedIn ? 0.6 : 1
                            }}
                            title={isCheckedIn ? 'Đã điểm danh vào ca' : 'Điểm danh vào ca'}
                          >
                            <LogIn size={13} />
                            Vào Ca
                          </button>

                          {/* Ra ca button */}
                          <button
                            onClick={() => handleOpenManual(r, 'out')}
                            disabled={!isCheckedIn || isCheckedOut}
                            style={{
                              background:
                                !isCheckedIn || isCheckedOut ? 'rgba(0,0,0,0.03)' : 'rgba(76, 175, 80, 0.1)',
                              border: '1px solid',
                              borderColor:
                                !isCheckedIn || isCheckedOut ? 'var(--border-color)' : 'rgba(76, 175, 80, 0.25)',
                              color: !isCheckedIn || isCheckedOut ? 'var(--text-muted)' : '#2e7d32',
                              padding: '0.45rem 0.85rem',
                              borderRadius: '8px',
                              cursor: !isCheckedIn || isCheckedOut ? 'not-allowed' : 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              fontSize: '0.82rem',
                              fontWeight: 600,
                              transition: 'all 0.2s',
                              opacity: !isCheckedIn || isCheckedOut ? 0.6 : 1
                            }}
                            title={
                              !isCheckedIn
                                ? 'Chưa vào ca'
                                : isCheckedOut
                                ? 'Đã hoàn thành ca'
                                : 'Xác nhận ra ca và chốt công'
                            }
                          >
                            <LogOut size={13} />
                            Ra Ca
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

      {/* 5. Policy & Shift Info Tips Panel - Consistent with ShiftSchedulePage */}
      <div
        className="glass-card"
        style={{
          display: 'flex',
          gap: '1.25rem',
          alignItems: 'flex-start',
          padding: '1.25rem 1.5rem',
          borderLeft: '4px solid var(--accent-color)'
        }}
      >
        <div
          style={{
            background: 'rgba(30, 144, 255, 0.1)',
            padding: '0.75rem',
            borderRadius: '12px',
            color: 'var(--accent-color)',
            flexShrink: 0
          }}
        >
          <Clock size={22} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          <h4 style={{ fontSize: '0.95rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
            Quy Định Điểm Danh & Chấm Công Tự Động
          </h4>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '1rem',
              fontSize: '0.83rem',
              color: 'var(--text-secondary)'
            }}
          >
            <div>
              <strong style={{ color: 'var(--text-primary)' }}>• Giờ vào ca:</strong> Được phép điểm danh sớm tối đa 15
              phút trước khi ca làm việc bắt đầu.
            </div>
            <div>
              <strong style={{ color: 'var(--text-primary)' }}>• Quy định đi trễ:</strong> Điểm danh sau 15 phút đầu ca
              sẽ được hệ thống tự động gắn cờ <span style={{ color: '#ff9800', fontWeight: 600 }}>Đi Muộn</span>.
            </div>
            <div>
              <strong style={{ color: 'var(--text-primary)' }}>• Chốt công ra ca:</strong> Nhân sự phải bấm "Ra Ca"
              hoặc quét Face ID/QR lúc kết thúc ca để tính giờ làm thực tế.
            </div>
            <div>
              <strong style={{ color: 'var(--text-primary)' }}>• Hỗ trợ quản lý:</strong> Trường hợp quên điểm danh,
              quản lý có thể cập nhật giờ thủ công qua nút thao tác.
            </div>
          </div>
        </div>
      </div>

      {/* ========================================== */}
      {/* MODAL 1: Manual Check-In/Check-Out Time */}
      {/* ========================================== */}
      <Modal
        isOpen={manualModal.isOpen}
        onClose={() => setManualModal((prev) => ({ ...prev, isOpen: false }))}
        title={manualModal.type === 'in' ? 'Xác Nhận Giờ Vào Ca' : 'Xác Nhận Giờ Ra Ca'}
        subtitle={`Nhân viên: ${manualModal.employee?.employeeName || ''} (${manualModal.employee?.role || ''})`}
        icon={manualModal.type === 'in' ? <LogIn size={20} /> : <LogOut size={20} />}
        maxWidth="460px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Quick preset buttons */}
          <div>
            <label className="form-label">Chọn nhanh giờ chấm công:</label>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => {
                  const now = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false });
                  setManualModal((prev) => ({ ...prev, time: now }));
                }}
                className="btn-secondary"
                style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem', borderRadius: '8px' }}
              >
                Giờ hiện tại ({new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false })})
              </button>
              <button
                type="button"
                onClick={() => setManualModal((prev) => ({ ...prev, time: '06:00' }))}
                className="btn-secondary"
                style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem', borderRadius: '8px' }}
              >
                Ca Sáng (06:00)
              </button>
              <button
                type="button"
                onClick={() => setManualModal((prev) => ({ ...prev, time: '14:00' }))}
                className="btn-secondary"
                style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem', borderRadius: '8px' }}
              >
                Ca Chiều (14:00)
              </button>
              <button
                type="button"
                onClick={() => setManualModal((prev) => ({ ...prev, time: '22:00' }))}
                className="btn-secondary"
                style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem', borderRadius: '8px' }}
              >
                Ca Tối (22:00)
              </button>
            </div>
          </div>

          {/* Time Input */}
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Giờ ghi nhận (định dạng HH:MM):</label>
            <input
              type="text"
              className="form-input"
              value={manualModal.time}
              onChange={(e) => setManualModal((prev) => ({ ...prev, time: e.target.value }))}
              placeholder="Ví dụ: 08:30"
              style={{ fontSize: '1.2rem', fontWeight: 700, letterSpacing: '1px', textAlign: 'center' }}
            />
          </div>

          {/* Optional Note */}
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Ghi chú bổ sung (tùy chọn):</label>
            <input
              type="text"
              className="form-input"
              value={manualModal.notes}
              onChange={(e) => setManualModal((prev) => ({ ...prev, notes: e.target.value }))}
              placeholder="Lý do đi trễ hoặc điều chỉnh ca..."
            />
          </div>

          {/* Modal Action Footer */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setManualModal((prev) => ({ ...prev, isOpen: false }))}
            >
              Hủy
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={handleConfirmManualTime}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Đang lưu...' : 'Lưu Điểm Danh'}
            </button>
          </div>
        </div>
      </Modal>

      {/* ========================================== */}
      {/* MODAL 2: Smart Scan Biometric / QR Code */}
      {/* ========================================== */}
      <Modal
        isOpen={smartModal.isOpen}
        onClose={() => setSmartModal((prev) => ({ ...prev, isOpen: false }))}
        title="Chấm Công Nhanh (AI Face ID / QR Code)"
        subtitle="Quét nhận diện sinh trắc học hoặc quét mã thẻ nhân viên thời gian thực"
        icon={<Sparkles size={20} />}
        maxWidth="500px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Method Selector Tabs */}
          <div
            style={{
              display: 'flex',
              background: 'var(--border-color)',
              padding: '0.25rem',
              borderRadius: '10px'
            }}
          >
            <button
              type="button"
              onClick={() => setSmartModal((prev) => ({ ...prev, method: 'face' }))}
              style={{
                flex: 1,
                padding: '0.6rem',
                border: 'none',
                borderRadius: '8px',
                background: smartModal.method === 'face' ? 'var(--card-bg)' : 'transparent',
                color: smartModal.method === 'face' ? 'var(--accent-color)' : 'var(--text-secondary)',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
                transition: 'all 0.2s',
                boxShadow: smartModal.method === 'face' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none'
              }}
            >
              <Camera size={16} />
              AI Face ID
            </button>
            <button
              type="button"
              onClick={() => setSmartModal((prev) => ({ ...prev, method: 'qr' }))}
              style={{
                flex: 1,
                padding: '0.6rem',
                border: 'none',
                borderRadius: '8px',
                background: smartModal.method === 'qr' ? 'var(--card-bg)' : 'transparent',
                color: smartModal.method === 'qr' ? 'var(--accent-color)' : 'var(--text-secondary)',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
                transition: 'all 0.2s',
                boxShadow: smartModal.method === 'qr' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none'
              }}
            >
              <QrCode size={16} />
              Mã QR Thẻ Nhân Sự
            </button>
          </div>

          {/* Camera Viewfinder Simulation */}
          <div
            style={{
              position: 'relative',
              height: '220px',
              borderRadius: '16px',
              overflow: 'hidden',
              background: '#0f172a',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid rgba(30, 144, 255, 0.3)'
            }}
          >
            {/* Corner guides */}
            <div
              style={{
                position: 'absolute',
                top: '16px',
                left: '16px',
                width: '24px',
                height: '24px',
                borderTop: '3px solid var(--accent-color)',
                borderLeft: '3px solid var(--accent-color)'
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                width: '24px',
                height: '24px',
                borderTop: '3px solid var(--accent-color)',
                borderRight: '3px solid var(--accent-color)'
              }}
            />
            <div
              style={{
                position: 'absolute',
                bottom: '16px',
                left: '16px',
                width: '24px',
                height: '24px',
                borderBottom: '3px solid var(--accent-color)',
                borderLeft: '3px solid var(--accent-color)'
              }}
            />
            <div
              style={{
                position: 'absolute',
                bottom: '16px',
                right: '16px',
                width: '24px',
                height: '24px',
                borderBottom: '3px solid var(--accent-color)',
                borderRight: '3px solid var(--accent-color)'
              }}
            />

            {/* Scanning radar line animation if active */}
            {smartModal.isScanning ? (
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  height: '3px',
                  background: 'linear-gradient(90deg, transparent, var(--accent-color), transparent)',
                  boxShadow: '0 0 15px var(--accent-color)',
                  animation: 'radarScan 1.2s ease-in-out infinite'
                }}
              />
            ) : null}

            <style>{`
              @keyframes radarScan {
                0% { top: 10%; opacity: 0.2; }
                50% { top: 90%; opacity: 1; }
                100% { top: 10%; opacity: 0.2; }
              }
            `}</style>

            {/* Central Icon / Status */}
            <div
              style={{
                background: 'rgba(30, 144, 255, 0.1)',
                padding: '1.25rem',
                borderRadius: '50%',
                color: 'var(--accent-color)',
                marginBottom: '0.75rem'
              }}
            >
              {smartModal.method === 'face' ? <Camera size={38} /> : <QrCode size={38} />}
            </div>
            <div style={{ color: '#fff', fontWeight: 600, fontSize: '0.9rem' }}>
              {smartModal.isScanning
                ? 'Đang phân tích khuôn mặt & đối chiếu CSDL...'
                : smartModal.method === 'face'
                ? 'Hướng khuôn mặt vào giữa khung hình'
                : 'Đưa mã QR thẻ vào vùng quét'}
            </div>
            <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.75rem', marginTop: '0.2rem' }}>
              Ống kính AI Camera • Độ phân giải cao 1080p
            </span>
          </div>

          {/* Select Target Employee */}
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Chọn nhân sự điểm danh:</label>
            <select
              className="form-input"
              value={smartModal.selectedEmployeeId}
              onChange={(e) => setSmartModal((prev) => ({ ...prev, selectedEmployeeId: e.target.value }))}
            >
              {records.map((r) => (
                <option key={r.employeeId} value={r.employeeId}>
                  {r.employeeName} ({r.role}) - ID: {r.employeeId}
                </option>
              ))}
            </select>
          </div>

          {/* Trigger Scan Button */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setSmartModal((prev) => ({ ...prev, isOpen: false }))}
            >
              Đóng
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={handleTriggerSmartScan}
              disabled={smartModal.isScanning}
              style={{ minWidth: '150px', justifyContent: 'center' }}
            >
              {smartModal.isScanning ? 'Đang nhận diện...' : 'Bắt Đầu Quét'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

// Helper to look up branch name
function useBranchName(branchId: string | number, branches: Array<{ id: string | number; name: string }>): string {
  const found = branches.find((b) => String(b.id) === String(branchId));
  return found ? found.name : `Chi nhánh #${branchId}`;
}
