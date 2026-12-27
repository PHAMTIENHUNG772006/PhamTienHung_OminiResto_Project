import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useInventory } from '../../hooks/queries/useInventory';
import { formatCurrency } from '../../utils/formatCurrency';
import { calculateBOMItemCost, UNIT_CATEGORIES } from '@/utils/unitHelpers';
import { extractErrorMessage } from '@/utils/errorHelpers';
import { toast } from '@/stores/toastStore';
import { uploadImageApi } from '../../api/upload.api';
import { BOMItem, Recipe } from '../../types/inventory.types';
import {
  ChefHat,
  Plus,
  Trash2,
  Save,
  Search,
  CheckCircle2,
  AlertTriangle,
  Percent,
  Utensils,
  Layers,
  X,
  Upload,
  RefreshCw,
  Sparkles,
  ChevronRight
} from 'lucide-react';

const CATEGORIES = [
  'Tất cả',
  'Lẩu',
  'Nướng',
  'Hải sản',
  'Món chính',
  'Khai vị',
  'Đồ ăn vặt',
  'Đồ uống',
  'Tráng miệng'
];

export const RecipeEditorPage: React.FC = () => {
  const {
    ingredients,
    recipes,
    updateRecipeBOM,
    createRecipe,
    deleteRecipe,
    isUpdatingBOM,
    isCreatingRecipe,
    isDeletingRecipe,
    isLoadingRecipes,
    refetchRecipes
  } = useInventory();

  // Active selected dish
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);

  // Search and Category filter
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tất cả');

  // Active BOM items editing states
  const [editingBOM, setEditingBOM] = useState<BOMItem[]>([]);

  // Temporary state to add new ingredient to BOM
  const [newIngId, setNewIngId] = useState('');
  const [newIngQty, setNewIngQty] = useState<number | ''>(0.1);
  const [newIngUnit, setNewIngUnit] = useState('kg');

  // Modals state
  const [isAddDishModalOpen, setIsAddDishModalOpen] = useState(false);

  // Form state: Add Dish
  const [dishForm, setDishForm] = useState({
    menuItemName: '',
    category: 'Món chính',
    menuItemPrice: 150000,
    unit: 'Đĩa',
    image: '',
    description: ''
  });
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Auto-select first recipe if none selected and recipes exist
  useEffect(() => {
    if (!selectedRecipeId && recipes.length > 0) {
      handleSelectRecipe(recipes[0]);
    }
  }, [recipes, selectedRecipeId]);

  const selectedRecipe = useMemo(() => {
    return recipes.find((r) => r.id === selectedRecipeId);
  }, [recipes, selectedRecipeId]);

  // Sync editing BOM when selected recipe changes
  const handleSelectRecipe = (recipe: Recipe) => {
    setSelectedRecipeId(recipe.id);
    const mapped: BOMItem[] = (recipe.ingredients || []).map((i) => {
      const matchedIng = ingredients.find((ing) => ing.id === i.ingredientId);
      const rowUnit = i.unit || matchedIng?.unit || 'kg';
      const unitCost = i.costPerUnit || matchedIng?.pricePerUnit || 0;
      const calculatedCost = matchedIng
        ? calculateBOMItemCost(Number(i.quantity), rowUnit, matchedIng.unit, matchedIng.pricePerUnit)
        : Number(i.quantity) * unitCost;

      return {
        ingredientId: i.ingredientId,
        name: i.name || matchedIng?.name || 'Nguyên liệu',
        quantity: Number(i.quantity),
        unit: rowUnit,
        costPerUnit: unitCost,
        totalCost: calculatedCost
      };
    });
    setEditingBOM(mapped);
    setNewIngId('');
    setNewIngQty(0.1);
    setNewIngUnit('kg');
  };

  // When picking a new ingredient in add row, automatically match its base unit
  const handleSelectNewIng = (id: string) => {
    setNewIngId(id);
    const matched = ingredients.find((i) => i.id === id);
    if (matched) {
      setNewIngUnit(matched.unit || 'kg');
      if (matched.unit === 'kg') setNewIngQty(0.2);
      else if (matched.unit === 'lít') setNewIngQty(0.25);
      else setNewIngQty(1);
    }
  };

  // Filtered recipes
  const filteredRecipes = useMemo(() => {
    return recipes.filter((r) => {
      const matchesSearch =
        r.menuItemName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.category && r.category.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesCategory =
        selectedCategory === 'Tất cả' || r.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [recipes, searchQuery, selectedCategory]);

  // Statistics calculation
  const stats = useMemo(() => {
    const totalDishes = recipes.length;
    const configuredDishes = recipes.filter(
      (r) => r.ingredients && r.ingredients.length > 0
    ).length;
    const unconfiguredDishes = totalDishes - configuredDishes;

    // Calculate average food cost percentage
    let totalSelling = 0;
    let totalCost = 0;
    recipes.forEach((r) => {
      if (r.ingredients && r.ingredients.length > 0 && r.menuItemPrice > 0) {
        totalSelling += r.menuItemPrice;
        const c = r.ingredients.reduce((sum, item) => {
          const ing = ingredients.find((i) => i.id === item.ingredientId);
          if (ing) {
            return sum + calculateBOMItemCost(item.quantity, item.unit, ing.unit, ing.pricePerUnit);
          }
          return sum + (item.totalCost || item.quantity * (item.costPerUnit || 0));
        }, 0);
        totalCost += c;
      }
    });

    const avgCostPercent =
      totalSelling > 0 ? ((totalCost / totalSelling) * 100).toFixed(1) : '0.0';

    return { totalDishes, configuredDishes, unconfiguredDishes, avgCostPercent };
  }, [recipes, ingredients]);

  // Calculated financials for currently selected dish
  const currentCostSummary = useMemo(() => {
    if (!selectedRecipe) return { totalCost: 0, costPercent: 0, grossProfit: 0 };

    const totalCost = editingBOM.reduce((sum, item) => {
      const ing = ingredients.find((i) => i.id === item.ingredientId);
      if (ing) {
        return sum + calculateBOMItemCost(item.quantity, item.unit, ing.unit, ing.pricePerUnit);
      }
      return sum + (item.totalCost || item.quantity * (item.costPerUnit || 0));
    }, 0);

    const sellingPrice = selectedRecipe.menuItemPrice || 1;
    const costPercent = Number(((totalCost / sellingPrice) * 100).toFixed(1));
    const grossProfit = Math.max(0, sellingPrice - totalCost);

    return { totalCost, costPercent, grossProfit };
  }, [selectedRecipe, editingBOM, ingredients]);

  // Add ingredient into current active recipe BOM
  const handleAddIngredientToBOM = () => {
    if (!newIngId) {
      toast.warning('Vui lòng chọn nguyên liệu cần thêm!');
      return;
    }
    const qty = Number(newIngQty);
    if (!qty || qty <= 0) {
      toast.warning('Vui lòng nhập định lượng hợp lệ lớn hơn 0!');
      return;
    }

    const exists = editingBOM.some((item) => item.ingredientId === newIngId);
    if (exists) {
      toast.warning('Nguyên liệu này đã có trong định lượng món ăn!');
      return;
    }

    const ing = ingredients.find((i) => i.id === newIngId);
    if (!ing) return;

    const rowUnit = newIngUnit || ing.unit || 'kg';
    const totalRowCost = calculateBOMItemCost(qty, rowUnit, ing.unit, ing.pricePerUnit);

    const newItem: BOMItem = {
      ingredientId: ing.id,
      name: ing.name,
      quantity: qty,
      unit: rowUnit,
      costPerUnit: ing.pricePerUnit,
      totalCost: totalRowCost
    };

    setEditingBOM((prev) => [...prev, newItem]);
    setNewIngId('');
    setNewIngQty(0.1);
    toast.info('Đã thêm nguyên liệu vào định lượng tạm', `Định lượng: ${qty} ${rowUnit}`);
  };

  // Remove ingredient from active BOM
  const handleRemoveIngredient = (id: string) => {
    setEditingBOM((prev) => prev.filter((item) => item.ingredientId !== id));
  };

  // Change quantity or unit of ingredient in active BOM
  const handleBOMItemChange = (id: string, field: 'quantity' | 'unit', value: string | number) => {
    setEditingBOM((prev) =>
      prev.map((item) => {
        if (item.ingredientId === id) {
          const updatedQty = field === 'quantity' ? Math.max(0, Number(value)) : item.quantity;
          const updatedUnit = field === 'unit' ? String(value) : item.unit;
          const ing = ingredients.find((i) => i.id === id);
          const totalRowCost = ing
            ? calculateBOMItemCost(updatedQty, updatedUnit, ing.unit, ing.pricePerUnit)
            : updatedQty * (item.costPerUnit || 0);

          return {
            ...item,
            quantity: updatedQty,
            unit: updatedUnit,
            totalCost: totalRowCost
          };
        }
        return item;
      })
    );
  };

  // Save BOM configuration to Backend / Storage
  const handleSaveBOM = async () => {
    if (!selectedRecipeId || !selectedRecipe) return;

    const payloadIngredients: BOMItem[] = editingBOM.map((item) => {
      const ing = ingredients.find((i) => i.id === item.ingredientId);
      const totalRowCost = ing
        ? calculateBOMItemCost(item.quantity, item.unit, ing.unit, ing.pricePerUnit)
        : item.totalCost || item.quantity * (item.costPerUnit || 0);

      return {
        ingredientId: item.ingredientId,
        name: item.name || ing?.name || '',
        quantity: item.quantity,
        unit: item.unit || ing?.unit || 'kg',
        costPerUnit: item.costPerUnit || ing?.pricePerUnit || 0,
        totalCost: totalRowCost
      };
    });

    try {
      await updateRecipeBOM({
        recipeId: selectedRecipeId,
        ingredients: payloadIngredients
      });
      toast.success(
        'Lưu định lượng BOM thành công!',
        `Món "${selectedRecipe.menuItemName}" đã được cập nhật định mức ${payloadIngredients.length} nguyên liệu.`
      );
    } catch (err: unknown) {
      toast.error('Lỗi khi lưu định lượng', extractErrorMessage(err, 'Không thể cập nhật cấu hình BOM'));
    }
  };

  // Handle Create New Dish (Step 1 -> Automatically select & focus to Step 2 BOM)
  const handleCreateDishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dishForm.menuItemName.trim()) {
      toast.warning('Vui lòng nhập tên món ăn!');
      return;
    }
    if (!dishForm.menuItemPrice || dishForm.menuItemPrice <= 0) {
      toast.warning('Vui lòng nhập giá bán món ăn hợp lệ!');
      return;
    }

    try {
      const res = await createRecipe({
        menuItemName: dishForm.menuItemName.trim(),
        category: dishForm.category,
        menuItemPrice: Number(dishForm.menuItemPrice),
        unit: dishForm.unit,
        image: dishForm.image,
        description: dishForm.description,
        ingredients: []
      });

      const createdRecipe = res.data;
      setIsAddDishModalOpen(false);
      setDishForm({
        menuItemName: '',
        category: 'Món chính',
        menuItemPrice: 150000,
        unit: 'Đĩa',
        image: '',
        description: ''
      });

      if (createdRecipe && createdRecipe.id) {
        handleSelectRecipe(createdRecipe);
        toast.success(
          'Thêm món ăn mới thành công!',
          `Đã chuyển sang cấu hình định mức nguyên liệu (BOM) cho món "${createdRecipe.menuItemName}".`
        );
      }
    } catch (err: unknown) {
      toast.error('Lỗi thêm món ăn', extractErrorMessage(err, 'Không thể tạo món ăn mới'));
    }
  };

  // Handle Cloudinary Image Upload
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingImage(true);
    try {
      const res = await uploadImageApi(file, 'restaurant/dishes');
      if (res.data?.url) {
        setDishForm((prev) => ({ ...prev, image: res.data.url }));
        toast.success('Tải ảnh món ăn thành công!');
      }
    } catch (err: unknown) {
      toast.error('Tải ảnh thất bại', extractErrorMessage(err, 'Có lỗi khi upload ảnh'));
    } finally {
      setIsUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Handle Delete Dish
  const handleDeleteDish = async (recipe: Recipe) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa món ăn "${recipe.menuItemName}" khỏi thực đơn?`)) {
      return;
    }

    try {
      await deleteRecipe(recipe.id);
      toast.success('Xóa món ăn thành công', `Đã xóa món "${recipe.menuItemName}"`);
      if (selectedRecipeId === recipe.id) {
        setSelectedRecipeId(null);
        setEditingBOM([]);
      }
    } catch (err: unknown) {
      toast.error('Xóa món ăn thất bại', extractErrorMessage(err));
    }
  };

  if (isLoadingRecipes) {
    return (
      <div className="page-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', color: 'var(--text-secondary)' }}>
          <RefreshCw size={36} className="spin" style={{ color: 'var(--accent-color)' }} />
          <span>Đang đồng bộ danh sách món ăn và định lượng BOM từ máy chủ...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '3rem' }}>
      {/* 1. Header & Quick Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)'
            }}>
              <ChefHat size={22} style={{ color: '#fff' }} />
            </div>
            <div>
              <h1 style={{ fontSize: '1.8rem', fontWeight: 800, margin: 0, letterSpacing: '-0.5px' }}>
                Thực Đơn & Định Lượng Món Ăn (BOM)
              </h1>
              <p style={{ color: 'var(--text-secondary)', margin: '4px 0 0', fontSize: '0.9rem' }}>
                Khai báo tỷ lệ tiêu hao nguyên vật liệu chính xác với đa dạng đơn vị tính (kg, g, lít, ml, lon, chai, quả, tép...).
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setIsAddDishModalOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.65rem 1.25rem',
              fontSize: '0.9rem',
              background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
              boxShadow: '0 4px 14px rgba(59, 130, 246, 0.4)'
            }}
          >
            <Plus size={18} />
            Thêm Món Ăn Mới
          </button>
        </div>
      </div>

      {/* 2. Top Summary Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
        <div className="glass-card" style={{ padding: '1.1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: '12px',
            background: 'rgba(59, 130, 246, 0.15)',
            border: '1px solid rgba(59, 130, 246, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#3b82f6'
          }}>
            <Utensils size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Tổng Số Món Ăn
            </div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '2px' }}>
              {stats.totalDishes} <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>món</span>
            </div>
          </div>
        </div>

        <div className="glass-card" style={{ padding: '1.1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: '12px',
            background: 'rgba(16, 185, 129, 0.15)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#10b981'
          }}>
            <CheckCircle2 size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Đã Có Định Lượng BOM
            </div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#10b981', marginTop: '2px' }}>
              {stats.configuredDishes} <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>/{stats.totalDishes} món</span>
            </div>
          </div>
        </div>

        <div className="glass-card" style={{ padding: '1.1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: '12px',
            background: stats.unconfiguredDishes > 0 ? 'rgba(245, 158, 11, 0.15)' : 'rgba(255, 255, 255, 0.05)',
            border: stats.unconfiguredDishes > 0 ? '1px solid rgba(245, 158, 11, 0.3)' : '1px solid rgba(255, 255, 255, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: stats.unconfiguredDishes > 0 ? '#f59e0b' : 'var(--text-muted)'
          }}>
            <AlertTriangle size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Chưa Cấu Hình Định Mức
            </div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: stats.unconfiguredDishes > 0 ? '#f59e0b' : '#fff', marginTop: '2px' }}>
              {stats.unconfiguredDishes} <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>món</span>
            </div>
          </div>
        </div>

        <div className="glass-card" style={{ padding: '1.1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: '12px',
            background: 'rgba(168, 85, 247, 0.15)',
            border: '1px solid rgba(168, 85, 247, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#c084fc'
          }}>
            <Percent size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Food Cost Trung Bình
            </div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#c084fc', marginTop: '2px' }}>
              {stats.avgCostPercent}%
            </div>
          </div>
        </div>
      </div>

      {/* 3. Main Split View: Left List (Dishes) & Right Editor (BOM Configuration) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 1.2fr) minmax(480px, 2fr)', gap: '1.5rem', alignItems: 'start' }}>
        
        {/* LEFT PANE: Dish List with Search & Category Filter */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Layers size={18} style={{ color: 'var(--accent-color)' }} />
              Danh Sách Món Ăn ({filteredRecipes.length})
            </h3>
            <button
              type="button"
              onClick={() => refetchRecipes()}
              title="Làm mới dữ liệu từ server"
              style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}
            >
              <RefreshCw size={15} />
            </button>
          </div>

          {/* Search Box */}
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Tìm kiếm món ăn theo tên..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-input"
              style={{ paddingLeft: '2.4rem', fontSize: '0.85rem' }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Category Filter Pills */}
          <div style={{ display: 'flex', gap: '0.4rem', overflowX: 'auto', paddingBottom: '4px' }}>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                style={{
                  padding: '0.35rem 0.75rem',
                  borderRadius: '20px',
                  fontSize: '0.75rem',
                  fontWeight: selectedCategory === cat ? 600 : 400,
                  background: selectedCategory === cat ? 'var(--accent-color)' : 'rgba(255,255,255,0.05)',
                  color: selectedCategory === cat ? '#fff' : 'var(--text-secondary)',
                  border: '1px solid',
                  borderColor: selectedCategory === cat ? 'var(--accent-color)' : 'rgba(255,255,255,0.08)',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.2s'
                }}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Dish List Items */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', maxHeight: '620px', overflowY: 'auto', paddingRight: '4px' }}>
            {filteredRecipes.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                Không tìm thấy món ăn phù hợp.
                <div style={{ marginTop: '0.75rem' }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setIsAddDishModalOpen(true)}
                    style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
                  >
                    + Thêm Món Ngay
                  </button>
                </div>
              </div>
            ) : (
              filteredRecipes.map((r) => {
                const isSelected = selectedRecipeId === r.id;
                const hasBOM = r.ingredients && r.ingredients.length > 0;
                const ingredientCount = r.ingredients ? r.ingredients.length : 0;

                return (
                  <div
                    key={r.id}
                    onClick={() => handleSelectRecipe(r)}
                    style={{
                      padding: '0.85rem 1rem',
                      background: isSelected ? '#eff6ff' : '#ffffff',
                      border: '1px solid',
                      borderColor: isSelected ? '#2563eb' : 'var(--border-color)',
                      borderRadius: '12px',
                      cursor: 'pointer',
                      transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.85rem',
                      position: 'relative'
                    }}
                  >
                    {/* Thumbnail */}
                    <div style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '10px',
                      overflow: 'hidden',
                      background: '#f1f5f9',
                      flexShrink: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '1px solid var(--border-color)'
                    }}>
                      {r.image ? (
                        <img src={r.image} alt={r.menuItemName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <Utensils size={20} style={{ color: 'var(--text-muted)' }} />
                      )}
                    </div>

                    {/* Content */}
                    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '3px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', justifyContent: 'space-between' }}>
                        <span style={{
                          fontWeight: isSelected ? 700 : 600,
                          fontSize: '0.9rem',
                          color: isSelected ? '#1d4ed8' : 'var(--text-primary)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}>
                          {r.menuItemName}
                        </span>
                        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#2563eb' }}>
                          {formatCurrency(r.menuItemPrice)}
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <span style={{
                          fontSize: '0.7rem',
                          padding: '2px 7px',
                          borderRadius: '6px',
                          background: '#f1f5f9',
                          color: 'var(--text-secondary)'
                        }}>
                          {r.category || 'Món chính'}
                        </span>

                        {hasBOM ? (
                          <span style={{
                            fontSize: '0.7rem',
                            padding: '2px 7px',
                            borderRadius: '6px',
                            background: 'rgba(16, 185, 129, 0.15)',
                            color: '#10b981',
                            fontWeight: 600,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '3px'
                          }}>
                            <CheckCircle2 size={10} /> {ingredientCount} định mức
                          </span>
                        ) : (
                          <span style={{
                            fontSize: '0.7rem',
                            padding: '2px 7px',
                            borderRadius: '6px',
                            background: 'rgba(245, 158, 11, 0.15)',
                            color: '#f59e0b',
                            fontWeight: 600,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '3px'
                          }}>
                            <AlertTriangle size={10} /> Chưa có định lượng
                          </span>
                        )}
                      </div>
                    </div>

                    <ChevronRight size={16} style={{ color: isSelected ? '#3b82f6' : 'rgba(255, 255, 255, 0.2)', flexShrink: 0 }} />
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT PANE: Recipe BOM Configuration & Cost Analysis */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', padding: '1.5rem' }}>
          {selectedRecipe ? (
            <>
              {/* Header of Active Dish */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottom: '1px solid var(--border-color)',
                paddingBottom: '1rem',
                flexWrap: 'wrap',
                gap: '1rem'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{
                    width: '56px',
                    height: '56px',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    background: '#f1f5f9',
                    border: '1px solid var(--border-color)',
                    flexShrink: 0
                  }}>
                    {selectedRecipe.image ? (
                      <img src={selectedRecipe.image} alt={selectedRecipe.menuItemName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Utensils size={24} style={{ color: 'var(--text-muted)' }} />
                      </div>
                    )}
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <h2 style={{ fontSize: '1.3rem', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                        {selectedRecipe.menuItemName}
                      </h2>
                      <span style={{
                        fontSize: '0.72rem',
                        padding: '2px 8px',
                        borderRadius: '6px',
                        background: 'rgba(59, 130, 246, 0.15)',
                        color: '#60a5fa',
                        fontWeight: 600
                      }}>
                        {selectedRecipe.category || 'Món chính'}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                      Đơn vị tính: <strong style={{ color: 'var(--text-primary)' }}>{selectedRecipe.unit || 'Đĩa'}</strong> • Giá bán:{' '}
                      <strong style={{ color: '#2563eb' }}>{formatCurrency(selectedRecipe.menuItemPrice)}</strong>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => handleDeleteDish(selectedRecipe)}
                    disabled={isDeletingRecipe}
                    className="btn-danger"
                    title="Xóa món ăn này khỏi thực đơn"
                    style={{ padding: '0.55rem 0.8rem', fontSize: '0.8rem' }}
                  >
                    <Trash2 size={15} />
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={isUpdatingBOM}
                    onClick={handleSaveBOM}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      padding: '0.55rem 1.25rem',
                      fontSize: '0.85rem',
                      background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                      boxShadow: '0 4px 12px rgba(16, 185, 129, 0.35)'
                    }}
                  >
                    {isUpdatingBOM ? <RefreshCw size={15} className="spin" /> : <Save size={15} />}
                    Lưu Định Lượng BOM
                  </button>
                </div>
              </div>

              {/* Financial & Cost Analytics Widget */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                gap: '0.85rem',
                background: '#f8fafc',
                border: '1px solid var(--border-color)',
                borderRadius: '12px',
                padding: '1rem'
              }}>
                <div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Giá Bán Niêm Yết</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#2563eb', marginTop: '3px' }}>
                    {formatCurrency(selectedRecipe.menuItemPrice)}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Giá Vốn Nguyên Liệu (BOM)</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#f59e0b', marginTop: '3px' }}>
                    {formatCurrency(currentCostSummary.totalCost)}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Tỷ Lệ Food Cost %</div>
                  <div style={{
                    fontSize: '1.15rem',
                    fontWeight: 800,
                    color: currentCostSummary.costPercent <= 35 ? '#10b981' : currentCostSummary.costPercent <= 45 ? '#f59e0b' : '#ef4444',
                    marginTop: '3px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}>
                    {currentCostSummary.costPercent}%
                    <span style={{
                      fontSize: '0.65rem',
                      padding: '1px 5px',
                      borderRadius: '4px',
                      background: currentCostSummary.costPercent <= 35 ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                      fontWeight: 600
                    }}>
                      {currentCostSummary.costPercent <= 35 ? 'Tốt (<35%)' : currentCostSummary.costPercent <= 45 ? 'Chuẩn' : 'Cao (>45%)'}
                    </span>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Lợi Nhuận Gộp / Phần</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#10b981', marginTop: '3px' }}>
                    {formatCurrency(currentCostSummary.grossProfit)}
                  </div>
                </div>
              </div>

              {/* Add Ingredient to BOM Form */}
              <div style={{
                background: '#f8fafc',
                border: '1px dashed var(--border-strong)',
                borderRadius: '12px',
                padding: '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Plus size={15} style={{ color: 'var(--accent-color)' }} />
                    Thêm nguyên vật liệu vào định lượng món:
                  </span>
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(200px, 2fr) minmax(90px, 1fr) minmax(100px, 1fr) auto',
                  gap: '0.75rem',
                  alignItems: 'flex-end'
                }}>
                  <div>
                    <label className="form-label" style={{ fontSize: '0.75rem' }}>Chọn nguyên liệu trong kho</label>
                    <select
                      className="form-input"
                      value={newIngId}
                      onChange={(e) => handleSelectNewIng(e.target.value)}
                      style={{ fontSize: '0.85rem', padding: '0.5rem 0.75rem' }}
                    >
                      <option value="">-- Chọn nguyên liệu thô --</option>
                      {ingredients.map((ing) => (
                        <option key={ing.id} value={ing.id}>
                          {ing.name} ({ing.unit}) - Giá: {formatCurrency(ing.pricePerUnit)}/{ing.unit}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="form-label" style={{ fontSize: '0.75rem' }}>Định mức (1 phần)</label>
                    <input
                      type="number"
                      step="0.001"
                      min={0.0001}
                      placeholder="0.1"
                      className="form-input"
                      value={newIngQty}
                      onChange={(e) => setNewIngQty(e.target.value === '' ? '' : Number(e.target.value))}
                      style={{ fontSize: '0.85rem', padding: '0.5rem 0.75rem', textAlign: 'center' }}
                    />
                  </div>

                  <div>
                    <label className="form-label" style={{ fontSize: '0.75rem' }}>ĐVT Định Lượng</label>
                    <select
                      className="form-input"
                      value={newIngUnit}
                      onChange={(e) => setNewIngUnit(e.target.value)}
                      style={{ fontSize: '0.82rem', padding: '0.5rem 0.5rem', color: '#38bdf8', fontWeight: 600 }}
                    >
                      {UNIT_CATEGORIES.map((cat) => (
                        <optgroup key={cat.category} label={cat.label}>
                          {cat.units.map((u) => (
                            <option key={u.code} value={u.code}>{u.name}</option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    className="btn-primary"
                    onClick={handleAddIngredientToBOM}
                    style={{
                      padding: '0.55rem 1rem',
                      fontSize: '0.85rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      height: '38px'
                    }}
                  >
                    <Plus size={15} />
                    Gán vào BOM
                  </button>
                </div>
              </div>

              {/* Table of BOM Ingredients */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h4 style={{ fontSize: '0.95rem', fontWeight: 700, margin: 0, color: '#cbd5e1' }}>
                    Danh Sách Nguyên Liệu Cấu Thành ({editingBOM.length})
                  </h4>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Tự động quy đổi đơn vị (kg ↔ g, lít ↔ ml) và tính giá vốn chính xác
                  </span>
                </div>

                {editingBOM.length === 0 ? (
                  <div style={{
                    padding: '3rem 1.5rem',
                    textAlign: 'center',
                    background: 'rgba(255, 255, 255, 0.01)',
                    border: '1px solid rgba(255, 255, 255, 0.04)',
                    borderRadius: '12px',
                    color: 'var(--text-muted)',
                    fontSize: '0.85rem',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}>
                    <AlertTriangle size={32} style={{ color: '#f59e0b' }} />
                    <span style={{ fontWeight: 600, color: '#e2e8f0' }}>Món này chưa có định mức nguyên liệu</span>
                    <span>Hãy chọn nguyên liệu ở khung phía trên và nhấn "Gán vào BOM" để cấu hình.</span>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {editingBOM.map((item, idx) => {
                      const ing = ingredients.find((i) => i.id === item.ingredientId);
                      const unitCost = item.costPerUnit || ing?.pricePerUnit || 0;
                      const rowTotal = ing
                        ? calculateBOMItemCost(item.quantity, item.unit, ing.unit, ing.pricePerUnit)
                        : item.totalCost || item.quantity * unitCost;

                      return (
                        <div
                          key={item.ingredientId}
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'auto 2fr 1fr 1fr 1.2fr 1fr auto',
                            alignItems: 'center',
                            gap: '0.6rem',
                            padding: '0.75rem 1rem',
                            background: '#f8fafc',
                            border: '1px solid var(--border-color)',
                            borderRadius: '10px',
                            transition: 'all 0.15s'
                          }}
                        >
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', width: '20px' }}>
                            #{idx + 1}
                          </span>

                          <div>
                            <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{item.name}</div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                              Giá gốc kho: {formatCurrency(unitCost)}/{ing?.unit || item.unit}
                            </div>
                          </div>

                          {/* Quantity */}
                          <div>
                            <input
                              type="number"
                              step="0.001"
                              min={0.0001}
                              className="form-input"
                              value={item.quantity}
                              onChange={(e) => handleBOMItemChange(item.ingredientId, 'quantity', Number(e.target.value))}
                              style={{ width: '80px', textAlign: 'center', padding: '0.35rem 0.4rem', fontSize: '0.85rem' }}
                            />
                          </div>

                          {/* Unit Selector */}
                          <div>
                            <select
                              className="form-input"
                              value={item.unit}
                              onChange={(e) => handleBOMItemChange(item.ingredientId, 'unit', e.target.value)}
                              style={{ padding: '0.35rem 0.4rem', fontSize: '0.8rem', color: '#38bdf8', fontWeight: 600 }}
                            >
                              {UNIT_CATEGORIES.map((cat) => (
                                <optgroup key={cat.category} label={cat.label}>
                                  {cat.units.map((u) => (
                                    <option key={u.code} value={u.code}>{u.code}</option>
                                  ))}
                                </optgroup>
                              ))}
                            </select>
                          </div>

                          {/* Row Total */}
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Thành tiền vốn</div>
                            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#f59e0b' }}>
                              {formatCurrency(rowTotal)}
                            </div>
                          </div>

                          <div style={{ textAlign: 'right', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {selectedRecipe.menuItemPrice > 0
                              ? `(${((rowTotal / selectedRecipe.menuItemPrice) * 100).toFixed(1)}%)`
                              : ''}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemoveIngredient(item.ingredientId)}
                            title="Xóa nguyên liệu khỏi định mức món"
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: '#ef4444',
                              cursor: 'pointer',
                              padding: '6px',
                              borderRadius: '6px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '6rem 2rem',
              color: 'var(--text-muted)',
              gap: '1rem',
              textAlign: 'center'
            }}>
              <div style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: 'rgba(59, 130, 246, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#3b82f6'
              }}>
                <ChefHat size={32} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', margin: '0 0 0.5rem' }}>
                  Chưa chọn món ăn nào
                </h3>
                <p style={{ maxWidth: '420px', fontSize: '0.85rem', margin: 0 }}>
                  Vui lòng chọn một món ăn từ danh sách bên trái hoặc nhấn nút <strong>"+ Thêm Món Ăn Mới"</strong> để bắt đầu thiết lập định lượng BOM.
                </p>
              </div>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setIsAddDishModalOpen(true)}
                style={{ marginTop: '0.5rem' }}
              >
                <Plus size={16} />
                Thêm Món Ăn Mới Ngay
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ============================================================== */}
      {/* MODAL: THÊM MÓN ĂN MỚI (BƯỚC 1 CỦA QUY TRÌNH)                   */}
      {/* ============================================================== */}
      {isAddDishModalOpen && (
        <div className="modal-overlay" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div className="glass-card" style={{
            width: '100%',
            maxWidth: '560px',
            background: 'var(--card-bg, #1a202c)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            borderRadius: '16px',
            padding: '1.75rem',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '0.85rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: 'rgba(59, 130, 246, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#3b82f6'
                }}>
                  <Utensils size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Thêm Món Ăn Vào Thực Đơn
                  </h3>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Bước 1: Khai báo thông tin món ăn → Bước 2: Cấu hình định lượng nguyên liệu
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddDishModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleCreateDishSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="form-label">Tên món ăn <span style={{ color: '#ef4444' }}>*</span></label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Lẩu Thái Chua Cay Đặc Biệt"
                  className="form-input"
                  value={dishForm.menuItemName}
                  onChange={(e) => setDishForm({ ...dishForm, menuItemName: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '0.85rem' }}>
                <div>
                  <label className="form-label">Danh mục món ăn <span style={{ color: '#ef4444' }}>*</span></label>
                  <select
                    className="form-input"
                    value={dishForm.category}
                    onChange={(e) => setDishForm({ ...dishForm, category: e.target.value })}
                  >
                    {CATEGORIES.filter((c) => c !== 'Tất cả').map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="form-label">Đơn vị tính</label>
                  <select
                    className="form-input"
                    value={dishForm.unit}
                    onChange={(e) => setDishForm({ ...dishForm, unit: e.target.value })}
                  >
                    <option value="Đĩa">Đĩa</option>
                    <option value="Tô">Tô</option>
                    <option value="Nồi">Nồi</option>
                    <option value="Phần">Phần</option>
                    <option value="Ly">Ly</option>
                    <option value="Lon">Lon</option>
                    <option value="Chai">Chai</option>
                    <option value="Tháp">Tháp</option>
                    <option value="Suất">Suất</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="form-label">Giá bán niêm yết (VNĐ) <span style={{ color: '#ef4444' }}>*</span></label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="number"
                    required
                    min={1000}
                    step={1000}
                    placeholder="150000"
                    className="form-input"
                    value={dishForm.menuItemPrice}
                    onChange={(e) => setDishForm({ ...dishForm, menuItemPrice: Number(e.target.value) })}
                  />
                  <span style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    fontSize: '0.8rem',
                    color: 'var(--text-muted)',
                    fontWeight: 600
                  }}>
                    {formatCurrency(dishForm.menuItemPrice || 0)}
                  </span>
                </div>
              </div>

              {/* Dish Image Upload / Cloudinary */}
              <div>
                <label className="form-label">Hình ảnh món ăn</label>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  {dishForm.image && (
                    <div style={{
                      width: '56px',
                      height: '56px',
                      borderRadius: '8px',
                      overflow: 'hidden',
                      border: '1px solid rgba(255,255,255,0.2)',
                      flexShrink: 0
                    }}>
                      <img src={dishForm.image} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                  )}

                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    onChange={handleImageFileChange}
                    style={{ display: 'none' }}
                  />

                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={isUploadingImage}
                    onClick={() => fileInputRef.current?.click()}
                    style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}
                  >
                    {isUploadingImage ? <RefreshCw size={15} className="spin" /> : <Upload size={15} />}
                    {dishForm.image ? 'Đổi ảnh khác' : 'Tải ảnh từ máy tính (Cloudinary)'}
                  </button>

                  {dishForm.image && (
                    <button
                      type="button"
                      onClick={() => setDishForm({ ...dishForm, image: '' })}
                      style={{ background: 'transparent', border: 'none', color: '#ef4444', fontSize: '0.75rem', cursor: 'pointer' }}
                    >
                      Xóa ảnh
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="form-label">Mô tả món ăn</label>
                <textarea
                  rows={2}
                  placeholder="Mô tả hương vị, nguyên liệu đặc trưng..."
                  className="form-input"
                  value={dishForm.description}
                  onChange={(e) => setDishForm({ ...dishForm, description: e.target.value })}
                  style={{ resize: 'vertical' }}
                />
              </div>

              <div style={{
                background: 'rgba(59, 130, 246, 0.08)',
                border: '1px solid rgba(59, 130, 246, 0.2)',
                borderRadius: '8px',
                padding: '0.75rem',
                fontSize: '0.78rem',
                color: '#93c5fd',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <Sparkles size={16} style={{ flexShrink: 0 }} />
                <span>
                  Sau khi lưu món ăn, hệ thống sẽ tự động kích hoạt chế độ <strong>Cấu hình Định Lượng Nguyên Liệu (BOM)</strong> để bạn thiết lập định mức tiêu hao.
                </span>
              </div>

              {/* Modal Actions */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setIsAddDishModalOpen(false)}
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isCreatingRecipe}
                  className="btn-primary"
                  style={{
                    background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  {isCreatingRecipe ? <RefreshCw size={16} className="spin" /> : <Plus size={16} />}
                  Lưu & Cấu Hình Định Lượng
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
