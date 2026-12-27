import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  maxWidth?: string;
  showCloseButton?: boolean;
  /**
   * Chế độ đóng khi click vào nền ngoài:
   * - 'doubleClick': Phải click 2 lần (nhấp đúp) ra ngoài mới đóng form (mặc định)
   * - 'singleClick': 1 click ra ngoài là đóng
   * - 'none': Không đóng khi click ra ngoài, chỉ đóng bằng nút [X] hoặc ESC
   */
  backdropCloseMode?: 'doubleClick' | 'singleClick' | 'none';
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  children,
  maxWidth = '550px',
  showCloseButton = true,
  backdropCloseMode = 'doubleClick',
}) => {
  const lastClickTimeRef = useRef<number>(0);

  // Xử lý phím ESC
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  // Xử lý click ra vùng nền ngoài (Backdrop)
  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // Chỉ xử lý khi click trúng vào lớp nền bên ngoài, không phải nội dung bên trong modal
    if (e.target !== e.currentTarget) return;

    if (backdropCloseMode === 'none') {
      return;
    }

    if (backdropCloseMode === 'singleClick') {
      onClose();
      return;
    }

    // Chế độ 'doubleClick': Click 2 lần liên tiếp (< 500ms) mới đóng
    const now = Date.now();
    const elapsed = now - lastClickTimeRef.current;
    lastClickTimeRef.current = now;

    if (elapsed < 500) {
      lastClickTimeRef.current = 0;
      onClose();
    }
  };

  // Bổ sung sự kiện onDoubleClick của trình duyệt để đảm bảo độ nhạy khi nhấp đúp
  const handleBackdropDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;

    if (backdropCloseMode === 'doubleClick') {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      onClick={handleBackdropClick}
      onDoubleClick={handleBackdropDoubleClick}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        background: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1200,
        padding: '1.25rem',
        animation: 'fadeIn 0.2s ease-out',
        cursor: 'default'
      }}
    >
      <div
        className="bo-card"
        style={{
          width: '100%',
          maxWidth,
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 24px 60px rgba(15, 23, 42, 0.22)',
          border: '1px solid var(--border-color)',
          padding: 0,
          overflow: 'hidden',
          animation: 'scaleIn 0.2s ease-out'
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '1.15rem 1.45rem',
            borderBottom: '1px solid var(--border-color)',
            background: '#f8fafc'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {icon && (
              <div
                style={{
                  color: 'var(--accent-color)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                {icon}
              </div>
            )}
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                {title}
              </h3>
              {subtitle && (
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0.2rem 0 0 0' }}>
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {showCloseButton && (
            <button
              onClick={onClose}
              type="button"
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: '0.4rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#ff4d4d';
                e.currentTarget.style.borderColor = 'rgba(255, 77, 77, 0.4)';
                e.currentTarget.style.background = 'rgba(255, 77, 77, 0.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = 'var(--text-muted)';
                e.currentTarget.style.borderColor = 'var(--border-color)';
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
              }}
              title="Đóng form (ESC)"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Modal Body */}
        <div
          style={{
            padding: '1.5rem',
            overflowY: 'auto',
            flex: 1
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};
