import React, { useState, useMemo } from 'react';
import { useStore } from '../../context/StoreContext';
import { 
  Plus, Search, Edit2, Trash2, Boxes, X, 
  AlertCircle, Check, ChevronDown, Shirt 
} from 'lucide-react';
import { formatCurrency, generateSKU } from '../../lib/formatters';
import { Product } from '../../types';
import { storeService } from '../../services/storeService';

// Predefined category suggestions as requested
const PREDEFINED_CATEGORIES = [
  'Shirts',
  'T-Shirts',
  'Jeans',
  'Pants',
  'Shorts',
  'Hoodies',
  'Jackets',
  'Other',
];

export const ProductScreen: React.FC = () => {
  const { products, categories, addProduct, updateProduct, deleteProduct, adjustStock, refreshData } = useStore();
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState<string | null>(null);

  // Add / Edit Product Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Product Delete Modal
  const [deletingProd, setDeletingProd] = useState<Product | null>(null);
  const [isDeletingProd, setIsDeletingProd] = useState(false);
  const [deleteNotice, setDeleteNotice] = useState<string | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [categoryInput, setCategoryInput] = useState('');
  const [sellingPrice, setSellingPrice] = useState<string>('');
  const [costPrice, setCostPrice] = useState<string>('');
  const [initialStock, setInitialStock] = useState<string>('0');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Autocomplete UI dropdown states
  const [showCatSuggestions, setShowCatSuggestions] = useState(false);
  const [showNameSuggestions, setShowNameSuggestions] = useState(false);

  // Quick Stock Update Modal
  const [stockModalProd, setStockModalProd] = useState<Product | null>(null);
  const [stockAction, setStockAction] = useState<'ADD' | 'SET' | 'DAMAGE'>('ADD');
  const [stockQtyInput, setStockQtyInput] = useState<string>('');
  const [stockReason, setStockReason] = useState<string>('');
  const [stockSubmitting, setStockSubmitting] = useState(false);
  const [stockError, setStockError] = useState<string | null>(null);

  // Combine predefined categories with any custom categories in the database
  const allCategorySuggestions = useMemo(() => {
    const set = new Set<string>(PREDEFINED_CATEGORIES);
    categories.forEach((c) => {
      if (c.name) set.add(c.name);
    });
    return Array.from(set);
  }, [categories]);

  // Filtered Category suggestions based on typed input
  const filteredCatSuggestions = useMemo(() => {
    const q = categoryInput.trim().toLowerCase();
    if (!q) return allCategorySuggestions;
    return allCategorySuggestions.filter((c) => c.toLowerCase().includes(q));
  }, [allCategorySuggestions, categoryInput]);

  // Filtered Product Name suggestions based on typed input
  const filteredNameSuggestions = useMemo(() => {
    const q = name.trim().toLowerCase();
    if (!q || q.length < 2) return [];
    const names = products.map((p) => p.name);
    return Array.from(new Set(names)).filter((n) => n.toLowerCase().includes(q)).slice(0, 5);
  }, [products, name]);

  const openAddModal = () => {
    setEditingProduct(null);
    setName('');
    setCategoryInput(categories[0]?.name || 'Shirts');
    setSellingPrice('');
    setCostPrice('');
    setInitialStock('0');
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setName(p.name);
    setCategoryInput(p.category_name || '');
    setSellingPrice(p.current_selling_price.toString());
    setCostPrice(p.current_cost_price.toString());
    setInitialStock(p.available_stock.toString());
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanCat = categoryInput.trim();

    if (!cleanName) return setFormError('Product name is required');
    if (!cleanCat) return setFormError('Product category is required');

    const sp = parseFloat(sellingPrice);
    if (isNaN(sp) || sp < 0) return setFormError('Valid selling price (₹) is required');

    const cp = parseFloat(costPrice);
    if (isNaN(cp) || cp < 0) return setFormError('Valid purchased rate / cost price (₹) is required');

    const stock = parseInt(initialStock);
    if (isNaN(stock) || stock < 0) return setFormError('Valid quantity is required');

    setIsSubmitting(true);
    setFormError(null);

    try {
      // Find or create category avoiding duplicates
      let matchedCat = categories.find(
        (c) => c.name.toLowerCase() === cleanCat.toLowerCase()
      );

      if (!matchedCat) {
        matchedCat = await storeService.addCategory(cleanCat);
      }

      const categoryId = matchedCat.id;
      const categoryName = matchedCat.name;

      if (editingProduct) {
        await updateProduct(editingProduct.id, {
          name: cleanName,
          category_id: categoryId,
          category_name: categoryName,
          current_selling_price: sp,
          current_cost_price: cp,
        });
      } else {
        const autoSKU = generateSKU(cleanCat.slice(0, 3).toUpperCase(), products.length);
        await addProduct({
          name: cleanName,
          sku: autoSKU,
          category_id: categoryId,
          category_name: categoryName,
          current_selling_price: sp,
          current_cost_price: cp,
          available_stock: stock,
          low_stock_threshold: 5,
          is_active: true,
        });
      }

      setIsModalOpen(false);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to save product');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Safe delete handler with confirmation modal
  const handleDeleteProduct = (p: Product) => {
    setDeletingProd(p);
  };

  const handleConfirmDeleteProduct = async () => {
    if (!deletingProd) return;
    setIsDeletingProd(true);
    const res = await deleteProduct(deletingProd.id);
    setIsDeletingProd(false);

    if (res.success) {
      setDeletingProd(null);
      setDeleteNotice(res.message);
      setTimeout(() => setDeleteNotice(null), 4000);
    } else {
      alert(res.message || 'Failed to delete product');
    }
  };

  // Handle Quick Stock Update
  const handleOpenStockModal = (prod: Product) => {
    setStockModalProd(prod);
    setStockAction('ADD');
    setStockQtyInput('');
    setStockReason('Stock replenishment');
    setStockError(null);
  };

  const handleConfirmStockUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockModalProd) return;
    const q = parseInt(stockQtyInput);
    if (isNaN(q) || q <= 0) return setStockError('Enter a valid quantity greater than 0');

    setStockSubmitting(true);
    setStockError(null);

    try {
      let adjType: 'IN' | 'PHYSICAL_COUNT' | 'DAMAGE' = 'IN';
      if (stockAction === 'SET') adjType = 'PHYSICAL_COUNT';
      if (stockAction === 'DAMAGE') adjType = 'DAMAGE';

      const res = await adjustStock({
        product_id: stockModalProd.id,
        adjustment_type: adjType,
        quantity: q,
        reason: stockReason || (stockAction === 'ADD' ? 'Added new stock' : 'Stock count adjustment'),
      });

      if (res.success) {
        setStockModalProd(null);
        await refreshData();
      } else {
        setStockError(res.message || 'Failed to update stock');
      }
    } catch (err: unknown) {
      setStockError(err instanceof Error ? err.message : 'Error updating stock');
    } finally {
      setStockSubmitting(false);
    }
  };

  // Filter products by category and search
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (!p.is_active) return false;
      const matchesCat = !selectedCat || p.category_name === selectedCat;
      const q = search.toLowerCase().trim();
      const matchesSearch = !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [products, selectedCat, search]);

  return (
    <div className="space-y-4 pb-24 md:pb-8">
      {/* Notification Banner */}
      {deleteNotice && (
        <div
          role="status"
          className="p-4 bg-emerald-50 border-2 border-emerald-400 text-emerald-950 rounded-xl flex items-center justify-between gap-2 text-base font-bold"
        >
          <div className="flex items-center gap-2">
            <Check className="w-5 h-5 text-emerald-700 shrink-0" />
            <span>{deleteNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setDeleteNotice(null)}
            aria-label="Close message"
            className="min-w-[48px] min-h-[48px] flex items-center justify-center text-emerald-800 hover:bg-emerald-100 rounded-xl shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Header & Add Button */}
      <div className="bg-white p-4 rounded-2xl border-2 border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-xl font-extrabold text-slate-900">Products</h2>
          <span className="text-base bg-slate-900 text-amber-300 px-3 py-0.5 rounded-full font-extrabold">
            {filteredProducts.length}
          </span>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="min-h-[52px] px-5 flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-500 text-slate-950 font-extrabold rounded-xl text-base shadow-sm border-2 border-amber-500 transition active:scale-[0.98]"
        >
          <Plus className="w-5 h-5 shrink-0" />
          <span>Add Product</span>
        </button>
      </div>

      {/* Search & Category Filter Chips */}
      <div className="bg-white p-3 sm:p-4 rounded-2xl border-2 border-slate-200 shadow-sm space-y-3">
        <div className="relative">
          <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search product or SKU..."
            aria-label="Search product or SKU"
            className="w-full min-h-[52px] pl-11 pr-12 bg-slate-50 border-2 border-slate-300 rounded-xl text-base text-slate-900 placeholder:text-slate-500 font-semibold focus:ring-2 focus:ring-amber-400 focus:border-amber-500 focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-600 hover:text-slate-900 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="flex gap-2 overflow-x-auto scrollbar-none pb-0.5">
          <button
            type="button"
            onClick={() => setSelectedCat(null)}
            className={`min-h-[48px] px-4 rounded-xl text-base font-bold whitespace-nowrap transition shrink-0 ${
              selectedCat === null
                ? 'bg-slate-900 text-amber-300 shadow-sm'
                : 'bg-slate-100 text-slate-800 border border-slate-300 hover:bg-slate-200'
            }`}
          >
            All
          </button>
          {allCategorySuggestions.map((catName) => {
            const count = products.filter((p) => p.is_active && p.category_name === catName).length;
            return (
              <button
                key={catName}
                type="button"
                onClick={() => setSelectedCat(catName)}
                className={`min-h-[48px] px-4 rounded-xl text-base font-bold whitespace-nowrap transition shrink-0 ${
                  selectedCat === catName
                    ? 'bg-slate-900 text-amber-300 shadow-sm'
                    : 'bg-slate-100 text-slate-800 border border-slate-300 hover:bg-slate-200'
                }`}
              >
                {catName} {count > 0 && `(${count})`}
              </button>
            );
          })}
        </div>
      </div>

      {/* Product Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {filteredProducts.map((p) => {
          const isLowStock = p.available_stock <= p.low_stock_threshold;
          const isOutOfStock = p.available_stock <= 0;
          const margin = p.current_selling_price - p.current_cost_price;

          return (
            <div
              key={p.id}
              className="bg-white rounded-2xl border-2 border-slate-200 p-4 shadow-sm flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-extrabold text-lg text-slate-900 leading-snug break-words">
                      {p.name}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600 mt-1">
                      <span className="font-bold text-amber-950 bg-amber-100 px-2.5 py-0.5 rounded-lg">
                        {p.category_name || 'Item'}
                      </span>
                      <span className="font-mono">{p.sku}</span>
                    </div>
                  </div>

                  <span
                    className={`text-sm font-extrabold px-3 py-1 rounded-xl whitespace-nowrap shrink-0 border ${
                      isOutOfStock
                        ? 'bg-rose-100 text-rose-900 border-rose-300'
                        : isLowStock
                        ? 'bg-amber-100 text-amber-950 border-amber-400'
                        : 'bg-emerald-50 text-emerald-900 border-emerald-300'
                    }`}
                  >
                    {p.available_stock} left
                  </span>
                </div>

                {/* Rates Grid */}
                <div className="grid grid-cols-3 gap-2 bg-slate-50 border border-slate-200 p-3 rounded-xl mt-3 text-center">
                  <div>
                    <div className="text-sm font-bold text-slate-600">Cost</div>
                    <div className="text-base font-extrabold text-slate-900 mt-0.5">
                      {formatCurrency(p.current_cost_price, false)}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-600">Price</div>
                    <div className="text-base font-extrabold text-slate-900 mt-0.5">
                      {formatCurrency(p.current_selling_price, false)}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-600">Profit</div>
                    <div className="text-base font-extrabold text-emerald-700 mt-0.5">
                      +{formatCurrency(margin, false)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => handleOpenStockModal(p)}
                  className="min-h-[48px] px-2 bg-amber-100 hover:bg-amber-200 border border-amber-400 text-slate-950 rounded-xl font-bold text-base flex items-center justify-center gap-1.5 transition"
                >
                  <Boxes className="w-5 h-5 shrink-0" />
                  <span>Stock</span>
                </button>
                <button
                  type="button"
                  onClick={() => openEditModal(p)}
                  className="min-h-[48px] px-2 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-900 rounded-xl font-bold text-base flex items-center justify-center gap-1.5 transition"
                >
                  <Edit2 className="w-5 h-5 shrink-0" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteProduct(p)}
                  className="min-h-[48px] px-2 bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-700 rounded-xl font-bold text-base flex items-center justify-center gap-1.5 transition"
                >
                  <Trash2 className="w-5 h-5 shrink-0" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          );
        })}

        {filteredProducts.length === 0 && (
          <div className="col-span-full py-12 px-4 text-center bg-white rounded-2xl border-2 border-slate-200">
            <Shirt className="w-12 h-12 mx-auto text-slate-400 mb-3" />
            <h3 className="font-extrabold text-lg text-slate-800">No products yet</h3>
            <button
              type="button"
              onClick={openAddModal}
              className="mt-4 min-h-[52px] px-5 bg-amber-400 hover:bg-amber-500 text-slate-950 font-extrabold rounded-xl text-base inline-flex items-center gap-2 shadow-sm border-2 border-amber-500 transition"
            >
              <Plus className="w-5 h-5" />
              <span>Add Product</span>
            </button>
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[92vh] overflow-y-auto border-2 border-slate-200">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between sticky top-0 z-10">
              <h3 className="font-extrabold text-lg text-amber-300">
                {editingProduct ? 'Edit Product' : 'Add Product'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Close"
                className="min-w-[48px] min-h-[48px] flex items-center justify-center text-slate-200 hover:text-white rounded-xl hover:bg-slate-800 transition"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-4 sm:p-5 space-y-4 text-base">
              {formError && (
                <div className="p-3 bg-rose-50 border-2 border-rose-300 text-rose-900 rounded-xl font-bold flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Product Name */}
              <div className="relative">
                <label className="font-bold text-slate-900 block mb-1">
                  Product Name <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setShowNameSuggestions(true);
                  }}
                  onFocus={() => setShowNameSuggestions(true)}
                  placeholder="e.g. Check Shirt"
                  className="w-full min-h-[52px] px-3.5 border-2 border-slate-300 rounded-xl text-base font-bold text-slate-900 focus:ring-2 focus:ring-amber-400 focus:border-amber-500 focus:outline-none"
                />

                {showNameSuggestions && filteredNameSuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-white border-2 border-slate-300 rounded-xl shadow-lg z-20 overflow-hidden divide-y divide-slate-200">
                    {filteredNameSuggestions.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => {
                          setName(item);
                          setShowNameSuggestions(false);
                        }}
                        className="w-full min-h-[48px] px-3.5 text-left hover:bg-amber-50 text-base font-semibold text-slate-900"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Category */}
              <div className="relative">
                <label className="font-bold text-slate-900 block mb-1">
                  Category <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={categoryInput}
                    onChange={(e) => {
                      setCategoryInput(e.target.value);
                      setShowCatSuggestions(true);
                    }}
                    onFocus={() => setShowCatSuggestions(true)}
                    placeholder="Select or type category"
                    className="w-full min-h-[52px] px-3.5 pr-10 border-2 border-slate-300 rounded-xl text-base font-bold text-slate-900 focus:ring-2 focus:ring-amber-400 focus:border-amber-500 focus:outline-none"
                  />
                  <ChevronDown className="w-5 h-5 absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                </div>

                {showCatSuggestions && filteredCatSuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-white border-2 border-slate-300 rounded-xl shadow-lg z-20 max-h-52 overflow-y-auto divide-y divide-slate-200">
                    {filteredCatSuggestions.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setCategoryInput(cat);
                          setShowCatSuggestions(false);
                        }}
                        className="w-full min-h-[48px] px-3.5 text-left hover:bg-amber-50 text-base font-semibold text-slate-900 flex items-center justify-between"
                      >
                        <span>{cat}</span>
                        {categoryInput === cat && <Check className="w-5 h-5 text-amber-700" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Cost & Selling Price */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-900 block mb-1">
                    Cost Price (₹) <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                    placeholder="450"
                    className="w-full min-h-[52px] px-3.5 border-2 border-slate-300 rounded-xl text-base font-bold text-slate-900 focus:ring-2 focus:ring-amber-400 focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-900 block mb-1">
                    Selling Price (₹) <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(e.target.value)}
                    placeholder="999"
                    className="w-full min-h-[52px] px-3.5 border-2 border-slate-300 rounded-xl text-base font-bold text-slate-900 focus:ring-2 focus:ring-amber-400 focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Initial Stock */}
              {!editingProduct && (
                <div>
                  <label className="font-bold text-slate-900 block mb-1">
                    Opening Stock <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={initialStock}
                    onChange={(e) => setInitialStock(e.target.value)}
                    placeholder="10"
                    className="w-full min-h-[52px] px-3.5 border-2 border-slate-300 rounded-xl text-base font-bold text-slate-900 focus:ring-2 focus:ring-amber-400 focus:border-amber-500 focus:outline-none"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="min-h-[52px] px-4 bg-slate-100 hover:bg-slate-200 text-slate-900 rounded-xl font-bold text-base"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="min-h-[52px] px-4 bg-amber-400 hover:bg-amber-500 text-slate-950 font-extrabold rounded-xl text-base shadow-sm transition disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : editingProduct ? 'Save' : 'Add'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Stock Update Modal */}
      {stockModalProd && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border-2 border-slate-200">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-extrabold text-lg text-amber-300">Update Stock</h3>
                <p className="text-base text-slate-200 truncate">{stockModalProd.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setStockModalProd(null)}
                aria-label="Close"
                className="min-w-[48px] min-h-[48px] flex items-center justify-center text-slate-200 hover:text-white rounded-xl hover:bg-slate-800 transition shrink-0"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleConfirmStockUpdate} className="p-4 space-y-4 text-base">
              {stockError && (
                <div className="p-3 bg-rose-50 border-2 border-rose-300 text-rose-900 rounded-xl font-bold flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <span>{stockError}</span>
                </div>
              )}

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-300 flex items-center justify-between">
                <span className="text-slate-700 font-bold">Now in stock:</span>
                <span className="font-extrabold font-mono text-slate-900 text-xl">
                  {stockModalProd.available_stock}
                </span>
              </div>

              <div>
                <label className="font-bold text-slate-900 block mb-1.5">Action</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'ADD', label: 'Add +' },
                    { id: 'SET', label: 'Set' },
                    { id: 'DAMAGE', label: 'Damage' },
                  ].map((act) => (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => setStockAction(act.id as 'ADD' | 'SET' | 'DAMAGE')}
                      className={`min-h-[48px] rounded-xl text-base font-bold border-2 transition ${
                        stockAction === act.id
                          ? 'bg-slate-900 text-amber-300 border-slate-900 shadow-sm'
                          : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {act.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-900 block mb-1">
                  {stockAction === 'ADD' ? 'Quantity to Add' : stockAction === 'SET' ? 'New Count' : 'Damaged Qty'}
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={stockQtyInput}
                  onChange={(e) => setStockQtyInput(e.target.value)}
                  placeholder="10"
                  className="w-full min-h-[52px] px-3.5 border-2 border-slate-300 rounded-xl font-mono text-lg font-bold text-slate-900 focus:ring-2 focus:ring-amber-400 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStockModalProd(null)}
                  className="min-h-[52px] px-4 bg-slate-100 hover:bg-slate-200 text-slate-900 rounded-xl font-bold text-base"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={stockSubmitting}
                  className="min-h-[52px] px-4 bg-amber-400 hover:bg-amber-500 text-slate-950 font-extrabold rounded-xl text-base shadow-sm transition disabled:opacity-50"
                >
                  {stockSubmitting ? 'Saving...' : 'Save Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Product Delete Confirmation Modal */}
      {deletingProd && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border-2 border-slate-200">
            <div className="bg-rose-600 text-white p-4 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-extrabold text-lg">Delete Product</h3>
                <p className="text-base text-rose-100 truncate">{deletingProd.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setDeletingProd(null)}
                aria-label="Close"
                className="min-w-[48px] min-h-[48px] flex items-center justify-center text-white hover:bg-rose-700 rounded-xl transition shrink-0"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-4 space-y-4 text-base">
              <p className="text-slate-900 font-semibold leading-snug">
                Delete <span className="font-extrabold">"{deletingProd.name}"</span> ({deletingProd.sku})?
              </p>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-300 space-y-1.5">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-600">Stock:</span>
                  <span className="font-bold text-slate-900">{deletingProd.available_stock} units</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-600">Price:</span>
                  <span className="font-bold text-slate-900">
                    {formatCurrency(deletingProd.current_selling_price, false)}
                  </span>
                </div>
              </div>

              <div className="bg-amber-50 border-2 border-amber-300 text-amber-950 p-3 rounded-xl text-base leading-snug">
                If sold before, it will be hidden safely to keep old bills.
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setDeletingProd(null)}
                  className="min-h-[52px] px-4 bg-slate-100 hover:bg-slate-200 text-slate-900 rounded-xl font-bold text-base"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeletingProd}
                  onClick={handleConfirmDeleteProduct}
                  className="min-h-[52px] px-4 bg-rose-600 hover:bg-rose-700 text-white font-extrabold rounded-xl text-base shadow-sm transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-5 h-5 shrink-0" />
                  <span>{isDeletingProd ? 'Deleting...' : 'Delete'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
