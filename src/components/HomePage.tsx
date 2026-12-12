import { ArrowRight, MapPin, MessageCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { Product } from '../types';

interface HomePageProps {
  onNavigateShop: (category?: string) => void;
  products: Product[];
  onSelectProduct: (product: Product) => void;
  getProductImage: (imageKey: string) => string;
  formatNaira: (value: number) => string;
  storeDiscount: number;
  whatsappLink: string;
}

const DEPARTMENTS = [
  { label: 'Sneakers', category: 'SNEAKERS', note: 'Everyday & court silhouettes' },
  { label: 'Corporate & Dress', category: 'CORPORATE SHOES', note: 'Polished leather footwear' },
  { label: 'Slides & Sandals', category: 'SLIDE', note: 'Easy warm-weather pairs' },
  { label: 'Apparel & Denim', category: 'CLOTHE', note: 'Tees, shirts & structured denim' },
];

export default function HomePage({
  onNavigateShop,
  products,
  onSelectProduct,
  getProductImage,
  formatNaira,
  storeDiscount,
  whatsappLink,
}: HomePageProps) {
  const heroProduct = products.find((p) => Boolean(p.image));
  const featuredProducts = products.slice(0, 6);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="bg-[#FAF9F6]"
    >
      {/* 1. Editorial Hero — only displays real added product photo if available, otherwise leaves the space blank */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 md:pt-16 md:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5E5B55]">
              Lagos Island Flagship
            </p>
            <h1 className="font-display font-semibold text-4xl sm:text-5xl lg:text-[3.75rem] leading-[1.06] tracking-tight text-[#141413]">
              Footwear and wardrobe essentials built for daily wear.
            </h1>
            <p className="text-base text-[#5E5B55] leading-relaxed max-w-md">
              Curated sneakers, leather shoes, slides, and heavyweight apparel from our Mandilas showroom, delivered across Nigeria.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigateShop('ALL')}
                className="inline-flex items-center gap-2.5 bg-[#141413] text-[#FAF9F6] hover:bg-[#C2410C] transition-colors px-7 py-3.5 text-sm font-medium rounded-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413]"
              >
                <span>Shop Collection</span>
                <ArrowRight size={16} />
              </button>

              <a
                href="#showroom"
                className="inline-flex items-center gap-2 border border-[#141413]/20 hover:border-[#141413] text-[#141413] transition-colors px-6 py-3.5 text-sm font-medium rounded-sm"
              >
                <MapPin size={15} />
                <span>Visit Store</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            {heroProduct && heroProduct.image ? (
              <button
                type="button"
                onClick={() => onSelectProduct(heroProduct)}
                className="group block w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413]"
              >
                <div className="aspect-[4/3] w-full overflow-hidden rounded-sm bg-[#F3F1EC] border border-[#E5E1D8]">
                  <img
                    src={getProductImage(heroProduct.image)}
                    alt={heroProduct.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="flex items-center justify-between pt-3 text-sm">
                  <span className="font-medium text-[#141413] group-hover:text-[#C2410C] transition-colors">
                    {heroProduct.name}
                  </span>
                  <span className="tabular-nums font-semibold text-[#141413]">
                    {formatNaira(
                      storeDiscount > 0
                        ? heroProduct.price * (1 - storeDiscount / 100)
                        : heroProduct.price
                    )}
                  </span>
                </div>
              </button>
            ) : (
              <div className="aspect-[4/3] w-full" aria-hidden="true" />
            )}
          </div>
        </div>
      </section>

      {/* 2. Added Products Grid (only renders when real products exist) & Shop Departments */}
      <section className="border-t border-[#E5E1D8] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-20 space-y-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5E5B55]">
                {featuredProducts.length > 0 ? 'New Arrivals' : 'Departments'}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#141413]">
                {featuredProducts.length > 0 ? 'Selected Pieces' : 'Browse by Category'}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onNavigateShop('ALL')}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#141413] hover:text-[#C2410C] transition-colors cursor-pointer self-start sm:self-auto"
            >
              <span>View full catalog</span>
              <ArrowRight size={15} />
            </button>
          </div>

          {featuredProducts.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
              {featuredProducts.map((product) => {
                const discountedPrice =
                  storeDiscount > 0 ? product.price * (1 - storeDiscount / 100) : product.price;
                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="group text-left bg-[#FAF9F6] border border-[#E5E1D8] hover:border-[#141413]/40 rounded-sm overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413]"
                  >
                    <div className="aspect-square bg-[#F3F1EC] overflow-hidden relative">
                      <img
                        src={getProductImage(product.image)}
                        alt={product.name}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        referrerPolicy="no-referrer"
                      />
                      {product.stock <= 2 && product.stock > 0 && (
                        <span className="absolute top-3 left-3 bg-white/95 text-[#141413] text-xs font-medium px-2.5 py-1 border border-[#E5E1D8]">
                          Only {product.stock} left
                        </span>
                      )}
                    </div>
                    <div className="p-4 sm:p-5 space-y-1.5">
                      <p className="text-xs font-medium uppercase tracking-wider text-[#5E5B55]">
                        {product.category}
                      </p>
                      <h3 className="text-base font-semibold text-[#141413] group-hover:text-[#C2410C] transition-colors line-clamp-1">
                        {product.name}
                      </h3>
                      <div className="flex items-center gap-2 pt-0.5 tabular-nums text-[15px]">
                        <span className="font-semibold text-[#141413]">
                          {formatNaira(discountedPrice)}
                        </span>
                        {storeDiscount > 0 && (
                          <span className="text-xs text-[#5E5B55] line-through">
                            {formatNaira(product.price)}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Department Links */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {DEPARTMENTS.map((dept) => (
              <button
                key={dept.category}
                type="button"
                onClick={() => onNavigateShop(dept.category)}
                className="group p-5 bg-[#FAF9F6] border border-[#E5E1D8] hover:border-[#141413] rounded-sm text-left transition-colors cursor-pointer flex items-center justify-between gap-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413]"
              >
                <div>
                  <h3 className="text-base font-semibold text-[#141413] group-hover:text-[#C2410C] transition-colors">
                    {dept.label}
                  </h3>
                  <p className="text-xs text-[#5E5B55] mt-1">{dept.note}</p>
                </div>
                <ArrowRight
                  size={16}
                  className="text-[#5E5B55] group-hover:text-[#141413] group-hover:translate-x-0.5 transition-all shrink-0"
                />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Flagship Showroom & Direct Service */}
      <section id="showroom" className="border-t border-[#E5E1D8] bg-[#FAF9F6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-20">
          <div className="max-w-2xl space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5E5B55]">
              Mandilas Showroom
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#141413]">
              Visit our Lagos Island store or order on WhatsApp.
            </h2>
            <p className="text-base text-[#5E5B55] leading-relaxed">
              Progress Plaza, Shop A11, Ground Floor, Imam Ligali Street, Mandilas, Lagos Island. Every order is confirmed and shipped nationwide across Nigeria.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              {whatsappLink && (
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 bg-[#141413] text-[#FAF9F6] hover:bg-[#C2410C] transition-colors px-6 py-3.5 text-sm font-medium rounded-sm"
                >
                  <MessageCircle size={16} />
                  <span>Message on WhatsApp</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => onNavigateShop('ALL')}
                className="inline-flex items-center gap-2 text-sm font-medium text-[#141413] hover:text-[#C2410C] px-2 py-3 cursor-pointer"
              >
                <span>Browse Shop</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </div>
      </section>
    </motion.div>
  );
}
