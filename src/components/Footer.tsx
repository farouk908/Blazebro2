import { MapPin, MessageCircle } from 'lucide-react';
import blazeLogo from '../assets/images/blazebro_circle_logo_sm.jpg';

interface FooterProps {
  whatsappDisplay: string;
  whatsappLink: string;
  onNavigateCategory: (category: string) => void;
  onNavigateHome: () => void;
}

export default function Footer({
  whatsappDisplay,
  whatsappLink,
  onNavigateCategory,
  onNavigateHome,
}: FooterProps) {
  return (
    <footer className="border-t border-[#E5E1D8] bg-[#FAF9F6] text-[#141413]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
        {/* Brand */}
        <div className="md:col-span-5 space-y-3">
          <button
            type="button"
            onClick={onNavigateHome}
            aria-label="BlazeBro Home"
            className="inline-flex items-center gap-3 cursor-pointer"
          >
            <img
              src={blazeLogo}
              alt="BlazeBro"
              width={56}
              height={56}
              decoding="async"
              className="w-14 h-14 rounded-full object-cover"
            />
            <span className="font-display text-2xl font-semibold tracking-tight text-[#141413]">
              BlazeBro
            </span>
          </button>
          <p className="text-sm text-[#5E5B55] leading-relaxed max-w-sm">
            Contemporary footwear, leather shoes, slides, denim, and everyday streetwear based in Lagos, Nigeria.
          </p>
        </div>

        {/* Shop Links */}
        <div className="md:col-span-3 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5E5B55]">
            Shop
          </h3>
          <ul className="space-y-2 text-sm">
            {[
              { label: 'All Products', category: 'ALL' },
              { label: 'Sneakers', category: 'SNEAKERS' },
              { label: 'Corporate Shoes', category: 'CORPORATE SHOES' },
              { label: 'Slides & Sandals', category: 'SLIDE' },
              { label: 'Apparel & Denim', category: 'CLOTHE' },
            ].map((item) => (
              <li key={item.label}>
                <button
                  type="button"
                  onClick={() => onNavigateCategory(item.category)}
                  className="text-[#141413] hover:text-[#C2410C] transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Showroom & Contact */}
        <div className="md:col-span-4 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5E5B55]">
            Visit & Contact
          </h3>
          <div className="space-y-2.5 text-sm text-[#5E5B55]">
            <p className="flex items-start gap-2 leading-relaxed">
              <MapPin size={16} className="shrink-0 mt-0.5 text-[#141413]" />
              <span>
                Progress Plaza, Shop A11 Ground Floor, Imam Ligali Street, Mandilas, Lagos Island
              </span>
            </p>
            {whatsappLink && (
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 font-medium text-[#141413] hover:text-[#C2410C] transition-colors"
              >
                <MessageCircle size={16} />
                <span>WhatsApp: {whatsappDisplay}</span>
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-[#E5E1D8] py-5 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-[#5E5B55]">
        <span>© {new Date().getFullYear()} BlazeBro. All rights reserved.</span>
        <span>Nationwide delivery from Lagos Island.</span>
      </div>
    </footer>
  );
}
