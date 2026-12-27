import React from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';

export type StatTone = 'blue' | 'emerald' | 'amber' | 'rose' | 'teal';

interface StatCardProps {
  label: string;
  value: string;
  icon: React.ReactNode;
  tone?: StatTone;
  trend?: 'up' | 'down';
  changePercent?: number;
  footnote?: string;
}

const TONE_STYLES: Record<StatTone, { bg: string; fg: string; border: string }> = {
  blue: { bg: '#eff6ff', fg: '#2563eb', border: '#dbeafe' },
  emerald: { bg: '#ecfdf5', fg: '#059669', border: '#d1fae5' },
  amber: { bg: '#fffbeb', fg: '#d97706', border: '#fef3c7' },
  rose: { bg: '#fff1f2', fg: '#e11d48', border: '#ffe4e6' },
  teal: { bg: '#f0fdfa', fg: '#0d9488', border: '#ccfbf1' }
};

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon,
  tone = 'blue',
  trend,
  changePercent,
  footnote
}) => {
  const palette = TONE_STYLES[tone];

  return (
    <div
      className="bo-card"
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: '1rem',
        padding: '1.25rem 1.35rem'
      }}
    >
      <div style={{ minWidth: 0 }}>
        <span
          style={{
            display: 'block',
            fontSize: '0.74rem',
            color: 'var(--text-muted)',
            textTransform: 'uppercase',
            fontWeight: 700,
            letterSpacing: '0.6px'
          }}
        >
          {label}
        </span>
        <div
          style={{
            fontSize: '1.55rem',
            fontWeight: 800,
            color: 'var(--text-primary)',
            margin: '0.45rem 0 0.4rem 0',
            lineHeight: 1.15,
            wordBreak: 'break-word'
          }}
        >
          {value}
        </div>
        {trend && typeof changePercent === 'number' ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.15rem',
                padding: '0.12rem 0.45rem',
                borderRadius: '999px',
                fontWeight: 700,
                background: trend === 'up' ? '#ecfdf5' : '#fff1f2',
                color: trend === 'up' ? '#047857' : '#be123c'
              }}
            >
              {trend === 'up' ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
              {Math.abs(changePercent)}%
            </span>
            <span style={{ color: 'var(--text-muted)' }}>
              {footnote || 'so với kỳ trước'}
            </span>
          </div>
        ) : (
          footnote && (
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {footnote}
            </span>
          )
        )}
      </div>

      <div
        style={{
          width: '44px',
          height: '44px',
          borderRadius: '12px',
          background: palette.bg,
          border: `1px solid ${palette.border}`,
          color: palette.fg,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0
        }}
      >
        {icon}
      </div>
    </div>
  );
};
