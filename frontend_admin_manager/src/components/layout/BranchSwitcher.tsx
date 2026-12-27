import React, { useEffect, useRef, useState } from 'react';
import { useBranch } from '@/hooks/useBranch';
import { Check, ChevronDown, MapPin } from 'lucide-react';

export const BranchSwitcher: React.FC = () => {
  const { currentBranchId, activeBranch, branches, setCurrentBranch } = useBranch();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Close dropdown when clicking outside so keyboard/mouse users don't lose click targets
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          background: '#f8fafc',
          border: `1px solid ${isOpen ? 'var(--accent-color)' : 'var(--border-strong)'}`,
          padding: '0.48rem 0.9rem',
          borderRadius: '10px',
          color: 'var(--text-primary)',
          cursor: 'pointer',
          fontWeight: 600,
          fontSize: '0.86rem',
          fontFamily: 'inherit',
          transition: 'all 0.16s ease'
        }}
      >
        <MapPin size={15} style={{ color: 'var(--accent-color)', flexShrink: 0 }} />
        <span
          style={{
            maxWidth: '180px',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}
        >
          {activeBranch?.name || 'Chọn chi nhánh'}
        </span>
        <ChevronDown
          size={14}
          style={{
            color: 'var(--text-muted)',
            transform: isOpen ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.16s ease'
          }}
        />
      </button>

      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            background: '#ffffff',
            border: '1px solid var(--border-color)',
            borderRadius: '14px',
            boxShadow: 'var(--shadow-lg)',
            width: '310px',
            zIndex: 1000,
            overflow: 'hidden',
            padding: '0.45rem 0',
            animation: 'fadeIn 0.16s ease-out'
          }}
        >
          <div
            style={{
              fontSize: '0.7rem',
              textTransform: 'uppercase',
              color: 'var(--text-muted)',
              fontWeight: 700,
              padding: '0.45rem 1rem 0.35rem 1rem',
              letterSpacing: '0.8px',
              borderBottom: '1px solid #f1f5f9'
            }}
          >
            Chuyển đổi chi nhánh ({branches.length})
          </div>

          <div style={{ maxHeight: '280px', overflowY: 'auto' }}>
            {branches.map((branch) => {
              const isSelected = branch.id === currentBranchId;
              return (
                <button
                  key={branch.id}
                  type="button"
                  className="bo-dropdown-item"
                  onClick={() => {
                    setCurrentBranch(branch.id);
                    setIsOpen(false);
                    window.location.reload();
                  }}
                  style={{
                    background: isSelected ? '#eff6ff' : 'transparent',
                    color: isSelected ? '#1d4ed8' : 'var(--text-primary)'
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem', minWidth: 0 }}>
                    <span
                      style={{
                        fontWeight: isSelected ? 700 : 600,
                        fontSize: '0.86rem',
                        color: isSelected ? '#1d4ed8' : 'var(--text-primary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {branch.name}
                    </span>
                    <span
                      style={{
                        fontSize: '0.74rem',
                        color: 'var(--text-muted)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {branch.address}
                    </span>
                  </div>
                  {isSelected && <Check size={16} style={{ color: '#2563eb', flexShrink: 0 }} />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
