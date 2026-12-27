import React, { useEffect, useMemo, useState } from 'react';
import { fetchShiftScheduleApi, updateShiftScheduleApi, ShiftSchedule } from '@/api/hrm.api';
import { useBranch } from '@/hooks/useBranch';
import { toast } from '@/stores/toastStore';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { LoadingState, EmptyState } from '@/components/ui/StateViews';
import { CalendarRange, ChevronLeft, ChevronRight, Clock, Users, Sun, Sunset, Moon } from 'lucide-react';

const DAYS_OF_WEEK = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ Nhật'] as const;
const SHIFT_CODES = ['Sáng', 'Chiều', 'Tối', 'Off'] as const;

interface ShiftStyle {
  bg: string;
  color: string;
  border: string;
}

const SHIFT_STYLES: Record<string, ShiftStyle> = {
  'Sáng': { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
  'Chiều': { bg: '#ecfdf5', color: '#047857', border: '#a7f3d0' },
  'Tối': { bg: '#fffbeb', color: '#b45309', border: '#fde68a' },
  Off: { bg: '#fff1f2', color: '#be123c', border: '#fecdd3' }
};

const formatWeekRange = (weekOffset: number): string => {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const mondayDiff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(now);
  monday.setDate(now.getDate() + mondayDiff + weekOffset * 7);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const fmt = (date: Date) =>
    `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;
  return `${fmt(monday)} - ${fmt(sunday)}`;
};

export const ShiftSchedulePage: React.FC = () => {
  const { currentBranchId } = useBranch();
  const [schedules, setSchedules] = useState<ShiftSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [weekOffset, setWeekOffset] = useState(0);

  useEffect(() => {
    let active = true;
    const loadSchedules = async () => {
      setLoading(true);
      try {
        const res = await fetchShiftScheduleApi(currentBranchId);
        if (active && res.success) {
          setSchedules(res.data);
        }
      } catch (err: unknown) {
        if (active) {
          const msg = err instanceof Error ? err.message : 'Không thể tải lịch phân ca';
          toast.error('Lỗi tải dữ liệu', msg);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadSchedules();
    return () => {
      active = false;
    };
  }, [currentBranchId]);

  const handleShiftChange = async (employeeId: string, dayIdx: number, newShift: string) => {
    try {
      const res = await updateShiftScheduleApi(currentBranchId, employeeId, dayIdx, newShift);
      if (res.success) {
        setSchedules(res.data);
        toast.success('Đã cập nhật ca trực', `Đã chuyển ca ${DAYS_OF_WEEK[dayIdx]} sang "${newShift}".`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể cập nhật ca trực';
      toast.error('Cập nhật thất bại', msg);
    }
  };

  const shiftStats = useMemo(() => {
    let morning = 0;
    let afternoon = 0;
    let evening = 0;
    schedules.forEach((row) => {
      row.shifts.forEach((shift) => {
        if (shift === 'Sáng') morning += 1;
        else if (shift === 'Chiều') afternoon += 1;
        else if (shift === 'Tối') evening += 1;
      });
    });
    return { morning, afternoon, evening };
  }, [schedules]);

  if (loading) {
    return <LoadingState message="Đang tải lịch phân ca nhân sự..." />;
  }

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <PageHeader
        eyebrow="Manager · Nhân sự & Ca làm"
        title="Lịch Phân Ca Làm Việc"
        subtitle="Sắp xếp và điều chỉnh lịch trực hàng tuần cho toàn bộ nhân sự tại chi nhánh hiện hành."
        icon={<CalendarRange size={22} />}
        actions={
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              background: '#ffffff',
              border: '1px solid var(--border-strong)',
              borderRadius: '10px',
              padding: '0.32rem 0.5rem'
            }}
          >
            <button
              type="button"
              className="btn-icon"
              style={{ width: '30px', height: '30px', border: 'none' }}
              onClick={() => setWeekOffset((prev) => prev - 1)}
              title="Tuần trước"
            >
              <ChevronLeft size={16} />
            </button>
            <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)', padding: '0 0.45rem' }}>
              {weekOffset === 0 ? 'Tuần này' : weekOffset > 0 ? `+${weekOffset} tuần` : `${weekOffset} tuần`}: {formatWeekRange(weekOffset)}
            </span>
            <button
              type="button"
              className="btn-icon"
              style={{ width: '30px', height: '30px', border: 'none' }}
              onClick={() => setWeekOffset((prev) => prev + 1)}
              title="Tuần sau"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        }
      />

      {/* Shift Summary KPIs */}
      <div className="bo-kpi-grid">
        <StatCard label="Tổng Nhân Sự Trong Bảng" value={`${schedules.length} nhân viên`} icon={<Users size={20} />} tone="teal" footnote="Đang phân ca tuần này" />
        <StatCard label="Tổng Ca Sáng (06h–14h)" value={`${shiftStats.morning} ca`} icon={<Sun size={20} />} tone="blue" footnote="Ca chuẩn bị & phục vụ trưa" />
        <StatCard label="Tổng Ca Chiều (14h–22h)" value={`${shiftStats.afternoon} ca`} icon={<Sunset size={20} />} tone="emerald" footnote="Ca cao điểm buổi tối" />
        <StatCard label="Tổng Ca Tối (22h–06h)" value={`${shiftStats.evening} ca`} icon={<Moon size={20} />} tone="amber" footnote="Ca đêm / dọn dẹp chốt sổ" />
      </div>

      {/* Main Roster Grid */}
      {schedules.length === 0 ? (
        <EmptyState
          title="Chưa có dữ liệu lịch làm việc"
          description="Chi nhánh này hiện chưa có nhân sự nào được xếp ca trong tuần."
        />
      ) : (
        <div className="bo-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="custom-table" style={{ minWidth: '860px' }}>
              <thead>
                <tr>
                  <th style={{ width: '210px' }}>Nhân Viên</th>
                  <th style={{ width: '130px' }}>Vai Trò</th>
                  {DAYS_OF_WEEK.map((day) => (
                    <th key={day} style={{ textAlign: 'center' }}>
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {schedules.map((row) => (
                  <tr key={row.employeeId}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        <div
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '9px',
                            background: '#eff6ff',
                            color: '#1d4ed8',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 700,
                            fontSize: '0.82rem',
                            flexShrink: 0
                          }}
                        >
                          {row.employeeName.charAt(0).toUpperCase()}
                        </div>
                        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                          {row.employeeName}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-neutral">{row.role}</span>
                    </td>
                    {row.shifts.map((shift, dayIdx) => {
                      const style = SHIFT_STYLES[shift] || {
                        bg: '#f1f5f9',
                        color: '#475569',
                        border: '#e2e8f0'
                      };

                      return (
                        <td key={`${row.employeeId}-${DAYS_OF_WEEK[dayIdx]}`} style={{ textAlign: 'center' }}>
                          <select
                            value={shift}
                            onChange={(e) => void handleShiftChange(row.employeeId, dayIdx, e.target.value)}
                            style={{
                              background: style.bg,
                              color: style.color,
                              border: `1px solid ${style.border}`,
                              padding: '0.42rem 0.6rem',
                              borderRadius: '9px',
                              cursor: 'pointer',
                              fontWeight: 700,
                              fontSize: '0.8rem',
                              width: '86px',
                              textAlign: 'center',
                              outline: 'none',
                              fontFamily: 'inherit',
                              appearance: 'none',
                              WebkitAppearance: 'none'
                            }}
                          >
                            {SHIFT_CODES.map((code) => (
                              <option key={code} value={code} style={{ background: '#ffffff', color: '#0f172a' }}>
                                {code}
                              </option>
                            ))}
                          </select>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Shift Time Legend */}
      <div
        className="bo-card"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '1.25rem',
          alignItems: 'center',
          padding: '1rem 1.35rem'
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            color: 'var(--accent-color)',
            fontWeight: 700,
            fontSize: '0.84rem'
          }}
        >
          <Clock size={17} />
          <span>Khung giờ chuẩn:</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', fontSize: '0.82rem' }}>
          <span><span className="badge badge-info">Sáng</span> 06:00 – 14:00</span>
          <span><span className="badge badge-success">Chiều</span> 14:00 – 22:00</span>
          <span><span className="badge badge-warning">Tối</span> 22:00 – 06:00</span>
          <span><span className="badge badge-danger">Off</span> Nghỉ tuần</span>
        </div>
      </div>
    </div>
  );
};
