/**
 * Standard Unit Definitions and Measurement Utilities for Restaurant ERP
 * Quán triệt hệ thống đơn vị tính & định lượng nguyên vật liệu toàn diện cho Nhà hàng & F&B
 */

export interface UnitDefinition {
  code: string;
  name: string;
  category: 'weight' | 'volume' | 'package' | 'count';
  baseUnit: string;
  conversionToBase: number; // e.g. 1 g = 0.001 kg, 1 ml = 0.001 lít
}

export const UNIT_CATEGORIES = [
  {
    category: 'weight',
    label: '⚖️ Khối lượng / Cân nặng',
    units: [
      { code: 'kg', name: 'Kilogram (kg)', baseUnit: 'kg', conversionToBase: 1 },
      { code: 'g', name: 'Gram (g)', baseUnit: 'kg', conversionToBase: 0.001 },
      { code: 'lạng', name: 'Lạng (100g)', baseUnit: 'kg', conversionToBase: 0.1 },
      { code: 'mg', name: 'Milligram (mg)', baseUnit: 'kg', conversionToBase: 0.000001 },
      { code: 'yến', name: 'Yến (10kg)', baseUnit: 'kg', conversionToBase: 10 },
      { code: 'tạ', name: 'Tạ (100kg)', baseUnit: 'kg', conversionToBase: 100 }
    ]
  },
  {
    category: 'volume',
    label: '🧪 Thể tích / Dung tích lỏng',
    units: [
      { code: 'lít', name: 'Lít (l)', baseUnit: 'lít', conversionToBase: 1 },
      { code: 'ml', name: 'Millilit (ml)', baseUnit: 'lít', conversionToBase: 0.001 },
      { code: 'cl', name: 'Centilit (cl)', baseUnit: 'lít', conversionToBase: 0.01 },
      { code: 'muỗng canh', name: 'Muỗng canh / Thìa súp (~15ml)', baseUnit: 'lít', conversionToBase: 0.015 },
      { code: 'muỗng cà phê', name: 'Muỗng cà phê (~5ml)', baseUnit: 'lít', conversionToBase: 0.005 },
      { code: 'chén', name: 'Chén / Bát (~200ml)', baseUnit: 'lít', conversionToBase: 0.2 },
      { code: 'giọt', name: 'Giọt (~0.05ml)', baseUnit: 'lít', conversionToBase: 0.00005 }
    ]
  },
  {
    category: 'package',
    label: '📦 Quy cách đóng gói & Đồ uống',
    units: [
      { code: 'lon', name: 'Lon (Can)', baseUnit: 'lon', conversionToBase: 1 },
      { code: 'chai', name: 'Chai (Bottle)', baseUnit: 'chai', conversionToBase: 1 },
      { code: 'thùng', name: 'Thùng (Carton/Box)', baseUnit: 'thùng', conversionToBase: 1 },
      { code: 'két', name: 'Két bia (24 chai/lon)', baseUnit: 'két', conversionToBase: 1 },
      { code: 'lốc', name: 'Lốc (6 lon/chai)', baseUnit: 'lốc', conversionToBase: 1 },
      { code: 'hộp', name: 'Hộp (Box/Pack)', baseUnit: 'hộp', conversionToBase: 1 },
      { code: 'gói', name: 'Gói (Pouch/Sachet)', baseUnit: 'gói', conversionToBase: 1 },
      { code: 'hũ', name: 'Hũ / Keo (Jar)', baseUnit: 'hũ', conversionToBase: 1 },
      { code: 'túi', name: 'Túi / Bịch (Bag)', baseUnit: 'túi', conversionToBase: 1 },
      { code: 'khay', name: 'Khay (Tray)', baseUnit: 'khay', conversionToBase: 1 },
      { code: 'bao', name: 'Bao (Sack 25kg/50kg)', baseUnit: 'bao', conversionToBase: 1 },
      { code: 'can', name: 'Can (Can 5L/10L/20L)', baseUnit: 'can', conversionToBase: 1 },
      { code: 'thanh', name: 'Thanh / Cây bơ, chocolate', baseUnit: 'thanh', conversionToBase: 1 }
    ]
  },
  {
    category: 'count',
    label: '🔢 Đếm số lượng, Nông hải sản & Thành phẩm',
    units: [
      { code: 'quả', name: 'Quả / Trái (Piece)', baseUnit: 'quả', conversionToBase: 1 },
      { code: 'củ', name: 'Củ (Hành, tỏi, gừng, nghệ...)', baseUnit: 'củ', conversionToBase: 1 },
      { code: 'tép', name: 'Tép / Nhánh (Tỏi, sả, thì là...)', baseUnit: 'tép', conversionToBase: 1 },
      { code: 'con', name: 'Con (Cua, cá, tôm lớn, gà...)', baseUnit: 'con', conversionToBase: 1 },
      { code: 'bó', name: 'Bó (Rau thơm, hành lá...)', baseUnit: 'bó', conversionToBase: 1 },
      { code: 'cây', name: 'Cây (Sả cây, rau xà lách...)', baseUnit: 'cây', conversionToBase: 1 },
      { code: 'miếng', name: 'Miếng / Lát (Slice/Piece)', baseUnit: 'miếng', conversionToBase: 1 },
      { code: 'lá', name: 'Lá (Lá chanh, quế, rong biển...)', baseUnit: 'lá', conversionToBase: 1 },
      { code: 'khoanh', name: 'Khoanh (Mực, hành tây...)', baseUnit: 'khoanh', conversionToBase: 1 },
      { code: 'viên', name: 'Viên (Bò viên, đá viên...)', baseUnit: 'viên', conversionToBase: 1 },
      { code: 'cuốn', name: 'Cuốn (Gỏi cuốn, nem rán...)', baseUnit: 'cuốn', conversionToBase: 1 },
      { code: 'phần', name: 'Phần / Suất (Portion)', baseUnit: 'phần', conversionToBase: 1 },
      { code: 'đĩa', name: 'Đĩa (Plate)', baseUnit: 'đĩa', conversionToBase: 1 },
      { code: 'tô', name: 'Tô / Bát (Bowl)', baseUnit: 'tô', conversionToBase: 1 },
      { code: 'ly', name: 'Ly / Cốc (Glass/Cup)', baseUnit: 'ly', conversionToBase: 1 }
    ]
  }
];

