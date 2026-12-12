import { ArrowLeft, ShoppingBag } from 'lucide-react';
import { motion } from 'motion/react';
import { Product } from '../types';
import { formatCategoryLabel } from './ShopView';

interface ProductDetailViewProps {
  product: Product;
  mediaList: { type: 'image' | 'video'; url: string }[];
  activeMediaIndex: number;
  setActiveMediaIndex: (idx: number) => void;
  selectedSize: string;
  setSelectedSize: (size: string) => void;
  getProductImage: (imageKey: string) => string;
  formatNaira: (value: number) => string;
  storeDiscount: number;
  onBack: () => void;
  onSelectCategory: (cat: string) => void;
  onAddToCart: (product: Product, size: string) => void;
}

export default function ProductDetailView({
  product,
  mediaList,
  activeMediaIndex,
  setActiveMediaIndex,
  selectedSize,
  setSelectedSize,
  getProductImage,
  formatNaira,
  storeDiscount,
  onBack,
  onSelectCategory,
  onAddToCart,
}: ProductDetailViewProps) {
  const currentMedia = mediaList[activeMediaIndex] || mediaList[0] || { type: 'image', url: product.image };
  const finalPrice = storeDiscount > 0 ? product.price * (1 - storeDiscount / 100) : product.price;
  const outOfStock = product.stock <= 0;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="space-y-8"
      >
        {/* Breadcrumb & Back */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E5E1D8]">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm text-[#5E5B55]">
            <button
              type="button"
              onClick={onBack}
              className="hover:text-[#141413] transition-colors cursor-pointer"
            >
              Shop
            </button>
            <span>/</span>
            <button
              type="button"
              onClick={() => {
                onSelectCategory(product.category);
                onBack();
              }}
              className="hover:text-[#141413] transition-colors cursor-pointer"
            >
              {formatCategoryLabel(product.category)}
            </button>
            <span>/</span>
            <span className="text-[#141413] font-medium truncate max-w-[180px] sm:max-w-xs">
              {product.name}
            </span>
          </nav>

          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#141413] hover:text-[#C2410C] transition-colors cursor-pointer py-1"
          >
            <ArrowLeft size={16} />
            <span>Back to Shop</span>
          </button>
        </div>

        {/* Product Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left: Media Gallery */}
          <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-4">
            <div className="aspect-square w-full bg-[#F3F1EC] border border-[#E5E1D8] rounded-sm overflow-hidden relative">
              {currentMedia.type === 'video' ? (
                <video
                  src={currentMedia.url}
                  controls
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <img
                  src={getProductImage(currentMedia.url)}
                  alt={product.name}
                  onError={(e) => {
                    const target = e.currentTarget;
                    if (!target.dataset.fallback) {
                      target.dataset.fallback = '1';
                      target.src = getProductImage('');
                    }
                  }}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              )}
            </div>

            {mediaList.length > 1 && (
              <div className="grid grid-cols-5 gap-3">
                {mediaList.map((media, index) => {
                  const isActive = index === activeMediaIndex;
                  return (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setActiveMediaIndex(index)}
                      className={`aspect-square rounded-sm overflow-hidden border transition-all cursor-pointer bg-[#F3F1EC] ${
                        isActive
                          ? 'border-[#141413] ring-1 ring-[#141413]'
                          : 'border-[#E5E1D8] hover:border-[#141413]/50'
                      }`}
                    >
                      {media.type === 'video' ? (
                        <div className="w-full h-full bg-[#141413] relative flex items-center justify-center">
                          <video src={media.url} className="w-full h-full object-cover opacity-75" muted />
                          <span className="absolute text-white text-xs font-semibold">Video</span>
                        </div>
                      ) : (
                        <img
                          src={getProductImage(media.url)}
                          alt={`${product.name} view ${index + 1}`}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Purchase Module */}
          <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-6">
            <div className="space-y-3 border-b border-[#E5E1D8] pb-6">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5E5B55]">
                {formatCategoryLabel(product.category)}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#141413]">
                {product.name}
              </h1>

              <div className="flex flex-wrap items-baseline gap-3 tabular-nums pt-1">
                <span className="text-2xl font-semibold text-[#141413]">
                  {formatNaira(finalPrice)}
                </span>
                {storeDiscount > 0 && (
                  <>
                    <span className="text-base text-[#5E5B55] line-through">
                      {formatNaira(product.price)}
                    </span>
                    <span className="text-xs font-semibold text-[#C2410C]">
                      Save {storeDiscount}%
                    </span>
                  </>
                )}
              </div>

              <p className="text-sm text-[#5E5B55]">
                {outOfStock
                  ? 'Currently out of stock'
                  : product.stock <= 2
                    ? `Only ${product.stock} left in stock`
                    : 'In stock and ready for dispatch'}
              </p>
            </div>

            {/* Size Selection */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-[#141413]">Select Size</span>
                {selectedSize && (
                  <span className="text-[#5E5B55]">Selected: {selectedSize}</span>
                )}
              </div>

              {product.sizes && product.sizes.length > 0 ? (
                <div className="flex flex-wrap gap-2.5">
                  {product.sizes.map((size) => {
                    const isSelected = selectedSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        className={`min-w-[52px] h-11 px-4 rounded-sm border text-sm font-medium transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#141413] text-[#FAF9F6] border-[#141413]'
                            : 'bg-white text-[#141413] border-[#E5E1D8] hover:border-[#141413]'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-[#5E5B55]">One size</p>
              )}
            </div>

            {/* Add to Bag Button */}
            <div className="pt-2">
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => onAddToCart(product, selectedSize || 'OS')}
                className="w-full h-13 bg-[#141413] text-[#FAF9F6] hover:bg-[#C2410C] disabled:opacity-40 disabled:cursor-not-allowed transition-colors rounded-sm text-sm font-medium inline-flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <ShoppingBag size={18} />
                <span>{outOfStock ? 'Out of Stock' : 'Add to Bag'}</span>
              </button>
            </div>

            {/* Description & Details */}
            {product.description && (
              <div className="pt-6 border-t border-[#E5E1D8] space-y-2">
                <h2 className="text-sm font-semibold text-[#141413]">Description</h2>
                <p className="text-sm text-[#5E5B55] leading-relaxed">{product.description}</p>
              </div>
            )}

            {product.specs && product.specs.length > 0 && (
              <div className="pt-6 border-t border-[#E5E1D8] space-y-2.5">
                <h2 className="text-sm font-semibold text-[#141413]">Details</h2>
                <ul className="space-y-1.5 text-sm text-[#5E5B55]">
                  {product.specs.map((spec, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="text-[#C2410C] mt-0.5">•</span>
                      <span>{spec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </main>
  );
}
