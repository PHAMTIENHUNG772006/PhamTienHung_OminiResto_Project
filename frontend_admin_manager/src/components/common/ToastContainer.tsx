import React from 'react';
import { useToastStore, ToastItem, ToastType } from '../../stores/toastStore';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

const TOAST_ICONS: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle2 size={20} style={{ color: '#4caf50', flexShrink: 0 }} />,
  error: <AlertCircle size={20} style={{ color: '#ff4d4d', flexShrink: 0 }} />,
  warning: <AlertTriangle size={20} style={{ color: '#ff9800', flexShrink: 0 }} />,
  info: <Info size={20} style={{ color: '#1e90ff', flexShrink: 0 }} />,
};

const TOAST_THEMES: Record<
  ToastType,
  { border: string; bg: string; shadow: string; barColor: string }
> = {
  success: {
    border: 'rgba(76, 175, 80, 0.4)',
    bg: 'linear-gradient(135deg, rgba(76, 175, 80, 0.12), rgba(15, 23, 42, 0.95))',
    shadow: '0 10px 30px rgba(76, 175, 80, 0.25)',
    barColor: '#4caf50',
  },
  error: {
    border: 'rgba(255, 77, 77, 0.45)',
    bg: 'linear-gradient(135deg, rgba(255, 77, 77, 0.15), rgba(15, 23, 42, 0.95))',
    shadow: '0 10px 30px rgba(255, 77, 77, 0.3)',
    barColor: '#ff4d4d',
  },
  warning: {
    border: 'rgba(255, 152, 0, 0.4)',
    bg: 'linear-gradient(135deg, rgba(255, 152, 0, 0.12), rgba(15, 23, 42, 0.95))',
    shadow: '0 10px 30px rgba(255, 152, 0, 0.25)',
    barColor: '#ff9800',
  },
  info: {
    border: 'rgba(30, 144, 255, 0.4)',
    bg: 'linear-gradient(135deg, rgba(30, 144, 255, 0.12), rgba(15, 23, 42, 0.95))',
    shadow: '0 10px 30px rgba(30, 144, 255, 0.25)',
    barColor: '#1e90ff',
  },
};

const ToastCard: React.FC<{ item: ToastItem; onDismiss: (id: string) => void }> = ({
  item,
  onDismiss,
}) => {
  const theme = TOAST_THEMES[item.type] || TOAST_THEMES.info;
  const icon = TOAST_ICONS[item.type] || TOAST_ICONS.info;
  const duration = item.duration || 4000;

  return (
    <div
      style={{
        position: 'relative',
        width: '360px',
        maxWidth: 'calc(100vw - 2rem)',
        background: theme.bg,
        border: `1px solid ${theme.border}`,
        borderRadius: '14px',
        backdropFilter: 'blur(16px)',
        boxShadow: theme.shadow,
        padding: '1rem 1.1rem 1.1rem 1.1rem',
        color: '#ffffff',
        display: 'flex',
        gap: '0.85rem',
        alignItems: 'flex-start',
        overflow: 'hidden',
        pointerEvents: 'auto',
        animation: 'slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        transition: 'all 0.2s ease',
      }}
    >
      {/* Icon */}
      <div style={{ marginTop: '2px' }}>{icon}</div>

      {/* Text Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <h4
          style={{
            margin: 0,
            fontSize: '0.95rem',
            fontWeight: 700,
            color: '#ffffff',
            lineHeight: 1.3,
          }}
        >
          {item.title}
        </h4>
        {item.message && (
          <p
            style={{
              margin: '0.35rem 0 0 0',
              fontSize: '0.82rem',
              color: 'rgba(255, 255, 255, 0.78)',
              lineHeight: 1.45,
              wordBreak: 'break-word',
            }}
          >
            {item.message}
          </p>
        )}
      </div>

      {/* Close button */}
      <button
        onClick={() => onDismiss(item.id)}
        style={{
          background: 'transparent',
          border: 'none',
          color: 'rgba(255, 255, 255, 0.6)',
          cursor: 'pointer',
          padding: '0.2rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '6px',
          transition: 'color 0.15s',
          marginLeft: '0.25rem',
        }}
        onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
        onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(255, 255, 255, 0.6)')}
        title="Đóng thông báo"
      >
        <X size={16} />
      </button>

      {/* Progress Bar Animation */}
      {duration > 0 && (
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            height: '3px',
            background: theme.barColor,
            width: '100%',
            animation: `toastProgress ${duration}ms linear forwards`,
            transformOrigin: 'left',
          }}
        />
      )}
    </div>
  );
};

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: '1.5rem',
        right: '1.5rem',
        zIndex: 99999,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
        pointerEvents: 'none',
      }}
    >
      {toasts.map((toast) => (
        <ToastCard key={toast.id} item={toast} onDismiss={removeToast} />
      ))}
    </div>
  );
};
