import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { hasAllowedRole } from '@/utils/roleHelpers';
import logoImg from '@/assets/logo_clean.png';
import {
  LayoutDashboard,
  Building2,
  Users,
  Boxes,
  Flame,
  ChefHat,
  CalendarRange,
  UserCheck,
  TrendingUp,
  PieChart,
  Crown,
  Briefcase,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut
} from 'lucide-react';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

interface SidebarItem {
  path: string;
  label: string;
  icon: React.ReactNode;
  allowedRoles: string[];
}

interface SidebarSection {
  id: 'admin' | 'manager';
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  accentColor: string;
  badgeBg: string;
  items: SidebarItem[];
}

const STAFF_APP_URL = import.meta.env.VITE_STAFF_APP_URL || 'http://localhost:5174';
const CUSTOMER_PORTAL_URL = import.meta.env.VITE_CUSTOMER_PORTAL_URL || 'http://localhost:3000';

const SIDEBAR_SECTIONS: SidebarSection[] = [
  {
    id: 'admin',
    title: 'Admin',
    subtitle: 'Quản trị hệ thống & Chuỗi',
    icon: <Crown size={13} />,
    accentColor: '#60a5fa',
    badgeBg: 'rgba(96, 165, 250, 0.16)',
    items: [
      {
        path: '/dashboard',
        label: 'Bảng Điều Khiển',
        icon: <LayoutDashboard size={18} />,
        allowedRoles: ['admin']
      },
      {
        path: '/branches',
        label: 'Quản Lý Chi Nhánh',
        icon: <Building2 size={18} />,
        allowedRoles: ['admin']
      },
      {
        path: '/users',
        label: 'Quản Lý Người Dùng',
        icon: <Users size={18} />,
        allowedRoles: ['admin']
      },
      {
        path: '/reports/financial',
        label: 'Báo Cáo Tài Chính',
        icon: <TrendingUp size={18} />,
        allowedRoles: ['admin']
      },
      {
        path: '/reports/menu-engineering',
        label: 'Báo Cáo Thực Đơn',
        icon: <PieChart size={18} />,
        allowedRoles: ['admin']
      }
    ]
  },
  {
    id: 'manager',
    title: 'Manager',
    subtitle: 'Quản lý vận hành chi nhánh',
    icon: <Briefcase size={13} />,
    accentColor: '#2dd4bf',
    badgeBg: 'rgba(45, 212, 191, 0.16)',
    items: [
      {
        path: '/inventory/ingredients',
        label: 'Kho & Nhập Hàng',
        icon: <Boxes size={18} />,
        allowedRoles: ['admin', 'manager']
      },
      {
        path: '/inventory/recipes',
        label: 'Định Lượng (BOM)',
        icon: <ChefHat size={18} />,
        allowedRoles: ['admin', 'manager']
      },
      {
        path: '/inventory/allocations',
        label: 'Hạn Mức & Kiểm Kê Bếp',
        icon: <Flame size={18} />,
        allowedRoles: ['admin', 'manager']
      },
      {
        path: '/hrm/schedule',
        label: 'Lịch Làm Việc',
        icon: <CalendarRange size={18} />,
        allowedRoles: ['admin', 'manager']
      },
      {
        path: '/hrm/attendance',
        label: 'Quản Lý Chấm Công',
        icon: <UserCheck size={18} />,
        allowedRoles: ['admin', 'manager']
      }
    ]
  }
];

