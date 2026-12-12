import LZString from 'lz-string';
import { FormEvent, lazy, Suspense, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import Footer from './components/Footer';
import Header from './components/Header';
import HomePage from './components/HomePage';
import { CartItem, Product, SystemSettings } from './types';

const AdminView = lazy(() => import('./components/AdminView'));
const CartDrawer = lazy(() => import('./components/CartDrawer'));
const ProductDetailView = lazy(() => import('./components/ProductDetailView'));
const ShopView = lazy(() => import('./components/ShopView'));

const FAKE_DEMO_IDS = new Set([
  'prod-acc-01',
  'prod-acc-02',
  'prod-acc-03',
  'prod-acc-04',
  'prod-01',
  'prod-02',
  'prod-03',
  'prod-04',
  'prod-05',
]);

const FALLBACK_IMAGE_DATA_URL =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='600' height='600' viewBox='0 0 600 600'><rect width='100%' height='100%' fill='%23F3F1EC'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' font-family='Georgia, serif' font-size='48' fill='%235E5B55'>BB</text></svg>";

const FAKE_DEMO_CODES = new Set([
  'BLZ-01',
  'BLZ-02',
  'BLZ-03',
  'BLZ-04',
  'BLZ-05',
  'BLZ-ACC-01',
  'BLZ-ACC-02',
  'BLZ-ACC-03',
  'BLZ-ACC-04',
]);

const stripFakeProducts = (list: unknown): Product[] => {
  if (!Array.isArray(list)) return [];
  return list.filter((p): p is Product => {
    if (!p || typeof p !== 'object' || !('id' in p)) return false;
    const prod = p as Product;
    if (FAKE_DEMO_IDS.has(prod.id)) return false;
    if (typeof prod.code === 'string' && FAKE_DEMO_CODES.has(prod.code.toUpperCase())) return false;
    if (
      typeof prod.image === 'string' &&
      (prod.image.includes('images.unsplash.com') || prod.image.includes('blz_0'))
    ) {
      return false;
    }
    return true;
  });
};

const safeGetLocalStorage = (key: string) => {
  try {
    const data = localStorage.getItem(key);
    if (!data) return null;
    if (data.startsWith('{') || data.startsWith('[')) {
      return data;
    }
    return LZString.decompressFromUTF16(data) || data;
  } catch {
    return null;
  }
};

const safeSetLocalStorage = (key: string, value: string) => {
  try {
    const compressed = LZString.compressToUTF16(value);
    if (compressed.length > 2000000) {
      return;
    }
    localStorage.setItem(key, compressed);
  } catch {
    try {
      if (key !== 'blazebro_products_cache') {
        localStorage.removeItem('blazebro_products_cache');
      }
    } catch {
      // Ignore storage quota cleanup error
    }
  }
};

const fetchWithTimeout = async (url: string, options: RequestInit = {}, timeoutMs = 8000) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
};

const clearUrlHash = () => {
  if (window.location.hash) {
    try {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    } catch {
      window.location.hash = '';
    }
  }
};

