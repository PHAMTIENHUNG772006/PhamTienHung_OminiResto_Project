import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { loginApi, logoutApi } from '@/api/auth.api';
import { toast } from '@/stores/toastStore';
import { getDefaultRouteForRole, isBackOfficeRole } from '@/utils/roleHelpers';
import logoImg from '@/assets/logo_clean.png';
import {
  Key,
  User as UserIcon,
  AlertTriangle,
  ExternalLink,
  ShieldCheck,
  BarChart3,
  Boxes,
  CalendarRange
} from 'lucide-react';

const STAFF_APP_URL = import.meta.env.VITE_STAFF_APP_URL || 'http://localhost:5174';

const HIGHLIGHTS = [
  {
    icon: <BarChart3 size={18} />,
    title: 'Điều hành & Báo cáo Tài chính',
    desc: 'Theo dõi P&L, doanh thu, giá vốn (BOM) và ma trận thực đơn đa chi nhánh.'
  },
  {
    icon: <Boxes size={18} />,
    title: 'Kiểm soát Kho & Định mức (BOM)',
    desc: 'Quản lý tồn kho, nhập hàng, công thức món và đối soát hao hụt bếp theo ngày.'
  },
  {
    icon: <CalendarRange size={18} />,
    title: 'Nhân sự & Phân ca tập trung',
    desc: 'Xếp lịch trực hàng tuần và giám sát chấm công minh bạch theo từng cơ sở.'
  }
];

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!username.trim() || !password) {
      setError('Vui lòng điền đầy đủ tên đăng nhập và mật khẩu');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await loginApi(username.trim(), password);
      if (res.success) {
        if (!isBackOfficeRole(res.data.user.role)) {
          await logoutApi();
          const msg = `Tài khoản vai trò ${res.data.user.role.toUpperCase()} không thuộc cổng Back-Office. Vui lòng đăng nhập tại ứng dụng Staff POS & KDS (${STAFF_APP_URL}).`;
          setError(msg);
          toast.error('Sai cổng đăng nhập', msg);
          return;
        }

        login(res.data.user, res.data.token, res.data.refreshToken);
        toast.success('Đăng nhập thành công', `Chào mừng ${res.data.user.name} quay trở lại!`);
        navigate(getDefaultRouteForRole(res.data.user.role));
      } else {
        const msg = res.message || 'Đăng nhập thất bại';
        setError(msg);
        toast.error('Đăng nhập thất bại', msg);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi kết nối máy chủ';
      setError(msg);
      toast.error('Lỗi đăng nhập', msg);
    } finally {
      setLoading(false);
    }
  };

  const fillCredentials = (accUsername: string) => {
    setUsername(accUsername);
    setPassword('123456');
    setError('');
  };

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
        minHeight: '100vh',
        background: '#f8fafc',
        fontFamily: "'Outfit', sans-serif"
      }}
    >
      {/* Left Executive Brand Showcase */}
      <div
        style={{
          background: 'linear-gradient(155deg, #0f172a 0%, #1e293b 55%, #172554 100%)',
          color: '#f8fafc',
          padding: '3.5rem clamp(2rem, 5vw, 4.5rem)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '2.5rem'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginBottom: '2.5rem' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '14px',
                background: 'rgba(37, 99, 235, 0.2)',
                border: '1px solid rgba(96, 165, 250, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '6px'
              }}
            >
              <img src={logoImg} alt="OmniResto" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </div>
            <div>
              <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#ffffff', lineHeight: 1.1 }}>
                OmniResto
              </div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '1.2px', color: '#60a5fa', textTransform: 'uppercase' }}>
                Enterprise Back-Office
              </div>
            </div>
          </div>

          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.35rem 0.75rem',
              borderRadius: '999px',
              background: 'rgba(96, 165, 250, 0.14)',
              border: '1px solid rgba(96, 165, 250, 0.25)',
              color: '#93c5fd',
              fontSize: '0.76rem',
              fontWeight: 700,
              marginBottom: '1.25rem'
            }}
          >
            <ShieldCheck size={14} />
            ADMIN &amp; STORE MANAGER PORTAL
          </span>

          <h1 style={{ fontSize: 'clamp(1.85rem, 3vw, 2.5rem)', fontWeight: 800, color: '#ffffff', lineHeight: 1.2, marginBottom: '1rem' }}>
            Quản trị chuỗi nhà hàng tập trung &amp; minh bạch dữ liệu
          </h1>
          <p style={{ color: '#cbd5e1', fontSize: '0.96rem', maxWidth: '520px', marginBottom: '2rem' }}>
            Không gian làm việc chuyên biệt dành cho Ban Quản Trị và Quản Lý Chi Nhánh, tách biệt hoàn toàn khỏi thiết bị bán hàng POS &amp; KDS.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {HIGHLIGHTS.map((item) => (
              <div
                key={item.title}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.9rem',
                  padding: '0.95rem 1.1rem',
                  borderRadius: '14px',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(148, 163, 184, 0.14)'
                }}
              >
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    background: 'rgba(37, 99, 235, 0.22)',
                    color: '#60a5fa',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  {item.icon}
                </div>
                <div>
                  <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#f8fafc', marginBottom: '0.2rem' }}>
                    {item.title}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#94a3b8', lineHeight: 1.45 }}>
                    {item.desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
          OmniResto Restaurant ERP · 3-Frontend Architecture (Port 5173)
        </div>
      </div>

      {/* Right Authentication Form */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2.5rem 1.5rem'
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '430px',
            padding: '2.25rem',
            background: '#ffffff',
            border: '1px solid var(--border-color)',
            borderRadius: '20px',
            boxShadow: 'var(--shadow-lg)',
            animation: 'scaleIn 0.25s ease-out'
          }}
        >
          <div style={{ marginBottom: '1.75rem' }}>
            <h2 style={{ fontSize: '1.55rem', fontWeight: 800, margin: '0 0 0.35rem 0', color: 'var(--text-primary)' }}>
              Đăng nhập Back-Office
            </h2>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', margin: 0 }}>
              Sử dụng tài khoản Quản trị viên hoặc Quản lý chi nhánh để tiếp tục.
            </p>
          </div>

          {error && (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.6rem',
                background: '#fff1f2',
                border: '1px solid #fecdd3',
                borderRadius: '12px',
                padding: '0.85rem 1rem',
                marginBottom: '1.25rem',
                color: '#be123c',
                fontSize: '0.84rem'
              }}
            >
              <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span style={{ wordBreak: 'break-word', lineHeight: 1.45 }}>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label className="form-label">Tên đăng nhập (Username)</label>
              <div style={{ position: 'relative' }}>
                <UserIcon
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
                  placeholder="admin hoặc manager"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  style={{ paddingLeft: '2.5rem' }}
                  autoComplete="username"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Mật khẩu</label>
              <div style={{ position: 'relative' }}>
                <Key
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
                  type="password"
                  className="form-input"
                  placeholder="••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{ paddingLeft: '2.5rem' }}
                  autoComplete="current-password"
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary"
              disabled={loading}
              style={{ width: '100%', padding: '0.82rem', fontSize: '0.95rem', marginTop: '0.5rem' }}
            >
              {loading ? 'Đang xác thực...' : 'Đăng nhập hệ thống'}
            </button>
          </form>

          <div style={{ marginTop: '1.65rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.25rem' }}>
            <span
              style={{
                display: 'block',
                fontSize: '0.72rem',
                color: 'var(--text-muted)',
                marginBottom: '0.75rem',
                textAlign: 'center',
                textTransform: 'uppercase',
                letterSpacing: '0.6px',
                fontWeight: 700
              }}
            >
              Tài khoản dùng thử (Mật khẩu: 123456)
            </span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.6rem' }}>
              {[
                { username: 'admin', label: '👑 System Admin' },
                { username: 'manager', label: '💼 Store Manager' }
              ].map((acc) => (
                <button
                  key={acc.username}
                  type="button"
                  className="btn-secondary"
                  onClick={() => fillCredentials(acc.username)}
                  style={{ padding: '0.6rem 0.5rem', fontSize: '0.82rem' }}
                >
                  {acc.label}
                </button>
              ))}
            </div>

            <div style={{ marginTop: '1.1rem', textAlign: 'center' }}>
              <a
                href={STAFF_APP_URL}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.82rem',
                  color: 'var(--accent-color)',
                  textDecoration: 'none',
                  fontWeight: 600
                }}
              >
                <span>Nhân viên POS / Bếp? Mở Staff Terminal</span>
                <ExternalLink size={13} />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
