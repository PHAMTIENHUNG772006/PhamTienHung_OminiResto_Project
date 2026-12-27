import React from 'react';
import { useLocation } from 'react-router-dom';
import { BranchSwitcher } from '@/components/layout/BranchSwitcher';
import { useAuth } from '@/hooks/useAuth';
import { normalizeRole } from '@/utils/roleHelpers';
import { Menu, ShieldCheck, Briefcase, ChevronRight } from 'lucide-react';

interface HeaderProps {
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
}

interface RouteMeta {
  group: string;
  title: string;
}

const ROUTE_META_MAP: Record<string, RouteMeta> = {
  '/dashboard': { group: 'Admin', title: 'Bảng Điều Khiển Tổng Quan' },
  '/branches': { group: 'Admin', title: 'Quản Lý Chi Nhánh' },
  '/users': { group: 'Admin', title: 'Quản Lý Người Dùng & Phân Quyền' },
  '/reports/financial': { group: 'Admin', title: 'Báo Cáo Tài Chính (P&L)' },
  '/reports/menu-engineering': { group: 'Admin', title: 'Phân Tích Thực Đơn' },
  '/inventory/ingredients': { group: 'Manager', title: 'Kho & Nhập Hàng' },
  '/inventory/imports': { group: 'Manager', title: 'Lịch Sử Nhập Kho' },
  '/inventory/recipes': { group: 'Manager', title: 'Công Thức Định Lượng (BOM)' },
  '/inventory/allocations': { group: 'Manager', title: 'Hạn Mức & Kiểm Kê Bếp' },
  '/hrm/schedule': { group: 'Manager', title: 'Lịch Phân Ca Làm Việc' },
  '/hrm/attendance': { group: 'Manager', title: 'Quản Lý Chấm Công' }
};

export const Header: React.FC<HeaderProps> = ({ sidebarCollapsed, onToggleSidebar }) => {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const roleNormalized = normalizeRole(user?.role);
  const meta = ROUTE_META_MAP[pathname] || {
    group: 'Back-Office',
    title: 'Hệ Thống Quản Trị Nhà Hàng'
  };

  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: '70px',
        background: 'rgba(255, 255, 255, 0.92)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border-color)',
        padding: '0 2rem',
        color: 'var(--text-primary)',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        gap: '1rem'
      }}
    >
      {/* Left: Toggle + Breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', minWidth: 0 }}>
        <button
          type="button"
          className="btn-icon"
          onClick={onToggleSidebar}
          title={sidebarCollapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
        >
          <Menu size={17} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', minWidth: 0 }}>
          <span
            style={{
              fontSize: '0.78rem',
              fontWeight: 700,
              color: meta.group === 'Admin' ? '#2563eb' : '#0d9488',
              textTransform: 'uppercase',
              letterSpacing: '0.6px',
              flexShrink: 0
            }}
          >
            {meta.group}
          </span>
          <ChevronRight size={14} style={{ color: '#94a3b8', flexShrink: 0 }} />
          <span
            style={{
              fontSize: '1.02rem',
              fontWeight: 700,
              color: 'var(--text-primary)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {meta.title}
          </span>
        </div>
      </div>

      {/* Right: Branch Switcher + Role Pill */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexShrink: 0 }}>
        <BranchSwitcher />

        <span
          className={roleNormalized === 'admin' ? 'badge badge-info' : 'badge badge-success'}
          style={{ padding: '0.38rem 0.75rem', fontSize: '0.74rem' }}
        >
          {roleNormalized === 'admin' ? <ShieldCheck size={14} /> : <Briefcase size={14} />}
          {roleNormalized === 'admin' ? 'SYSTEM ADMIN' : 'STORE MANAGER'}
        </span>
      </div>
    </header>
  );
};
