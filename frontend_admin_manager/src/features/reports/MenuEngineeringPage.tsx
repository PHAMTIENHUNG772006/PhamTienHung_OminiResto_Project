import React from 'react';
import { useReports } from '@/hooks/queries/useReports';
import { formatCurrency } from '@/utils/formatCurrency';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { LoadingState } from '@/components/ui/StateViews';
import { Star, Swords, HelpCircle, AlertOctagon, PieChart } from 'lucide-react';

interface QuadrantConfig {
  key: 'Star' | 'Puzzle' | 'Plowhorse' | 'Dog';
  title: string;
  tag: string;
  strategy: string;
  accent: string;
  softBg: string;
  border: string;
  icon: React.ReactNode;
}

const QUADRANTS: QuadrantConfig[] = [
  {
    key: 'Star',
    title: 'STARS (Ngôi Sao)',
    tag: 'Lợi nhuận cao · Bán chạy',
    strategy: 'Giữ vững chất lượng ổn định, đặt ở vị trí nổi bật nhất trên thực đơn và có thể điều chỉnh giá nhẹ.',
    accent: '#047857',
    softBg: '#ecfdf5',
    border: '#a7f3d0',
    icon: <Star size={18} />
  },
  {
    key: 'Puzzle',
    title: 'PUZZLES (Câu Đố)',
    tag: 'Lợi nhuận cao · Bán chậm',
    strategy: 'Đẩy mạnh gợi ý từ nhân viên, đặt lại tên/hình ảnh hấp dẫn hơn hoặc bán kèm combo để tăng lượng tiêu thụ.',
    accent: '#1d4ed8',
    softBg: '#eff6ff',
    border: '#bfdbfe',
    icon: <HelpCircle size={18} />
  },
  {
    key: 'Plowhorse',
    title: 'PLOWHORSES (Dã Tràng)',
    tag: 'Lợi nhuận thấp · Bán chạy',
    strategy: 'Tối ưu giá vốn BOM (nhà cung cấp, định lượng) hoặc ghép combo cùng đồ uống biên lợi nhuận cao.',
    accent: '#b45309',
    softBg: '#fffbeb',
    border: '#fde68a',
    icon: <Swords size={18} />
  },
  {
    key: 'Dog',
    title: 'DOGS (Cần Cải Thiện)',
    tag: 'Lợi nhuận thấp · Bán chậm',
    strategy: 'Cân nhắc thay thế nguyên liệu tối ưu chi phí hoặc loại khỏi thực đơn để nhường chỗ cho món hiệu quả hơn.',
    accent: '#be123c',
    softBg: '#fff1f2',
    border: '#fecdd3',
    icon: <AlertOctagon size={18} />
  }
];