export const ALL_UNITS = UNIT_CATEGORIES.flatMap((c) => c.units);

/**
 * Get standard unit object by code
 */
export const findUnitDef = (unitCode: string): UnitDefinition | undefined => {
  const norm = (unitCode || '').toLowerCase().trim();
  return ALL_UNITS.find((u) => u.code.toLowerCase() === norm);
};

/**
 * Convert quantity and calculate item cost accurately based on unit conversion
 * E.g., if raw material is stored with unit 'kg' and cost 280,000đ/kg:
 * - Recipe dosage of 200 'g' will convert to 0.2 kg -> Cost = 56,000đ.
 * - Recipe dosage of 2 'lạng' will convert to 0.2 kg -> Cost = 56,000đ.
 * - Recipe dosage of 100 'ml' with raw material cost 90,000đ/lít -> Cost = 9,000đ.
 * - Recipe dosage of 2 'muỗng canh' (~30ml) with cost 100,000đ/lít -> Cost = 3,000đ.
 * - Recipe dosage of 1 'lon' with cost 432,000đ/thùng (24 lon) -> Cost = 18,000đ.
 */
export const calculateBOMItemCost = (
  dosageQuantity: number,
  dosageUnit: string,
  materialUnit: string,
  materialCostPerUnit: number
): number => {
  const normDosage = (dosageUnit || '').toLowerCase().trim();
  const normMaterial = (materialUnit || '').toLowerCase().trim();
  const cost = Number(materialCostPerUnit) || 0;
  const qty = Number(dosageQuantity) || 0;

  if (qty <= 0 || cost <= 0) return 0;

  // 1. Same unit -> Direct multiplication
  if (normDosage === normMaterial) {
    return qty * cost;
  }

  // 2. Weight conversions (Base: kg)
  // g <-> kg
  if (normDosage === 'g' && (normMaterial === 'kg' || normMaterial === 'kilogram')) {
    return (qty / 1000) * cost;
  }
  if ((normDosage === 'kg' || normDosage === 'kilogram') && normMaterial === 'g') {
    return qty * 1000 * cost;
  }
  // lạng <-> kg
  if (normDosage === 'lạng' && (normMaterial === 'kg' || normMaterial === 'kilogram')) {
    return (qty / 10) * cost;
  }
  if (normDosage === 'g' && normMaterial === 'lạng') {
    return (qty / 100) * cost;
  }
  // mg <-> kg / g
  if (normDosage === 'mg' && (normMaterial === 'kg' || normMaterial === 'kilogram')) {
    return (qty / 1000000) * cost;
  }
  if (normDosage === 'mg' && normMaterial === 'g') {
    return (qty / 1000) * cost;
  }

  // 3. Volume conversions (Base: lít)
  const isLitMat = normMaterial === 'lít' || normMaterial === 'lit' || normMaterial === 'l';
  const isLitDosage = normDosage === 'lít' || normDosage === 'lit' || normDosage === 'l';

  if (normDosage === 'ml' && isLitMat) {
    return (qty / 1000) * cost;
  }
  if (isLitDosage && normMaterial === 'ml') {
    return qty * 1000 * cost;
  }
  if (normDosage === 'cl' && isLitMat) {
    return (qty / 100) * cost;
  }
  if (normDosage === 'muỗng canh' && isLitMat) {
    return (qty * 0.015) * cost;
  }
  if (normDosage === 'muỗng cà phê' && isLitMat) {
    return (qty * 0.005) * cost;
  }
  if (normDosage === 'chén' && isLitMat) {
    return (qty * 0.2) * cost;
  }

  // 4. Packaging conversions (thùng / két / lốc <-> lon / chai)
  if ((normDosage === 'lon' || normDosage === 'chai') && (normMaterial === 'thùng' || normMaterial === 'két')) {
    // Standard 24 cans/bottles per carton/crate
    return (qty / 24) * cost;
  }
  if (normDosage === 'lốc' && (normMaterial === 'thùng' || normMaterial === 'két')) {
    // 6 cans per pack, 4 packs per carton
    return (qty / 4) * cost;
  }
  if ((normDosage === 'lon' || normDosage === 'chai') && normMaterial === 'lốc') {
    // 6 per pack
    return (qty / 6) * cost;
  }

  // Default fallback if no conversion rule found
  return qty * cost;
};
