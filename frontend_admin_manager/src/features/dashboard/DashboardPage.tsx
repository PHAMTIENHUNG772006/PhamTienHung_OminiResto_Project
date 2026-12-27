import React from 'react';
import { useReports } from '@/hooks/queries/useReports';
import { useOrders } from '@/hooks/queries/useOrders';
import { formatCurrency } from '@/utils/formatCurrency';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard, StatTone } from '@/components/ui/StatCard';
import { LoadingState } from '@/components/ui/StateViews';
import {
  TrendingUp,
  ShoppingBag,
  DollarSign,
  Users,
  LayoutDashboard,
  CalendarClock
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Cell,
  Pie
} from 'recharts';

const EXPENSE_COLORS = ['#2563eb', '#059669', '#d97706', '#e11d48', '#7c3aed'];

const formatTooltipValue = (
  value: number | string | ReadonlyArray<number | string> | undefined
): string => {
  const numeric = Array.isArray(value) ? Number(value[0]) : Number(value ?? 0);
  return formatCurrency(Number.isFinite(numeric) ? numeric : 0);
};

export const DashboardPage: React.FC = () => {
  const { financialSummary, isLoadingFinancial } = useReports('month');
  const { tables, orders } = useOrders();

  if (isLoadingFinancial || !financialSummary) {
    return <LoadingState message="Đang tải dữ liệu thống kê tổng quan..." />;
  }

  const activeTablesCount = tables.filter((t) => t.status === 'occupied').length;
  const totalTablesCount = tables.length;
  const newOrdersCount = orders.filter((o) => o.status === 'pending').length;

  const getMetricPresentation = (index: number): { tone: StatTone; icon: React.ReactNode } => {
    if (index === 0) return { tone: 'blue', icon: <DollarSign size={22} /> };
    if (index === 3) return { tone: 'emerald', icon: <TrendingUp size={22} /> };
    if (index === 1) return { tone: 'amber', icon: <ShoppingBag size={22} /> };
    return { tone: 'rose', icon: <ShoppingBag size={22} /> };
  };

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <PageHeader
        eyebrow="Admin · Tổng quan điều hành"
        title="Bảng Thống Kê Tổng Quan"
        subtitle="Theo dõi doanh thu, chi phí nguyên liệu (BOM), lợi nhuận ròng và tình trạng phục vụ trực tiếp."
        icon={<LayoutDashboard size={22} />}
        actions={
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              background: '#ffffff',
              padding: '0.5rem 0.9rem',
              borderRadius: '10px',
              border: '1px solid var(--border-color)',
              fontSize: '0.84rem',
              color: 'var(--text-secondary)',
              fontWeight: 500
            }}
          >
            <CalendarClock size={15} style={{ color: 'var(--accent-color)' }} />
            <span>Kỳ dữ liệu:</span>
            <strong style={{ color: 'var(--text-primary)' }}>Tháng hiện tại</strong>
          </div>
        }
      />

      {/* KPI Cards Grid */}
      <div className="bo-kpi-grid">
        {financialSummary.metrics.map((metric, index) => {
          const presentation = getMetricPresentation(index);
          return (
            <StatCard
              key={metric.label}
              label={metric.label}
              value={formatCurrency(metric.value)}
              icon={presentation.icon}
              tone={presentation.tone}
              trend={metric.trend}
              changePercent={metric.changePercent}
              footnote="so với tháng trước"
            />
          );
        })}

        <StatCard
          label="Bàn Đang Phục Vụ"
          value={`${activeTablesCount} / ${totalTablesCount}`}
          icon={<Users size={22} />}
          tone="teal"
          footnote={`Đang chờ xử lý: ${newOrdersCount} đơn hàng`}
        />
      </div>

      {/* Analytics Charts */}
      <div className="bo-split-grid-2-1">
        {/* Revenue & Profit Trend */}
        <div className="bo-card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>
                Xu Hướng Doanh Thu &amp; Lợi Nhuận
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0.15rem 0 0 0' }}>
                Biến động 6 tháng gần nhất (đơn vị: triệu VND)
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', fontSize: '0.78rem', fontWeight: 600 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-secondary)' }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: '#2563eb' }} />
                Doanh thu
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-secondary)' }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: '#059669' }} />
                Lợi nhuận ròng
              </span>
            </div>
          </div>

          <div style={{ flex: 1, minHeight: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={financialSummary.chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="boColorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="boColorProfit" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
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
                  formatter={formatTooltipValue}
                  contentStyle={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    boxShadow: '0 10px 25px rgba(15, 23, 42, 0.1)',
                    color: '#0f172a'
                  }}
                  labelStyle={{ color: '#0f172a', fontWeight: 700, marginBottom: '0.25rem' }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Doanh thu"
                  stroke="#2563eb"
                  fillOpacity={1}
                  fill="url(#boColorRevenue)"
                  strokeWidth={2.5}
                />
                <Area
                  type="monotone"
                  dataKey="profit"
                  name="Lợi nhuận ròng"
                  stroke="#059669"
                  fillOpacity={1}
                  fill="url(#boColorProfit)"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Operating Cost Breakdown */}
        <div className="bo-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          <div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>
              Cơ Cấu Chi Phí Vận Hành
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0.15rem 0 0 0' }}>
              Tỷ trọng chi phí trên tổng doanh thu
            </p>
          </div>

          <div style={{ flex: 1, minHeight: '200px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={financialSummary.operatingExpenses}
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={84}
                  paddingAngle={4}
                  dataKey="amount"
                >
                  {financialSummary.operatingExpenses.map((entry, index) => (
                    <Cell key={entry.name} fill={EXPENSE_COLORS[index % EXPENSE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={formatTooltipValue}
                  contentStyle={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    boxShadow: '0 10px 25px rgba(15, 23, 42, 0.1)'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
            {financialSummary.operatingExpenses.slice(0, 5).map((expense, index) => (
              <div
                key={expense.name}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.84rem',
                  padding: '0.4rem 0.55rem',
                  borderRadius: '8px',
                  background: '#f8fafc'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                  <span
                    style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      backgroundColor: EXPENSE_COLORS[index % EXPENSE_COLORS.length],
                      flexShrink: 0
                    }}
                  />
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>{expense.name}</span>
                </div>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{expense.percentage}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