export const MenuEngineeringPage: React.FC = () => {
  const { menuEngineeringData, isLoadingMenuEngineering } = useReports();

  if (isLoadingMenuEngineering) {
    return <LoadingState message="Đang tải báo cáo phân tích thực đơn (Menu Engineering)..." />;
  }

  const countByCategory = (category: QuadrantConfig['key']) =>
    menuEngineeringData.filter((item) => item.category === category).length;

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <PageHeader
        eyebrow="Admin · Tối ưu thực đơn"
        title="Ma Trận Thực Đơn (Menu Engineering)"
        subtitle="Phân tích độ phổ biến (lượng bán) và biên lợi nhuận từng món để ra quyết định giá và cơ cấu thực đơn."
        icon={<PieChart size={22} />}
      />

      {/* Summary KPI Strip */}
      <div className="bo-kpi-grid">
        <StatCard label="Stars (Ngôi Sao)" value={`${countByCategory('Star')} món`} icon={<Star size={20} />} tone="emerald" footnote="Ưu tiên giữ chất lượng & nổi bật" />
        <StatCard label="Puzzles (Tiềm Năng)" value={`${countByCategory('Puzzle')} món`} icon={<HelpCircle size={20} />} tone="blue" footnote="Đẩy mạnh truyền thông & upsell" />
        <StatCard label="Plowhorses (Kéo Khách)" value={`${countByCategory('Plowhorse')} món`} icon={<Swords size={20} />} tone="amber" footnote="Cần tối ưu định mức BOM" />
        <StatCard label="Dogs (Cần Loại/Sửa)" value={`${countByCategory('Dog')} món`} icon={<AlertOctagon size={20} />} tone="rose" footnote="Xem xét tinh gọn thực đơn" />
      </div>

      {/* 4-Quadrant Matrix */}
      <div className="bo-split-grid-equal">
        {QUADRANTS.map((quadrant) => {
          const items = menuEngineeringData.filter((item) => item.category === quadrant.key);
          return (
            <div
              key={quadrant.key}
              className="bo-card"
              style={{
                borderTop: `3px solid ${quadrant.accent}`,
                display: 'flex',
                flexDirection: 'column',
                gap: '0.9rem',
                minHeight: '260px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <h3 style={{ fontSize: '1rem', color: quadrant.accent, display: 'flex', alignItems: 'center', gap: '0.45rem', margin: 0 }}>
                  {quadrant.icon}
                  <span>{quadrant.title}</span>
                </h3>
                <span
                  style={{
                    fontSize: '0.72rem',
                    background: quadrant.softBg,
                    color: quadrant.accent,
                    border: `1px solid ${quadrant.border}`,
                    padding: '0.22rem 0.65rem',
                    borderRadius: '999px',
                    fontWeight: 700
                  }}
                >
                  {quadrant.tag}
                </span>
              </div>

              <p
                style={{
                  fontSize: '0.82rem',
                  color: 'var(--text-secondary)',
                  background: '#f8fafc',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '10px',
                  margin: 0
                }}
              >
                <strong style={{ color: 'var(--text-primary)' }}>Chiến lược:</strong> {quadrant.strategy}
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', flex: 1 }}>
                {items.length === 0 ? (
                  <div style={{ fontSize: '0.83rem', color: 'var(--text-muted)', padding: '0.75rem 0' }}>
                    Chưa có món ăn nào thuộc nhóm này.
                  </div>
                ) : (
                  items.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.75rem',
                        fontSize: '0.85rem',
                        background: '#ffffff',
                        border: '1px solid #f1f5f9',
                        padding: '0.6rem 0.8rem',
                        borderRadius: '10px'
                      }}
                    >
                      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{item.name}</span>
                      <span style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                        Bán: <strong>{item.salesVolume}</strong> · Biên:{' '}
                        <strong style={{ color: quadrant.accent }}>{formatCurrency(item.profitMargin)}</strong>
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Detailed Menu Performance Table */}
      <div className="bo-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '1.15rem 1.4rem', borderBottom: '1px solid var(--border-color)' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>
            Bảng Tổng Hợp Chi Tiết Thực Đơn ({menuEngineeringData.length} món)
          </h3>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="custom-table" style={{ minWidth: '720px' }}>
            <thead>
              <tr>
                <th>Món Ăn</th>
                <th>Đơn Giá Bán</th>
                <th>Lượng Bán Ra</th>
                <th>Doanh Số Ước Tính</th>
                <th>Lợi Nhuận / Đơn Vị</th>
                <th>Phân Loại Ma Trận</th>
              </tr>
            </thead>
            <tbody>
              {menuEngineeringData.map((item) => (
                <tr key={item.id}>
                  <td>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{item.name}</span>
                  </td>
                  <td>{formatCurrency(item.price)}</td>
                  <td>{item.salesVolume} phần</td>
                  <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                    {formatCurrency(item.price * item.salesVolume)}
                  </td>
                  <td>
                    <span style={{ fontWeight: 700, color: '#047857' }}>{formatCurrency(item.profitMargin)}</span>
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        item.category === 'Star'
                          ? 'badge-success'
                          : item.category === 'Puzzle'
                            ? 'badge-info'
                            : item.category === 'Plowhorse'
                              ? 'badge-warning'
                              : 'badge-danger'
                      }`}
                    >
                      {item.category === 'Star'
                        ? 'Star (Ngôi Sao)'
                        : item.category === 'Puzzle'
                          ? 'Puzzle (Câu Đố)'
                          : item.category === 'Plowhorse'
                            ? 'Plowhorse (Dã Tràng)'
                            : 'Dog (Cần Cải Thiện)'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
