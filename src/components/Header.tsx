import { useState } from 'react';
import { Menu, Search, ShoppingBag, X } from 'lucide-react';
import blazeLogo from '../assets/images/blazebro_circle_logo_sm.jpg';

interface HeaderProps {
  activeView: 'home' | 'shop' | 'admin';
  selectedCategory: string;
  cartCount: number;
  onNavigateHome: () => void;
  onNavigateCategory: (category: string) => void;
  onOpenCart: () => void;
  onSearchTrigger: () => void;
}

export default function Header({
  activeView,
  selectedCategory,
  cartCount,
  onNavigateHome,
  onNavigateCategory,
  onOpenCart,
  onSearchTrigger,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    {
      label: 'Home',
      active: activeView === 'home',
      onClick: () => {
        onNavigateHome();
        setMobileMenuOpen(false);
      },
    },
    {
      label: 'Shop All',
      active: activeView === 'shop' && selectedCategory === 'ALL',
      onClick: () => {
        onNavigateCategory('ALL');
        setMobileMenuOpen(false);
      },
    },
    {
      label: 'Footwear',
      active: activeView === 'shop' && ['SHOES', 'SNEAKERS', 'CORPORATE SHOES', 'SANDALS', 'SLIDE', 'SLIPPERS'].includes(selectedCategory),
      onClick: () => {
        onNavigateCategory('SNEAKERS');
        setMobileMenuOpen(false);
      },
    },
    {
      label: 'Apparel',
      active: activeView === 'shop' && ['CLOTHE', 'DENIM JEAN'].includes(selectedCategory),
      onClick: () => {
        onNavigateCategory('CLOTHE');
        setMobileMenuOpen(false);
      },
    },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F6]/95 backdrop-blur-md border-b border-[#E5E1D8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left: Brand Logo */}
        <button
          type="button"
          onClick={() => {
            onNavigateHome();
            setMobileMenuOpen(false);
          }}
          aria-label="BlazeBro Home"
          className="flex items-center gap-2.5 shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#141413]"
        >
          <img
            src={blazeLogo}
            alt="BlazeBro"
            width={44}
            height={44}
            decoding="async"
            className="w-11 h-11 rounded-full object-cover"
          />
          <span className="font-display text-2xl font-semibold tracking-tight text-[#141413] hidden sm:inline">
            BlazeBro
          </span>
        </button>

        {/* Center: Navigation Links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-8">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className={`text-sm font-medium transition-colors cursor-pointer py-1 border-b-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#141413] ${
                item.active
                  ? 'text-[#141413] border-[#141413]'
                  : 'text-[#5E5B55] border-transparent hover:text-[#141413]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Right: Search & Bag */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onSearchTrigger}
            aria-label="Search catalog"
            className="w-11 h-11 flex items-center justify-center text-[#141413] hover:bg-[#F3F1EC] rounded-sm transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413]"
          >
            <Search size={18} strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping bag (${cartCount} items)`}
            className="h-11 px-3.5 sm:px-4 flex items-center gap-2 bg-[#141413] text-[#FAF9F6] hover:bg-[#C2410C] transition-colors rounded-sm text-sm font-medium cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413]"
          >
            <ShoppingBag size={16} strokeWidth={1.75} />
            <span className="hidden sm:inline">Bag</span>
            <span className="tabular-nums text-xs bg-[#FAF9F6]/15 px-1.5 py-0.5 rounded-sm min-w-[20px] text-center">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            className="md:hidden w-11 h-11 flex items-center justify-center text-[#141413] hover:bg-[#F3F1EC] rounded-sm transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413]"
          >
            {mobileMenuOpen ? <X size={20} strokeWidth={1.75} /> : <Menu size={20} strokeWidth={1.75} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E5E1D8] bg-[#FAF9F6] px-4 py-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className={`w-full text-left px-3 py-3 text-sm font-medium rounded-sm transition-colors cursor-pointer ${
                item.active
                  ? 'bg-[#F3F1EC] text-[#141413]'
                  : 'text-[#5E5B55] hover:bg-[#F3F1EC] hover:text-[#141413]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
