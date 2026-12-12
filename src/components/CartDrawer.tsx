import { FormEvent, useState } from 'react';
import { CheckCircle2, ExternalLink, Minus, Plus, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { CartItem } from '../types';
import { formatCategoryLabel } from './ShopView';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  storeDiscount: number;
  getProductImage: (imageKey: string) => string;
  formatNaira: (value: number) => string;
  onUpdateQty: (productId: string, size: string, change: number) => void;
  onRemoveItem: (productId: string, size: string) => void;
  onCheckout: (customerName: string) => Promise<{ orderId: string; whatsappUrl: string; total: number } | null>;
}

export default function CartDrawer({
  open,
  onClose,
  cart,
  storeDiscount,
  getProductImage,
  formatNaira,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderId: string;
    whatsappUrl: string;
    total: number;
    customerName: string;
  } | null>(null);

  const subtotal = cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  const total = storeDiscount > 0 ? subtotal * (1 - storeDiscount / 100) : subtotal;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = customerName.trim();
    if (!trimmed || cart.length === 0 || submitting) return;

    setSubmitting(true);
    const result = await onCheckout(trimmed);
    setSubmitting(false);

    if (result) {
      setConfirmedOrder({ ...result, customerName: trimmed });
      setCustomerName('');
    }
  };

  const handleClose = () => {
    setConfirmedOrder(null);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#141413]/45 backdrop-blur-xs">
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.25 }}
            className="w-full max-w-md bg-[#FAF9F6] h-full flex flex-col border-l border-[#E5E1D8] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E1D8] bg-white">
              <h2 className="font-display text-2xl font-semibold text-[#141413]">
                Shopping Bag
              </h2>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close shopping bag"
                className="w-10 h-10 flex items-center justify-center rounded-sm text-[#5E5B55] hover:text-[#141413] hover:bg-[#F3F1EC] transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {confirmedOrder ? (
                <div className="bg-white border border-[#E5E1D8] rounded-sm p-6 space-y-5 mt-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 size={22} className="text-emerald-700 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <h3 className="text-base font-semibold text-[#141413]">
                        Order {confirmedOrder.orderId} Ready
                      </h3>
                      <p className="text-sm text-[#5E5B55] leading-relaxed">
                        Thanks, {confirmedOrder.customerName}. Open WhatsApp below to send your order details ({formatNaira(confirmedOrder.total)}) directly to our Mandilas store team.
                      </p>
                    </div>
                  </div>

                  <a
                    href={confirmedOrder.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full h-12 bg-[#141413] text-[#FAF9F6] hover:bg-[#C2410C] transition-colors rounded-sm text-sm font-medium inline-flex items-center justify-center gap-2"
                  >
                    <span>Send Order on WhatsApp</span>
                    <ExternalLink size={15} />
                  </a>

                  <button
                    type="button"
                    onClick={handleClose}
                    className="w-full h-11 border border-[#E5E1D8] hover:border-[#141413] text-[#141413] text-sm font-medium rounded-sm transition-colors cursor-pointer"
                  >
                    Continue Shopping
                  </button>
                </div>
              ) : cart.length === 0 ? (
                <div className="text-center py-16 space-y-3">
                  <p className="text-base font-medium text-[#141413]">Your bag is empty</p>
                  <p className="text-sm text-[#5E5B55]">
                    Add items from the catalog to place an order.
                  </p>
                </div>
              ) : (
                cart.map((item) => {
                  const unitPrice =
                    storeDiscount > 0
                      ? item.product.price * (1 - storeDiscount / 100)
                      : item.product.price;
                  return (
                    <div
                      key={`${item.product.id}-${item.size}`}
                      className="flex gap-4 bg-white border border-[#E5E1D8] rounded-sm p-3.5"
                    >
                      <img
                        src={getProductImage(item.product.image)}
                        alt={item.product.name}
                        className="w-20 h-20 object-cover rounded-sm bg-[#F3F1EC] shrink-0"
                        referrerPolicy="no-referrer"
                      />
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs text-[#5E5B55] uppercase tracking-wider">
                              {formatCategoryLabel(item.product.category)}
                            </p>
                            <h3 className="text-sm font-semibold text-[#141413] truncate">
                              {item.product.name}
                            </h3>
                            <p className="text-xs text-[#5E5B55] mt-0.5">
                              Size: {item.size}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.product.id, item.size)}
                            aria-label={`Remove ${item.product.name}`}
                            className="p-1.5 text-[#5E5B55] hover:text-red-700 transition-colors cursor-pointer"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>

                        <div className="flex items-center justify-between pt-2">
                          <span className="text-sm font-semibold text-[#141413] tabular-nums">
                            {formatNaira(unitPrice * item.quantity)}
                          </span>

                          <div className="inline-flex items-center border border-[#E5E1D8] rounded-sm bg-[#FAF9F6]">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.product.id, item.size, -1)}
                              aria-label="Decrease quantity"
                              className="w-8 h-8 flex items-center justify-center text-[#5E5B55] hover:text-[#141413] cursor-pointer"
                            >
                              <Minus size={13} />
                            </button>
                            <span className="w-7 text-center text-xs font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.product.id, item.size, 1)}
                              aria-label="Increase quantity"
                              className="w-8 h-8 flex items-center justify-center text-[#5E5B55] hover:text-[#141413] cursor-pointer"
                            >
                              <Plus size={13} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer Checkout Form */}
            {!confirmedOrder && cart.length > 0 && (
              <div className="p-6 border-t border-[#E5E1D8] bg-white space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-[#5E5B55]">Total</span>
                  <span className="text-xl font-semibold text-[#141413] tabular-nums">
                    {formatNaira(total)}
                  </span>
                </div>

                <form onSubmit={handleSubmit} className="space-y-3">
                  <input
                    required
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full h-11 bg-[#FAF9F6] border border-[#E5E1D8] focus:border-[#141413] rounded-sm px-4 text-sm text-[#141413] placeholder:text-[#5E5B55]/70 outline-none"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full h-12 bg-[#141413] text-[#FAF9F6] hover:bg-[#C2410C] disabled:opacity-50 transition-colors rounded-sm text-sm font-medium cursor-pointer"
                  >
                    {submitting ? 'Preparing Order...' : 'Checkout via WhatsApp'}
                  </button>
                </form>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