export const Sidebar: React.FC<SidebarProps> = ({ collapsed, onToggleCollapse }) => {
  const { user, logout } = useAuth();
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});

  const visibleSections = SIDEBAR_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => hasAllowedRole(user?.role, item.allowedRoles))
  })).filter((section) => section.items.length > 0);

  const toggleSection = (sectionId: string) => {
    setCollapsedSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId]
    }));
  };

  return (
    <aside
      className="bo-sidebar"
      style={{
        width: collapsed ? '80px' : '272px',
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        position: 'sticky',
        top: 0,
        overflow: 'hidden'
      }}
    >
      {/* Brand Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'space-between',
          gap: '0.75rem',
          padding: collapsed ? '1.15rem 0.75rem' : '1.15rem 1.25rem',
          borderBottom: '1px solid var(--sidebar-border)',
          minHeight: '70px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: 'rgba(37, 99, 235, 0.16)',
              border: '1px solid rgba(96, 165, 250, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '4px',
              flexShrink: 0
            }}
          >
            <img
              src={logoImg}
              alt="OmniResto"
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          </div>
          {!collapsed && (
            <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
              <span
                style={{
                  fontSize: '1.18rem',
                  fontWeight: 800,
                  color: '#ffffff',
                  letterSpacing: '0.3px',
                  lineHeight: 1.1
                }}
              >
                OmniResto
              </span>
              <span
                style={{
                  fontSize: '0.66rem',
                  color: '#60a5fa',
                  fontWeight: 700,
                  letterSpacing: '1px',
                  textTransform: 'uppercase',
                  marginTop: '3px'
                }}
              >
                Back-Office ERP
              </span>
            </div>
          )}
        </div>

        {!collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Thu gọn menu"
            style={{
              background: 'rgba(148, 163, 184, 0.1)',
              border: '1px solid var(--sidebar-border)',
              color: '#94a3b8',
              width: '30px',
              height: '30px',
              borderRadius: '8px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0
            }}
          >
            <PanelLeftClose size={15} />
          </button>
        )}
      </div>

      {/* Navigation Sections */}
      <nav
        style={{
          flex: 1,
          padding: collapsed ? '1rem 0.65rem' : '1rem 0.85rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.9rem',
          overflowY: 'auto'
        }}
      >
        {visibleSections.map((section, sectionIndex) => {
          const isSectionCollapsed = !collapsed && !!collapsedSections[section.id];

          return (
            <div
              key={section.id}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.3rem',
                paddingTop: sectionIndex > 0 ? '0.85rem' : 0,
                borderTop: sectionIndex > 0 ? '1px solid var(--sidebar-border)' : 'none'
              }}
            >
              {!collapsed ? (
                <button
                  type="button"
                  onClick={() => toggleSection(section.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    padding: '0.35rem 0.55rem',
                    background: 'transparent',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '22px',
                        height: '22px',
                        borderRadius: '6px',
                        background: section.badgeBg,
                        color: section.accentColor,
                        flexShrink: 0
                      }}
                    >
                      {section.icon}
                    </span>
                    <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          letterSpacing: '0.9px',
                          textTransform: 'uppercase',
                          color: section.accentColor,
                          lineHeight: 1.15
                        }}
                      >
                        {section.title}
                      </span>
                      <span
                        style={{
                          fontSize: '0.68rem',
                          color: '#64748b',
                          fontWeight: 500,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        {section.subtitle}
                      </span>
                    </div>
                  </div>
                  <span style={{ color: '#64748b', display: 'inline-flex', flexShrink: 0 }}>
                    {isSectionCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                  </span>
                </button>
              ) : (
                <div
                  title={`${section.title} — ${section.subtitle}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    padding: '0.2rem 0'
                  }}
                >
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '24px',
                      height: '24px',
                      borderRadius: '6px',
                      background: section.badgeBg,
                      color: section.accentColor
                    }}
                  >
                    {section.icon}
                  </span>
                </div>
              )}

              {!isSectionCollapsed && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.22rem' }}>
                  {section.items.map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                      style={{
                        justifyContent: collapsed ? 'center' : 'flex-start',
                        padding: collapsed ? '0.72rem' : '0.68rem 0.85rem'
                      }}
                    >
                      <span style={{ display: 'inline-flex', flexShrink: 0 }}>{item.icon}</span>
                      {!collapsed && (
                        <span
                          style={{
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {item.label}
                        </span>
                      )}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {/* Cross-App Portal Switcher */}
        {!collapsed && (
          <div
            style={{
              marginTop: 'auto',
              paddingTop: '0.9rem',
              borderTop: '1px solid var(--sidebar-border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.45rem'
            }}
          >
            <span
              style={{
                fontSize: '0.66rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.8px',
                color: '#64748b',
                padding: '0 0.4rem'
              }}
            >
              Chuyển nhanh ứng dụng
            </span>
            <a
              href={STAFF_APP_URL}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.58rem 0.8rem',
                borderRadius: '9px',
                textDecoration: 'none',
                background: 'rgba(245, 158, 11, 0.12)',
                border: '1px solid rgba(245, 158, 11, 0.24)',
                color: '#fbbf24',
                fontSize: '0.78rem',
                fontWeight: 600
              }}
            >
              <span>Staff POS &amp; KDS (:5174)</span>
              <ExternalLink size={13} />
            </a>
            <a
              href={CUSTOMER_PORTAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.54rem 0.8rem',
                borderRadius: '9px',
                textDecoration: 'none',
                background: 'rgba(148, 163, 184, 0.08)',
                border: '1px solid var(--sidebar-border)',
                color: '#cbd5e1',
                fontSize: '0.78rem',
                fontWeight: 500
              }}
            >
              <span>Customer Portal (:3000)</span>
              <ExternalLink size={13} />
            </a>
          </div>
        )}
      </nav>

      {/* User Account Footer */}
      <div
        style={{
          padding: collapsed ? '0.85rem 0.65rem' : '0.95rem 1.1rem',
          borderTop: '1px solid var(--sidebar-border)',
          background: 'rgba(15, 23, 42, 0.55)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.65rem'
        }}
      >
        {collapsed ? (
          <>
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Mở rộng menu"
              style={{
                background: 'rgba(148, 163, 184, 0.12)',
                border: '1px solid var(--sidebar-border)',
                color: '#cbd5e1',
                height: '36px',
                borderRadius: '9px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <PanelLeftOpen size={16} />
            </button>
            <button
              type="button"
              onClick={logout}
              title="Đăng xuất"
              style={{
                background: 'rgba(244, 63, 94, 0.14)',
                border: '1px solid rgba(244, 63, 94, 0.25)',
                color: '#fb7185',
                height: '36px',
                borderRadius: '9px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <LogOut size={15} />
            </button>
          </>
        ) : (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, #2563eb, #38bdf8)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  flexShrink: 0
                }}
              >
                {user?.name?.charAt(0).toUpperCase() || 'A'}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                <span
                  style={{
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    color: '#f8fafc',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {user?.name}
                </span>
                <span
                  style={{
                    fontSize: '0.68rem',
                    color: '#60a5fa',
                    textTransform: 'uppercase',
                    fontWeight: 700,
                    letterSpacing: '0.6px'
                  }}
                >
                  {user?.role}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={logout}
              style={{
                background: 'rgba(244, 63, 94, 0.12)',
                border: '1px solid rgba(244, 63, 94, 0.25)',
                color: '#fda4af',
                cursor: 'pointer',
                padding: '0.52rem',
                borderRadius: '9px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.45rem',
                fontSize: '0.8rem',
                fontWeight: 600,
                width: '100%'
              }}
              title="Đăng xuất"
            >
              <LogOut size={14} />
              <span>Đăng xuất</span>
            </button>
          </>
        )}
      </div>
    </aside>
  );
};