export default function App() {
  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const cached = safeGetLocalStorage('blazebro_products_cache');
      return cached ? stripFakeProducts(JSON.parse(cached)) : [];
    } catch {
      return [];
    }
  });
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<string>('RECENCY_DESC');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [activeMediaIndex, setActiveMediaIndex] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [settings, setSettings] = useState<SystemSettings>(() => {
    const defaults: SystemSettings = {
      whatsappNumber: '2348021709098',
      latitude: '6.4542',
      longitude: '3.3887',
      tagline: 'Contemporary footwear and everyday streetwear from Lagos Island.',
      adminPasscode: '1337',
      allowAiAdvisor: false,
      storeDiscount: 0,
    };
    try {
      const cached = safeGetLocalStorage('blazebro_settings_cache');
      return cached ? JSON.parse(cached) : defaults;
    } catch {
      return defaults;
    }
  });

  const [systemStatus, setSystemStatus] = useState<{
    supabaseConfigured: boolean;
    supabaseReachable?: boolean;
    cloudinaryConfigured: boolean;
    productCount: number;
  } | null>(null);
  const [cloudinaryVault, setCloudinaryVault] = useState<
    { public_id: string; url: string; created_at: string }[]
  >([]);
  const [loadingVault, setLoadingVault] = useState(false);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [cachedBackupCount, setCachedBackupCount] = useState<number>(0);

  const [activeView, setActiveView] = useState<'home' | 'shop' | 'admin'>('home');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [showPasscodeModal, setShowPasscodeModal] = useState(false);

  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [newSpecInput, setNewSpecInput] = useState('');
  const [mediaUrlInput, setMediaUrlInput] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [adminNotice, setAdminNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const showNotice = (type: 'success' | 'error', text: string) => {
    setAdminNotice({ type, text });
    setTimeout(() => setAdminNotice(null), 5000);
  };

  useEffect(() => {
    fetchSystemStatus();
    fetchProducts();
    fetchSettings();
    incrementViews();

    const initialHash = window.location.hash;
    if (initialHash === '#admin') {
      setActiveView('admin');
    } else if (initialHash === '#shop' || initialHash.startsWith('#product-')) {
      setActiveView('shop');
    } else {
      setActiveView('home');
    }

    const handleHashChange = () => {
      const hash = window.location.hash;
      if (hash === '#admin') {
        setActiveView('admin');
      } else if (hash === '#shop' || hash.startsWith('#product-')) {
        setActiveView('shop');
      } else if (hash === '#home' || hash === '') {
        setActiveView('home');
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, []);

  useEffect(() => {
    if (activeView === 'admin' && !isAdminUnlocked) {
      setShowPasscodeModal(true);
    }
  }, [activeView, isAdminUnlocked]);

  const fetchSystemStatus = async () => {
    try {
      const res = await fetch('/api/system/status');
      if (res.ok) {
        const data = await res.json();
        setSystemStatus(data);
      }
    } catch {
      // Silently ignore status probe failure
    }
  };

  const loadCloudinaryVault = async () => {
    setLoadingVault(true);
    try {
      const res = await fetch('/api/cloudinary/media');
      const data = await res.json();
      if (res.ok && data.success) {
        setCloudinaryVault(data.media || []);
        setVaultOpen(true);
      } else {
        showNotice('error', data.error || 'Cloudinary is not configured yet.');
      }
    } catch {
      showNotice('error', 'Could not load Cloudinary media.');
    } finally {
      setLoadingVault(false);
    }
  };

  const fetchProducts = async () => {
    try {
      try {
        localStorage.removeItem('blazebro_custom_products');
      } catch {
        // Ignore cleanup failure
      }

      let existingCached: Product[] = [];
      try {
        const cachedRaw =
          safeGetLocalStorage('blazebro_products_cache') ||
          safeGetLocalStorage('blazebro_products_backup');
        if (cachedRaw) {
          existingCached = stripFakeProducts(JSON.parse(cachedRaw));
          if (existingCached.length > 0) {
            safeSetLocalStorage('blazebro_products_backup', JSON.stringify(existingCached));
          }
        }
      } catch {
        // Ignore corrupt cache
      }

      const res = await fetchWithTimeout('/api/products');
      const rawData = await res.json();
      const data = stripFakeProducts(rawData);

      setProducts(data);
      if (data.length > 0) {
        safeSetLocalStorage('blazebro_products_cache', JSON.stringify(data));
        safeSetLocalStorage('blazebro_products_backup', JSON.stringify(data));
        setCachedBackupCount(0);
      } else {
        setCachedBackupCount(existingCached.length);
      }
    } catch {
      try {
        const cached = safeGetLocalStorage('blazebro_products_cache');
        if (cached) {
          setProducts(stripFakeProducts(JSON.parse(cached)));
        }
      } catch {
        // Ignore fallback failure
      }
    }
  };

  const restoreBackupProducts = async () => {
    try {
      const backupRaw =
        safeGetLocalStorage('blazebro_products_backup') ||
        safeGetLocalStorage('blazebro_products_cache');
      if (!backupRaw) return;
      const backupItems = stripFakeProducts(JSON.parse(backupRaw));
      if (backupItems.length === 0) return;

      await Promise.all(
        backupItems.map((prod) =>
          fetch('/api/products', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(prod),
          })
        )
      );
      showNotice('success', `Restored ${backupItems.length} cached products.`);
      await fetchProducts();
    } catch {
      showNotice('error', 'Failed to restore cached products.');
    }
  };

  const fetchSettings = async () => {
    try {
      const res = await fetchWithTimeout('/api/settings');
      const data = await res.json();
      setSettings(data);
      safeSetLocalStorage('blazebro_settings_cache', JSON.stringify(data));
    } catch {
      try {
        const stored = safeGetLocalStorage('blazebro_settings_cache');
        if (stored) {
          setSettings(JSON.parse(stored));
        }
      } catch {
        // Ignore settings cache error
      }
    }
  };

  const incrementViews = async () => {
    try {
      if (sessionStorage.getItem('blazebro_viewed')) return;
      sessionStorage.setItem('blazebro_viewed', '1');
    } catch {
      // Ignore sessionStorage restrictions
    }
    try {
      await fetch('/api/stats/increment-views', { method: 'POST', keepalive: true });
    } catch {
      // Ignore view counter error
    }
  };

  const selectProduct = (product: Product) => {
    setSelectedProduct(product);
    setActiveMediaIndex(0);
    window.location.hash = `product-${product.code}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goBackToCatalog = () => {
    setSelectedProduct(null);
    window.location.hash = 'shop';
  };

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#product-') && products.length > 0) {
        const code = hash.replace('#product-', '');
        const found = products.find((p) => p.code === code);
        if (found) {
          setSelectedProduct(found);
          setActiveMediaIndex(0);
        }
      } else if (!hash.startsWith('#product-') && activeView !== 'admin') {
        setSelectedProduct(null);
      }
    };

    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [products, activeView]);

  useEffect(() => {
    if (selectedProduct) {
      if (selectedProduct.sizes && selectedProduct.sizes.length > 0) {
        setSelectedSize(selectedProduct.sizes[0]);
      } else {
        setSelectedSize('OS');
      }
    } else {
      setSelectedSize('');
    }
  }, [selectedProduct]);

  const getProductImage = (imageKey: string) => {
    return imageKey || FALLBACK_IMAGE_DATA_URL;
  };

  const getProductMediaList = (product: Product) => {
    const list: { type: 'image' | 'video'; url: string }[] = [];
    if (product.images && product.images.length > 0) {
      product.images.forEach((img) => {
        if (img) list.push({ type: 'image', url: img });
      });
    } else if (product.image) {
      list.push({ type: 'image', url: product.image });
    }

    if (product.videos && product.videos.length > 0) {
      product.videos.forEach((vid) => {
        if (vid) list.push({ type: 'video', url: vid });
      });
    }
    return list;
  };

  const formatNaira = (value: number) => {
    return '₦' + Math.round(value).toLocaleString('en-NG');
  };

  const formatPhoneNumber = (num: string) => {
    if (!num) return '';
    if (num.startsWith('234') && num.length === 13) {
      return '0' + num.slice(3);
    }
    return num;
  };

  const getWhatsAppLink = (num: string, text?: string) => {
    if (!num) return '';
    const cleaned = num.startsWith('0') ? '234' + num.slice(1) : num;
    const query = text ? `?text=${encodeURIComponent(text)}` : '';
    return `https://wa.me/${cleaned}${query}`;
  };

  const addToCart = (product: Product, size: string) => {
    const existing = cart.find((item) => item.product.id === product.id && item.size === size);
    if (existing) {
      setCart(
        cart.map((item) =>
          item.product.id === product.id && item.size === size
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      setCart([...cart, { product, size, quantity: 1 }]);
    }
    setCartOpen(true);
  };

  const updateCartQty = (productId: string, size: string, change: number) => {
    setCart(
      cart
        .map((item) => {
          if (item.product.id === productId && item.size === size) {
            const newQty = item.quantity + change;
            return newQty > 0 ? { ...item, quantity: newQty } : item;
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (productId: string, size: string) => {
    setCart(cart.filter((item) => !(item.product.id === productId && item.size === size)));
  };

  const handleCheckout = async (customerName: string) => {
    if (!customerName || cart.length === 0) return null;

    const subtotal = cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
    const total =
      settings.storeDiscount > 0 ? subtotal * (1 - settings.storeDiscount / 100) : subtotal;
    const orderId = `BB-${Date.now().toString().slice(-6)}`;

    const orderData = {
      id: orderId,
      customerName,
      items: cart.map((item) => ({
        productId: item.product.id,
        code: item.product.code,
        name: item.product.name,
        size: item.size,
        quantity: item.quantity,
        price: item.product.price,
      })),
      total,
      status: 'PENDING_WHATSAPP' as const,
    };

    try {
      await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData),
      });
    } catch {
      // Proceed with WhatsApp handoff even if logging endpoint fails
    }

    let orderText = `Hello BlazeBro, I'd like to place an order:\n\n`;
    orderText += `Order Ref: ${orderId}\n`;
    orderText += `Customer: ${customerName}\n\n`;

    cart.forEach((item) => {
      const itemPrice =
        settings.storeDiscount > 0
          ? item.product.price * (1 - settings.storeDiscount / 100)
          : item.product.price;
      orderText += `- ${item.product.name} (Size: ${item.size}, Qty: ${item.quantity}) — ${formatNaira(itemPrice * item.quantity)}\n`;
      const resolvedImg = getProductImage(item.product.image);
      if (resolvedImg.startsWith('http')) {
        orderText += `  Photo: ${resolvedImg}\n`;
      }
    });

    orderText += `\nTotal: ${formatNaira(total)}`;

    const whatsappUrl = getWhatsAppLink(settings.whatsappNumber, orderText);
    setCart([]);
    return { orderId, whatsappUrl, total };
  };

  const handleAdminUnlock = (e: FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    if (passcodeInput === settings.adminPasscode) {
      setIsAdminUnlocked(true);
      setShowPasscodeModal(false);
      setActiveView('admin');
      setPasscodeInput('');
    } else {
      setAdminError('Incorrect passcode. Please try again.');
    }
  };

  const compressMediaFile = (file: File): Promise<{ type: 'image' | 'video'; result: string }> => {
    return new Promise((resolve) => {
      if (file.type.startsWith('video/')) {
        const reader = new FileReader();
        reader.onloadend = () => {
          resolve({ type: 'video', result: typeof reader.result === 'string' ? reader.result : '' });
        };
        reader.onerror = () => resolve({ type: 'video', result: '' });
        reader.readAsDataURL(file);
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result !== 'string') {
          resolve({ type: 'image', result: '' });
          return;
        }

        const originalData = reader.result;
        const img = new window.Image();

        img.onload = () => {
          const MAX_WIDTH = 1000;
          const MAX_HEIGHT = 1000;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height = Math.round(height * (MAX_WIDTH / width));
              width = MAX_WIDTH;
            }
          } else if (height > MAX_HEIGHT) {
            width = Math.round(width * (MAX_HEIGHT / height));
            height = MAX_HEIGHT;
          }

          try {
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, width, height);
              const compressedBase64 = canvas.toDataURL('image/jpeg', 0.8);
              resolve({
                type: 'image',
                result:
                  compressedBase64 === 'data:,' || compressedBase64.length < 50
                    ? originalData
                    : compressedBase64,
              });
            } else {
              resolve({ type: 'image', result: originalData });
            }
          } catch {
            resolve({ type: 'image', result: originalData });
          }
        };
        img.onerror = () => resolve({ type: 'image', result: originalData });
        img.src = originalData;
      };
      reader.onerror = () => resolve({ type: 'image', result: '' });
      reader.readAsDataURL(file);
    });
  };

  const uploadMediaToCloud = async (mediaType: 'image' | 'video', base64Data: string) => {
    if (mediaType !== 'image') return base64Data;
    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64Data }),
      });
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.url) {
          return data.url;
        }
      } else {
        const errData = await response.json().catch(() => ({}));
        showNotice('error', `Upload failed: ${errData.error || response.statusText}`);
      }
    } catch {
      showNotice('error', 'Network error while uploading image.');
    }
    return null;
  };

  const handleMediaFiles = async (files: FileList) => {
    const filePromises = Array.from(files).map((file) => compressMediaFile(file));

    try {
      const results = await Promise.all(filePromises);
      const uploadedResults = await Promise.all(
        results.map(async ({ type, result }) => {
          if (!result) return { type, result };
          const uploadedUrl = await uploadMediaToCloud(type, result);
          return { type, result: uploadedUrl };
        })
      );

      setEditingProduct((prev) => {
        if (!prev) return prev;
        const currentImages = prev.images || (prev.image ? [prev.image] : []);
        const currentVideos = prev.videos || [];
        const newImages = [...currentImages];
        const newVideos = [...currentVideos];
        let coverImage = prev.image;

        uploadedResults.forEach(({ type, result }) => {
          if (!result) return;
          if (type === 'image') {
            newImages.push(result);
            if (!coverImage) coverImage = result;
          } else if (type === 'video') {
            newVideos.push(result);
          }
        });

        return {
          ...prev,
          image: coverImage,
          images: newImages,
          videos: newVideos,
        };
      });
    } catch {
      showNotice('error', 'Unable to process selected files.');
    }
  };

  const startNewProduct = () => {
    setEditingProduct({
      code: '',
      name: '',
      category: 'CLOTHE',
      price: 0,
      stock: 5,
      sizes: ['S', 'M', 'L'],
      description: '',
      specs: [],
      image: '',
      images: [],
      videos: [],
    });
  };

  const startEditProduct = (product: Product) => {
    setEditingProduct({
      ...product,
      images: product.images || (product.image ? [product.image] : []),
      videos: product.videos || [],
    });
  };

  const saveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingProduct || !editingProduct.name) return;

    const updatedProduct = { ...editingProduct };

    if (!updatedProduct.code) {
      const sanitizedName = (updatedProduct.name || 'PROD')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 4);
      updatedProduct.code = `${sanitizedName}-${Math.floor(100 + Math.random() * 900)}`;
    }

    if (!updatedProduct.image && updatedProduct.images && updatedProduct.images.length > 0) {
      updatedProduct.image = updatedProduct.images[0];
    }

    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedProduct),
      });
      if (res.ok) {
        showNotice('success', `Saved "${updatedProduct.name}".`);
        fetchProducts();
        setEditingProduct(null);
      } else {
        showNotice('error', 'Could not save product. Please try again.');
      }
    } catch {
      showNotice('error', 'Network error while saving product.');
    }
  };

  const deleteProduct = async (id: string) => {
    try {
      try {
        const stored = safeGetLocalStorage('blazebro_custom_products');
        if (stored) {
          const customProducts = JSON.parse(stored).filter((p: Product) => p.id !== id);
          safeSetLocalStorage('blazebro_custom_products', JSON.stringify(customProducts));
        }
      } catch {
        // Ignore cleanup failure
      }

      try {
        const storedGeneral = safeGetLocalStorage('blazebro_products_cache');
        if (storedGeneral) {
          const general = JSON.parse(storedGeneral).filter((p: Product) => p.id !== id);
          safeSetLocalStorage('blazebro_products_cache', JSON.stringify(general));
        }
      } catch {
        // Ignore cleanup failure
      }

      const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
      if (res.ok) {
        showNotice('success', 'Product removed.');
        fetchProducts();
      } else {
        showNotice('error', 'Could not delete product.');
      }
    } catch {
      showNotice('error', 'Network error while deleting product.');
    }
  };

  const updateSettings = async (newSettings: Partial<SystemSettings>) => {
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSettings),
      });
      if (res.ok) {
        const data = await res.json();
        setSettings(data.settings);
        safeSetLocalStorage('blazebro_settings_cache', JSON.stringify(data.settings));
        showNotice('success', 'Store settings updated.');
      } else {
        showNotice('error', 'Failed to save settings.');
      }
    } catch {
      showNotice('error', 'Network error while saving settings.');
    }
  };

  const categories = [
    'ALL',
    'SHOES',
    'SNEAKERS',
    'CORPORATE SHOES',
    'SANDALS',
    'SLIDE',
    'SLIPPERS',
    'CLOTHE',
    'DENIM JEAN',
  ];

  const getRecencyScore = (p: Product) => {
    if (!p.id) return 0;
    const match = p.id.match(/^prod-(\d+)$/);
    if (match) return parseInt(match[1], 10);
    const shortMatch = p.id.match(/^prod-0*(\d+)$/);
    if (shortMatch) return parseInt(shortMatch[1], 10);
    return 0;
  };

  const matchesCategoryHelper = (productCat: string, targetCat: string) => {
    const pCat = (productCat || '').toUpperCase().trim();
    const tCat = targetCat.toUpperCase().trim();
    if (tCat === 'ALL') return true;
    if (tCat === 'SHOES') return pCat === 'SHOES' || pCat === 'FOOTWEAR';
    if (tCat === 'SNEAKERS') return pCat === 'SNEAKERS' || pCat === 'SNEAKER';
    if (tCat === 'CORPORATE SHOES') return pCat === 'CORPORATE SHOES' || pCat === 'CORPORATE';
    if (tCat === 'SANDALS' || tCat === 'SANDAL') return pCat === 'SANDAL' || pCat === 'SANDALS';
    if (tCat === 'SLIDE') return pCat === 'SLIDE' || pCat === 'SLIDES';
    if (tCat === 'SLIPPERS') return pCat === 'SLIPPERS' || pCat === 'SLIPPER';
    if (tCat === 'CLOTHE' || tCat === 'CLOTHES' || tCat === 'T-SHIRT')
      return (
        pCat === 'CLOTHE' ||
        pCat === 'CLOTHES' ||
        pCat === 'T-SHIRT' ||
        pCat === 'TSHIRT' ||
        pCat === 'T-SHIRTS' ||
        pCat === 'TOPS' ||
        pCat === 'SHIRT'
      );
    if (tCat === 'DENIM JEAN')
      return (
        pCat === 'DENIM JEAN' ||
        pCat === 'DENIM' ||
        pCat === 'JEANS' ||
        pCat === 'JEAN' ||
        pCat === 'TROUSERS' ||
        pCat === 'PANTS'
      );
    return pCat === tCat;
  };

  const filteredProducts = products
    .filter((p) => {
      const matchesCategory = matchesCategoryHelper(p.category, selectedCategory);
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.specs && p.specs.some((spec) => spec.toLowerCase().includes(q)));
      return matchesCategory && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'PRICE_ASC') return a.price - b.price;
      if (sortBy === 'PRICE_DESC') return b.price - a.price;
      if (sortBy === 'RECENCY_DESC') return getRecencyScore(b) - getRecencyScore(a);
      return 0;
    });

  const getCategoryCount = (cat: string) => {
    if (cat === 'ALL') return products.length;
    return products.filter((p) => matchesCategoryHelper(p.category, cat)).length;
  };

  const navigateHome = () => {
    setActiveView('home');
    setSelectedProduct(null);
    clearUrlHash();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateCategory = (category: string) => {
    setSelectedCategory(category);
    setSelectedProduct(null);
    setActiveView('shop');
    window.location.hash = 'shop';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchTrigger = () => {
    setSelectedProduct(null);
    setActiveView('shop');
    window.location.hash = 'shop';
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 60);
  };

  const totalBagItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#141413] selection:bg-[#141413] selection:text-[#FAF9F6]">
      <Header
        activeView={activeView}
        selectedCategory={selectedCategory}
        cartCount={totalBagItems}
        onNavigateHome={navigateHome}
        onNavigateCategory={navigateCategory}
        onOpenCart={() => setCartOpen(true)}
        onSearchTrigger={handleSearchTrigger}
      />

      <div className="flex-1">
        {activeView === 'home' && (
          <HomePage
            onNavigateShop={(cat) => navigateCategory(cat || 'ALL')}
            products={products}
            onSelectProduct={(p) => {
              selectProduct(p);
              setActiveView('shop');
            }}
            getProductImage={getProductImage}
            formatNaira={formatNaira}
            storeDiscount={settings.storeDiscount}
            whatsappLink={getWhatsAppLink(settings.whatsappNumber)}
          />
        )}

        <Suspense
          fallback={
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-sm text-[#5E5B55]">
              Loading...
            </div>
          }
        >
          {activeView === 'shop' &&
            (!selectedProduct ? (
              <ShopView
                products={products}
                filteredProducts={filteredProducts}
                categories={categories}
                selectedCategory={selectedCategory}
                setSelectedCategory={setSelectedCategory}
                sortBy={sortBy}
                setSortBy={setSortBy}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                searchInputRef={searchInputRef}
                getCategoryCount={getCategoryCount}
                getProductImage={getProductImage}
                formatNaira={formatNaira}
                storeDiscount={settings.storeDiscount}
                onSelectProduct={selectProduct}
                onQuickAdd={(product) => {
                  const defaultSize =
                    product.sizes && product.sizes.length > 0 ? product.sizes[0] : 'OS';
                  addToCart(product, defaultSize);
                }}
                systemStatus={systemStatus}
              />
            ) : (
              <ProductDetailView
                product={selectedProduct}
                mediaList={getProductMediaList(selectedProduct)}
                activeMediaIndex={activeMediaIndex}
                setActiveMediaIndex={setActiveMediaIndex}
                selectedSize={selectedSize}
                setSelectedSize={setSelectedSize}
                getProductImage={getProductImage}
                formatNaira={formatNaira}
                storeDiscount={settings.storeDiscount}
                onBack={goBackToCatalog}
                onSelectCategory={setSelectedCategory}
                onAddToCart={addToCart}
              />
            ))}

          {activeView === 'admin' && isAdminUnlocked && (
            <AdminView
              products={products}
              settings={settings}
              cachedBackupCount={cachedBackupCount}
              editingProduct={editingProduct}
              setEditingProduct={setEditingProduct}
              newSpecInput={newSpecInput}
              setNewSpecInput={setNewSpecInput}
              mediaUrlInput={mediaUrlInput}
              setMediaUrlInput={setMediaUrlInput}
              isDragging={isDragging}
              setIsDragging={setIsDragging}
              adminNotice={adminNotice}
              cloudinaryVault={cloudinaryVault}
              loadingVault={loadingVault}
              vaultOpen={vaultOpen}
              setVaultOpen={setVaultOpen}
              formatNaira={formatNaira}
              formatPhoneNumber={formatPhoneNumber}
              getProductImage={getProductImage}
              onLogout={() => {
                setIsAdminUnlocked(false);
                setActiveView('home');
                clearUrlHash();
              }}
              onUpdateSettings={updateSettings}
              onStartNewProduct={startNewProduct}
              onStartEditProduct={startEditProduct}
              onSaveProduct={saveProduct}
              onDeleteProduct={deleteProduct}
              onMediaFiles={handleMediaFiles}
              onLoadCloudinaryVault={loadCloudinaryVault}
              onRestoreBackupProducts={restoreBackupProducts}
            />
          )}
        </Suspense>
      </div>

      <Footer
        whatsappDisplay={formatPhoneNumber(settings.whatsappNumber)}
        whatsappLink={getWhatsAppLink(settings.whatsappNumber)}
        onNavigateCategory={navigateCategory}
        onNavigateHome={navigateHome}
      />

      {cartOpen && (
        <Suspense fallback={null}>
          <CartDrawer
            open={cartOpen}
            onClose={() => setCartOpen(false)}
            cart={cart}
            storeDiscount={settings.storeDiscount}
            getProductImage={getProductImage}
            formatNaira={formatNaira}
            onUpdateQty={updateCartQty}
            onRemoveItem={removeFromCart}
            onCheckout={handleCheckout}
          />
        </Suspense>
      )}

      {/* Admin Passcode Modal */}
      {showPasscodeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/55 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm bg-white border border-[#E5E1D8] rounded-sm p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between border-b border-[#E5E1D8] pb-3">
              <h2 className="font-display text-2xl font-semibold text-[#141413]">
                Store Admin
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => {
                  setShowPasscodeModal(false);
                  setActiveView('home');
                  clearUrlHash();
                }}
                className="p-1.5 text-[#5E5B55] hover:text-[#141413] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-sm text-[#5E5B55]">
              Enter the store passcode to manage inventory and settings.
            </p>

            <form onSubmit={handleAdminUnlock} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#5E5B55] block">Passcode</label>
                <input
                  required
                  type="password"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Enter passcode"
                  className="w-full h-11 bg-[#FAF9F6] border border-[#E5E1D8] focus:border-[#141413] rounded-sm px-4 text-sm outline-none"
                />
              </div>

              {adminError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-sm px-3 py-2">
                  {adminError}
                </p>
              )}

              <button
                type="submit"
                className="w-full h-11 bg-[#141413] text-[#FAF9F6] hover:bg-[#C2410C] text-sm font-medium rounded-sm transition-colors cursor-pointer"
              >
                Sign In
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
