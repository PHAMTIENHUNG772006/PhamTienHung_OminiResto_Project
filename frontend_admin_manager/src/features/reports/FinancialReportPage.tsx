import React from 'react';
import { useReports } from '@/hooks/queries/useReports';
import { formatCurrency } from '@/utils/formatCurrency';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { LoadingState } from '@/components/ui/StateViews';
import { TrendingUp, Award, Activity, Percent, Lightbulb } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';

const formatTooltipCurrency = (
  value: number | string | ReadonlyArray<number | string> | undefined
): string => {
  const numeric = Array.isArray(value) ? Number(value[0]) : Number(value ?? 0);
  return formatCurrency(Number.isFinite(numeric) ? numeric : 0);
};

export const FinancialReportPage: React.FC = () => {
  const { financialSummary, isLoadingFinancial } = useReports('month');

  if (isLoadingFinancial || !financialSummary) {
    return <LoadingState message="Đang tải báo cáo tài chính chi tiết..." />;
  }

  const revenue = financialSummary.metrics[0]?.value ?? 0;
  const foodCost = financialSummary.metrics[1]?.value ?? 0;
  const laborCost = financialSummary.metrics[2]?.value ?? 0;
  const netProfit = financialSummary.metrics[3]?.value ?? 0;
  const marginPercent = revenue > 0 ? Math.round((netProfit / revenue) * 100) : 0;
  const foodCostRatio = revenue > 0 ? Math.round((foodCost / revenue) * 100) : 0;

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <PageHeader
        eyebrow="Admin · Tài chính & P&L"
        title="Báo Cáo Tài Chính Chi Tiết"
        subtitle="Báo cáo kết quả hoạt động kinh doanh (P&L), phân tích doanh thu và kiểm soát tỷ lệ giá vốn thực phẩm."
        icon={<TrendingUp size={22} />}
      />

      {/* Financial KPI Grid */}
      <div className="bo-kpi-grid">
        <StatCard
          label="Doanh Thu Thuần"
          value={formatCurrency(revenue)}
          icon={<TrendingUp size={22} />}
          tone="blue"
          footnote="Tổng doanh thu bán hàng ghi nhận"
        />
        <StatCard
          label="Tổng Chi Phí (BOM + HRM)"
          value={formatCurrency(foodCost + laborCost)}
          icon={<Activity size={22} />}
          tone="rose"
          footnote={`Tỷ lệ Food Cost: ${foodCostRatio}% doanh thu`}
        />
        <StatCard
          label="Lợi Nhuận Ròng"
          value={formatCurrency(netProfit)}
          icon={<Award size={22} />}
          tone="emerald"
          footnote="Lợi nhuận trước thuế kỳ hiện tại"
        />
        <StatCard
          label="Tỷ Suất Lợi Nhuận Ròng"
          value={`${marginPercent}%`}
          icon={<Percent size={22} />}
          tone="amber"
          footnote={marginPercent >= 20 ? 'Sức khỏe tài chính tích cực' : 'Cần tối ưu thêm chi phí'}
        />
      </div>

      {/* Comparative Chart & P&L Breakdown */}
      <div className="bo-split-grid-equal">
        <div className="bo-card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>
              So Sánh Doanh Thu — Chi Phí — Lợi Nhuận
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0.15rem 0 0 0' }}>
              Tổng hợp theo từng tháng (triệu VND)
            </p>
          </div>
          <div style={{ flex: 1, minHeight: '310px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={financialSummary.chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} tickLine={false} axisLine={{ stroke: '#e2e8f0' }} />
                <YAxis
                  stroke="#64748b"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val: number) => `${Math.round(val / 1000000)}M`}
                />
                <Tooltip
                  formatter={formatTooltipCurrency}
                  contentStyle={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    boxShadow: '0 10px 25px rgba(15, 23, 42, 0.1)'
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
                <Bar dataKey="revenue" name="Doanh thu" fill="#2563eb" radius={[6, 6, 0, 0]} />
                <Bar dataKey="cost" name="Chi phí vận hành" fill="#e11d48" radius={[6, 6, 0, 0]} />
                <Bar dataKey="profit" name="Lợi nhuận" fill="#059669" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* P&L Statement */}
        <div className="bo-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          <div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>
              Báo Cáo Kết Quả Kinh Doanh (P&amp;L)
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0.15rem 0 0 0' }}>
              Chi tiết các khoản thu chi chính trong kỳ
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '0.75rem 0.85rem',
                borderRadius: '10px',
                background: '#eff6ff',
                marginBottom: '0.35rem'
              }}
            >
              <span style={{ fontWeight: 700, color: '#1e3a8a' }}>Doanh thu hoạt động bán hàng</span>
              <span style={{ fontWeight: 800, color: '#1d4ed8' }}>{formatCurrency(revenue)}</span>
            </div>

            {[
              { label: 'Chi phí giá vốn thực phẩm (BOM)', amount: foodCost },
              { label: 'Chi phí nhân sự vận hành (HRM)', amount: laborCost },
              { label: 'Chi phí mặt bằng & tiện ích (ước tính 10%)', amount: revenue * 0.1 },
              { label: 'Chi phí tiếp thị & khuyến mãi (ước tính 5%)', amount: revenue * 0.05 }
            ].map((row) => (
              <div
                key={row.label}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '0.68rem 0.85rem',
                  borderBottom: '1px solid #f1f5f9',
                  fontSize: '0.88rem'
                }}
              >
                <span style={{ color: 'var(--text-secondary)' }}>- {row.label}</span>
                <span style={{ color: '#be123c', fontWeight: 600 }}>-{formatCurrency(row.amount)}</span>
              </div>
            ))}

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.85rem 0.9rem',
                borderRadius: '12px',
                background: '#ecfdf5',
                border: '1px solid #a7f3d0',
                marginTop: '0.65rem'
              }}
            >
              <span style={{ fontWeight: 800, color: '#065f46', textTransform: 'uppercase', fontSize: '0.84rem' }}>
                Lợi Nhuận Ròng Trước Thuế
              </span>
              <span style={{ fontWeight: 800, color: '#047857', fontSize: '1.15rem' }}>
                {formatCurrency(netProfit)}
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.65rem',
              background: '#f8fafc',
              border: '1px solid var(--border-color)',
              borderRadius: '12px',
              padding: '0.95rem 1rem',
              fontSize: '0.83rem',
              lineHeight: 1.55,
              color: 'var(--text-secondary)',
              marginTop: 'auto'
            }}
          >
            <Lightbulb size={18} style={{ color: '#d97706', flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong style={{ color: 'var(--text-primary)' }}>Nhận định quản trị:</strong> Tỷ suất lợi nhuận ròng đạt{' '}
              <strong>{marginPercent}%</strong>. Duy trì tỷ lệ giá vốn thực phẩm (BOM) dưới ngưỡng 35% sẽ giúp tối ưu biên lợi nhuận theo từng chi nhánh.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
