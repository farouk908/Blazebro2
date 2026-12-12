import { RefObject } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { Product } from '../types';

interface ShopViewProps {
  products: Product[];
  filteredProducts: Product[];
  categories: string[];
  selectedCategory: string;
  setSelectedCategory: (category: string) => void;
  sortBy: string;
  setSortBy: (sort: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  searchInputRef: RefObject<HTMLInputElement | null>;
  getCategoryCount: (cat: string) => number;
  getProductImage: (imageKey: string) => string;
  formatNaira: (value: number) => string;
  storeDiscount: number;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  systemStatus: { supabaseConfigured: boolean; supabaseReachable?: boolean } | null;
}

const CATEGORY_LABELS: Record<string, string> = {
  ALL: 'All',
  SHOES: 'Shoes',
  SNEAKERS: 'Sneakers',
  'CORPORATE SHOES': 'Corporate Shoes',
  SANDALS: 'Sandals',
  SLIDE: 'Slides',
  SLIPPERS: 'Slippers',
  CLOTHE: 'Clothes',
  'DENIM JEAN': 'Denim Jeans',
};

export function formatCategoryLabel(cat: string): string {
  const upper = (cat || '').toUpperCase().trim();
  return CATEGORY_LABELS[upper] || cat;
}

export default function ShopView({
  products,
  filteredProducts,
  categories,
  selectedCategory,
  setSelectedCategory,
  sortBy,
  setSortBy,
  searchQuery,
  setSearchQuery,
  searchInputRef,
  getCategoryCount,
  getProductImage,
  formatNaira,
  storeDiscount,
  onSelectProduct,
  onQuickAdd,
  systemStatus,
}: ShopViewProps) {
  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-8">
      {/* Header & Controls */}
      <div className="space-y-6 border-b border-[#E5E1D8] pb-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5E5B55]">
              Catalog
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#141413] mt-1">
              {selectedCategory === 'ALL' ? 'All Products' : formatCategoryLabel(selectedCategory)}
            </h1>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
            {/* Search Input */}
            <div className="relative flex items-center flex-1 sm:w-64">
              <Search size={15} className="absolute left-3.5 text-[#5E5B55] pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products..."
                className="w-full h-11 bg-white border border-[#E5E1D8] focus:border-[#141413] rounded-sm pl-10 pr-9 text-sm text-[#141413] placeholder:text-[#5E5B55]/70 outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 p-1 text-[#5E5B55] hover:text-[#141413] cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Sort Select */}
            <div className="flex items-center gap-2 bg-white border border-[#E5E1D8] rounded-sm px-3.5 h-11">
              <label htmlFor="sort-select" className="text-xs font-medium text-[#5E5B55] whitespace-nowrap">
                Sort by
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-transparent text-sm font-medium text-[#141413] outline-none cursor-pointer pr-2"
              >
                <option value="RECENCY_DESC">Newest</option>
                <option value="PRICE_ASC">Price: Low to High</option>
                <option value="PRICE_DESC">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => {
            const count = getCategoryCount(cat);
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`h-10 px-4 rounded-sm text-xs sm:text-sm font-medium transition-colors cursor-pointer inline-flex items-center gap-1.5 border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413] ${
                  active
                    ? 'bg-[#141413] text-[#FAF9F6] border-[#141413]'
                    : 'bg-white text-[#5E5B55] border-[#E5E1D8] hover:border-[#141413] hover:text-[#141413]'
                }`}
              >
                <span>{formatCategoryLabel(cat)}</span>
                <span className={`tabular-nums text-xs ${active ? 'text-[#FAF9F6]/70' : 'text-[#5E5B55]/70'}`}>
                  ({count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Product Grid or Empty State */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white border border-[#E5E1D8] rounded-sm p-10 sm:p-16 text-center space-y-4">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#141413]">
            {products.length === 0 ? 'Catalog is being updated' : 'No matching items found'}
          </h2>
          <p className="text-sm text-[#5E5B55] max-w-md mx-auto leading-relaxed">
            {products.length === 0
              ? systemStatus && !systemStatus.supabaseConfigured
                ? 'Store inventory is not connected yet. Add products in the store admin panel or connect your database credentials.'
                : 'No products have been published yet. New items added from the store admin panel will appear here.'
              : 'Try selecting another category or clearing your search term.'}
          </p>
          {(selectedCategory !== 'ALL' || searchQuery) && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('ALL');
                setSearchQuery('');
              }}
              className="inline-flex items-center justify-center px-6 py-3 bg-[#141413] text-[#FAF9F6] hover:bg-[#C2410C] text-sm font-medium rounded-sm transition-colors cursor-pointer"
            >
              Show All Products
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 md:gap-7">
          {filteredProducts.map((product) => {
            const imgUrl = getProductImage(product.image);
            const finalPrice =
              storeDiscount > 0 ? product.price * (1 - storeDiscount / 100) : product.price;
            const outOfStock = product.stock <= 0;

            return (
              <div
                key={product.id}
                className="group bg-white border border-[#E5E1D8] hover:border-[#141413]/40 rounded-sm overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="text-left cursor-pointer flex-1 flex flex-col focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413]"
                >
                  <div className="aspect-square w-full bg-[#F3F1EC] relative overflow-hidden">
                    <img
                      src={imgUrl}
                      alt={product.name}
                      onError={(e) => {
                        const target = e.currentTarget;
                        if (!target.dataset.fallback) {
                          target.dataset.fallback = '1';
                          target.src = getProductImage('');
                        }
                      }}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      referrerPolicy="no-referrer"
                    />
                    {outOfStock ? (
                      <span className="absolute top-3 left-3 bg-[#141413] text-[#FAF9F6] text-xs font-medium px-2.5 py-1">
                        Sold out
                      </span>
                    ) : product.stock <= 2 ? (
                      <span className="absolute top-3 left-3 bg-white/95 text-[#141413] text-xs font-medium px-2.5 py-1 border border-[#E5E1D8]">
                        Only {product.stock} left
                      </span>
                    ) : storeDiscount > 0 ? (
                      <span className="absolute top-3 left-3 bg-[#C2410C] text-white text-xs font-medium px-2.5 py-1">
                        -{storeDiscount}%
                      </span>
                    ) : null}
                  </div>

                  <div className="p-3.5 sm:p-4 space-y-1.5 flex-1">
                    <p className="text-xs font-medium uppercase tracking-wider text-[#5E5B55]">
                      {formatCategoryLabel(product.category)}
                    </p>
                    <h2 className="text-sm sm:text-base font-semibold text-[#141413] group-hover:text-[#C2410C] transition-colors line-clamp-1">
                      {product.name}
                    </h2>
                    {product.description && (
                      <p className="text-xs text-[#5E5B55] line-clamp-2 leading-relaxed hidden sm:block">
                        {product.description}
                      </p>
                    )}
                  </div>
                </button>

                <div className="px-3.5 sm:px-4 pb-3.5 sm:pb-4 pt-2 border-t border-[#F3F1EC] flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-baseline gap-2 tabular-nums">
                    <span className="text-sm sm:text-[15px] font-semibold text-[#141413]">
                      {formatNaira(finalPrice)}
                    </span>
                    {storeDiscount > 0 && (
                      <span className="text-xs text-[#5E5B55] line-through">
                        {formatNaira(product.price)}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={outOfStock}
                    onClick={() => onQuickAdd(product)}
                    aria-label={`Add ${product.name} to bag`}
                    className="w-9 h-9 flex items-center justify-center rounded-sm bg-[#F3F1EC] text-[#141413] hover:bg-[#141413] hover:text-[#FAF9F6] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
                  >
                    <Plus size={16} strokeWidth={2} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
