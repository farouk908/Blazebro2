import { FormEvent, useState } from 'react';
import { Cloud, LogOut, Plus, RefreshCw, Sliders, Upload, X } from 'lucide-react';
import { Product, SystemSettings } from '../types';
import { formatCategoryLabel } from './ShopView';

interface AdminViewProps {
  products: Product[];
  settings: SystemSettings;
  cachedBackupCount: number;
  editingProduct: Partial<Product> | null;
  setEditingProduct: (product: Partial<Product> | null) => void;
  newSpecInput: string;
  setNewSpecInput: (val: string) => void;
  mediaUrlInput: string;
  setMediaUrlInput: (val: string) => void;
  isDragging: boolean;
  setIsDragging: (dragging: boolean) => void;
  adminNotice: { type: 'success' | 'error'; text: string } | null;
  cloudinaryVault: { public_id: string; url: string; created_at: string }[];
  loadingVault: boolean;
  vaultOpen: boolean;
  setVaultOpen: (open: boolean) => void;
  formatNaira: (value: number) => string;
  formatPhoneNumber: (num: string) => string;
  getProductImage: (imageKey: string) => string;
  onLogout: () => void;
  onUpdateSettings: (newSettings: Partial<SystemSettings>) => Promise<void>;
  onStartNewProduct: () => void;
  onStartEditProduct: (product: Product) => void;
  onSaveProduct: (e: FormEvent) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  onMediaFiles: (files: FileList) => Promise<void>;
  onLoadCloudinaryVault: () => Promise<void>;
  onRestoreBackupProducts: () => Promise<void>;
}

const SIZE_OPTIONS = [
  'S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'XXXXL', 'OS',
  '38', '39', '40', '41', '42', '43', '44', '45', '46', '47',
];

export default function AdminView({
  products,
  settings,
  cachedBackupCount,
  editingProduct,
  setEditingProduct,
  newSpecInput,
  setNewSpecInput,
  mediaUrlInput,
  setMediaUrlInput,
  isDragging,
  setIsDragging,
  adminNotice,
  cloudinaryVault,
  loadingVault,
  vaultOpen,
  setVaultOpen,
  formatNaira,
  formatPhoneNumber,
  getProductImage,
  onLogout,
  onUpdateSettings,
  onStartNewProduct,
  onStartEditProduct,
  onSaveProduct,
  onDeleteProduct,
  onMediaFiles,
  onLoadCloudinaryVault,
  onRestoreBackupProducts,
}: AdminViewProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const addMediaUrl = () => {
    if (!editingProduct || !mediaUrlInput.trim()) return;
    const url = mediaUrlInput.trim();
    const isVideo =
      Boolean(url.toLowerCase().match(/\.(mp4|webm|ogg|mov)/)) ||
      url.includes('youtube') ||
      url.includes('vimeo') ||
      url.includes('drive.google');

    if (isVideo) {
      const currentVideos = editingProduct.videos || [];
      setEditingProduct({ ...editingProduct, videos: [...currentVideos, url] });
    } else {
      const currentImages =
        editingProduct.images || (editingProduct.image ? [editingProduct.image] : []);
      const newImages = [...currentImages, url];
      const cover = editingProduct.image || url;
      setEditingProduct({ ...editingProduct, image: cover, images: newImages });
    }
    setMediaUrlInput('');
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E5E1D8]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5E5B55]">
            Management
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141413] mt-1">
            Store Admin
          </h1>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-[#E5E1D8] hover:border-[#141413] text-sm font-medium text-[#141413] rounded-sm transition-colors cursor-pointer self-start sm:self-auto"
        >
          <LogOut size={15} />
          <span>Sign Out</span>
        </button>
      </div>

      {adminNotice && (
        <div
          className={`px-4 py-3 rounded-sm border text-sm font-medium flex items-center justify-between ${
            adminNotice.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <span>{adminNotice.text}</span>
        </div>
      )}

      {/* Overview Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5E1D8] rounded-sm p-4 space-y-1">
          <span className="text-xs text-[#5E5B55]">Live Products</span>
          <div className="text-2xl font-semibold text-[#141413] tabular-nums">
            {products.length}
          </div>
        </div>
        <div className="bg-white border border-[#E5E1D8] rounded-sm p-4 space-y-1">
          <span className="text-xs text-[#5E5B55]">Store Discount</span>
          <div className="text-2xl font-semibold text-[#C2410C] tabular-nums">
            {settings.storeDiscount}%
          </div>
        </div>
        <div className="bg-white border border-[#E5E1D8] rounded-sm p-4 space-y-1">
          <span className="text-xs text-[#5E5B55]">WhatsApp Number</span>
          <div className="text-base font-semibold text-[#141413] truncate tabular-nums">
            {formatPhoneNumber(settings.whatsappNumber)}
          </div>
        </div>
        <div className="bg-white border border-[#E5E1D8] rounded-sm p-4 space-y-1">
          <span className="text-xs text-[#5E5B55]">Store Coordinates</span>
          <div className="text-sm font-medium text-[#141413] truncate tabular-nums">
            {settings.latitude}° N, {settings.longitude}° E
          </div>
        </div>
      </div>

      {/* Store Settings */}
      <section className="bg-white border border-[#E5E1D8] rounded-sm p-6 space-y-5">
        <div className="flex items-center gap-2 border-b border-[#E5E1D8] pb-3">
          <Sliders size={16} className="text-[#5E5B55]" />
          <h2 className="text-base font-semibold text-[#141413]">Store Settings</h2>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const formData = new FormData(e.currentTarget);
            onUpdateSettings({
              whatsappNumber: String(formData.get('whatsappNumber') || ''),
              storeDiscount: Number(formData.get('storeDiscount') || 0),
              latitude: String(formData.get('latitude') || ''),
              longitude: String(formData.get('longitude') || ''),
            });
          }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#5E5B55] block">WhatsApp Number</label>
            <input
              required
              name="whatsappNumber"
              type="text"
              defaultValue={settings.whatsappNumber}
              className="w-full h-10 bg-[#FAF9F6] border border-[#E5E1D8] focus:border-[#141413] rounded-sm px-3 text-sm outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#5E5B55] block">Store Discount (%)</label>
            <input
              required
              name="storeDiscount"
              type="number"
              min="0"
              max="100"
              defaultValue={settings.storeDiscount}
              className="w-full h-10 bg-[#FAF9F6] border border-[#E5E1D8] focus:border-[#141413] rounded-sm px-3 text-sm outline-none tabular-nums"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#5E5B55] block">Latitude</label>
            <input
              required
              name="latitude"
              type="text"
              defaultValue={settings.latitude}
              className="w-full h-10 bg-[#FAF9F6] border border-[#E5E1D8] focus:border-[#141413] rounded-sm px-3 text-sm outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#5E5B55] block">Longitude</label>
            <input
              required
              name="longitude"
              type="text"
              defaultValue={settings.longitude}
              className="w-full h-10 bg-[#FAF9F6] border border-[#E5E1D8] focus:border-[#141413] rounded-sm px-3 text-sm outline-none"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-4 pt-1">
            <button
              type="submit"
              className="px-6 py-2.5 bg-[#141413] text-[#FAF9F6] hover:bg-[#C2410C] text-sm font-medium rounded-sm transition-colors cursor-pointer"
            >
              Save Settings
            </button>
          </div>
        </form>
      </section>

      {/* Product Editor / Creator */}
      <section className="bg-white border border-[#E5E1D8] rounded-sm p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[#E5E1D8] pb-3">
          <h2 className="text-base font-semibold text-[#141413]">
            {editingProduct ? (editingProduct.id ? 'Edit Product' : 'New Product') : 'Add Products'}
          </h2>
          {editingProduct && (
            <button
              type="button"
              onClick={() => {
                setEditingProduct(null);
                setNewSpecInput('');
              }}
              className="text-sm text-[#5E5B55] hover:text-[#141413] cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>

        {!editingProduct ? (
          <div className="py-4 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onStartNewProduct}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#141413] text-[#FAF9F6] hover:bg-[#C2410C] text-sm font-medium rounded-sm transition-colors cursor-pointer"
            >
              <Plus size={16} />
              <span>Add New Product</span>
            </button>
            {products.length === 0 && cachedBackupCount > 0 && (
              <button
                type="button"
                onClick={onRestoreBackupProducts}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#C2410C] text-white hover:bg-[#9A3412] text-sm font-medium rounded-sm transition-colors cursor-pointer"
              >
                <RefreshCw size={15} />
                <span>Restore {cachedBackupCount} Cached Products</span>
              </button>
            )}
          </div>
        ) : (
          <form onSubmit={onSaveProduct} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#5E5B55] block">Product Name</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Classic Leather Loafer"
                  value={editingProduct.name || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  className="w-full h-10 bg-[#FAF9F6] border border-[#E5E1D8] focus:border-[#141413] rounded-sm px-3 text-sm outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#5E5B55] block">SKU / Code (Optional)</label>
                <input
                  type="text"
                  placeholder="Auto-generated"
                  value={editingProduct.code || ''}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      code: e.target.value.toUpperCase().replace(/\s/g, '-'),
                    })
                  }
                  className="w-full h-10 bg-[#FAF9F6] border border-[#E5E1D8] focus:border-[#141413] rounded-sm px-3 text-sm outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#5E5B55] block">Category</label>
                <select
                  value={editingProduct.category || 'CLOTHE'}
                  onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value })}
                  className="w-full h-10 bg-[#FAF9F6] border border-[#E5E1D8] focus:border-[#141413] rounded-sm px-3 text-sm outline-none"
                >
                  <option value="SHOES">Shoes</option>
                  <option value="SNEAKERS">Sneakers</option>
                  <option value="CORPORATE SHOES">Corporate Shoes</option>
                  <option value="SANDALS">Sandals</option>
                  <option value="SLIDE">Slides</option>
                  <option value="SLIPPERS">Slippers</option>
                  <option value="CLOTHE">Clothes</option>
                  <option value="DENIM JEAN">Denim Jeans</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#5E5B55] block">Price (₦)</label>
                <input
                  required
                  type="number"
                  min="0"
                  placeholder="45000"
                  value={editingProduct.price !== undefined ? editingProduct.price : ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })}
                  className="w-full h-10 bg-[#FAF9F6] border border-[#E5E1D8] focus:border-[#141413] rounded-sm px-3 text-sm outline-none tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#5E5B55] block">Stock</label>
                <input
                  required
                  type="number"
                  min="0"
                  placeholder="10"
                  value={editingProduct.stock !== undefined ? editingProduct.stock : ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })}
                  className="w-full h-10 bg-[#FAF9F6] border border-[#E5E1D8] focus:border-[#141413] rounded-sm px-3 text-sm outline-none tabular-nums"
                />
              </div>
            </div>

            {/* Media Upload & Cloudinary Picker */}
            <div className="space-y-3">
              <label className="text-xs font-medium text-[#5E5B55] block">
                Photos & Videos
              </label>

              {((editingProduct.images && editingProduct.images.length > 0) ||
                (editingProduct.videos && editingProduct.videos.length > 0)) && (
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3 p-3 bg-[#FAF9F6] border border-[#E5E1D8] rounded-sm">
                  {editingProduct.images?.map((img, idx) => {
                    const isCover = editingProduct.image === img;
                    return (
                      <div
                        key={`img-${idx}`}
                        className="relative aspect-square bg-[#F3F1EC] border border-[#E5E1D8] rounded-sm overflow-hidden"
                      >
                        <img
                          src={getProductImage(img)}
                          alt={`Preview ${idx + 1}`}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-[#141413]/85 p-1.5 flex items-center justify-between gap-1">
                          {isCover ? (
                            <span className="text-[11px] font-medium text-amber-300 px-1">Cover</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setEditingProduct({ ...editingProduct, image: img })}
                              className="text-[11px] font-medium text-white hover:underline px-1 cursor-pointer"
                            >
                              Set Cover
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              const nextImages =
                                editingProduct.images?.filter((_, i) => i !== idx) || [];
                              const cover = isCover ? nextImages[0] || '' : editingProduct.image;
                              setEditingProduct({
                                ...editingProduct,
                                image: cover,
                                images: nextImages,
                              });
                            }}
                            className="text-[11px] font-medium text-red-300 hover:text-red-200 px-1 cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {editingProduct.videos?.map((vid, idx) => (
                    <div
                      key={`vid-${idx}`}
                      className="relative aspect-square bg-[#141413] border border-[#E5E1D8] rounded-sm overflow-hidden"
                    >
                      <video src={vid} className="w-full h-full object-cover" muted playsInline />
                      <div className="absolute inset-x-0 bottom-0 bg-[#141413]/85 p-1.5 flex items-center justify-between">
                        <span className="text-[11px] text-white px-1">Video #{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const nextVideos =
                              editingProduct.videos?.filter((_, i) => i !== idx) || [];
                            setEditingProduct({ ...editingProduct, videos: nextVideos });
                          }}
                          className="text-[11px] font-medium text-red-300 hover:text-red-200 px-1 cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                    onMediaFiles(e.dataTransfer.files);
                  }
                }}
                onClick={() => document.getElementById('product-media-upload')?.click()}
                className={`border-2 border-dashed rounded-sm p-6 text-center cursor-pointer transition-colors ${
                  isDragging
                    ? 'border-[#141413] bg-[#F3F1EC]'
                    : 'border-[#E5E1D8] hover:border-[#141413]/50 bg-[#FAF9F6]'
                }`}
              >
                <input
                  id="product-media-upload"
                  type="file"
                  accept="image/*,video/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      onMediaFiles(e.target.files);
                    }
                    e.target.value = '';
                  }}
                />
                <div className="space-y-1.5">
                  <Upload size={22} className="mx-auto text-[#5E5B55]" />
                  <p className="text-sm font-medium text-[#141413]">
                    {isDragging ? 'Drop files to upload' : 'Drag and drop photos or videos, or click to browse'}
                  </p>
                  <p className="text-xs text-[#5E5B55]">Supports JPG, PNG, WebP, MP4, and WebM</p>
                </div>
              </div>

              <div className="p-4 bg-[#FAF9F6] border border-[#E5E1D8] rounded-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#5E5B55]">
                    Add by link or pick from Cloudinary uploads
                  </span>
                  <button
                    type="button"
                    onClick={onLoadCloudinaryVault}
                    disabled={loadingVault}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#141413] text-[#FAF9F6] hover:bg-[#C2410C] text-xs font-medium rounded-sm transition-colors cursor-pointer"
                  >
                    <Cloud size={13} />
                    <span>{loadingVault ? 'Loading...' : 'Browse Cloudinary Uploads'}</span>
                  </button>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Paste image or video URL (https://...)"
                    value={mediaUrlInput}
                    onChange={(e) => setMediaUrlInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addMediaUrl();
                      }
                    }}
                    className="flex-1 h-10 bg-white border border-[#E5E1D8] focus:border-[#141413] rounded-sm px-3 text-sm outline-none"
                  />
                  <button
                    type="button"
                    onClick={addMediaUrl}
                    className="px-4 h-10 bg-white border border-[#E5E1D8] hover:border-[#141413] text-sm font-medium text-[#141413] rounded-sm cursor-pointer"
                  >
                    Add
                  </button>
                </div>

                {vaultOpen && (
                  <div className="pt-3 border-t border-[#E5E1D8] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#5E5B55]">
                        Cloudinary Library ({cloudinaryVault.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setVaultOpen(false)}
                        className="text-xs text-[#5E5B55] hover:text-[#141413] cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                    {cloudinaryVault.length === 0 ? (
                      <p className="text-xs text-[#5E5B55] py-2">No uploaded images found in Cloudinary.</p>
                    ) : (
                      <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2 max-h-48 overflow-y-auto p-1 bg-white border border-[#E5E1D8] rounded-sm">
                        {cloudinaryVault.map((item) => (
                          <button
                            key={item.public_id}
                            type="button"
                            onClick={() => {
                              const currentImages =
                                editingProduct.images ||
                                (editingProduct.image ? [editingProduct.image] : []);
                              if (!currentImages.includes(item.url)) {
                                const newImages = [...currentImages, item.url];
                                const cover = editingProduct.image || item.url;
                                setEditingProduct({
                                  ...editingProduct,
                                  image: cover,
                                  images: newImages,
                                });
                              }
                            }}
                            className="aspect-square border border-[#E5E1D8] hover:border-[#C2410C] overflow-hidden cursor-pointer bg-[#F3F1EC] rounded-sm"
                          >
                            <img
                              src={item.url}
                              alt={item.public_id}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Sizes */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-[#5E5B55] block">Available Sizes</label>
              <div className="flex flex-wrap gap-2">
                {SIZE_OPTIONS.map((size) => {
                  const selectedSizes = editingProduct.sizes || [];
                  const isChecked = selectedSizes.includes(size);
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => {
                        const newSizes = isChecked
                          ? selectedSizes.filter((s) => s !== size)
                          : [...selectedSizes, size];
                        setEditingProduct({ ...editingProduct, sizes: newSizes });
                      }}
                      className={`min-w-[44px] h-9 px-3 text-xs font-medium rounded-sm border transition-colors cursor-pointer ${
                        isChecked
                          ? 'bg-[#141413] text-[#FAF9F6] border-[#141413]'
                          : 'bg-[#FAF9F6] text-[#5E5B55] border-[#E5E1D8] hover:border-[#141413]'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#5E5B55] block">Description</label>
              <textarea
                required
                rows={3}
                placeholder="Describe material, fit, and construction..."
                value={editingProduct.description || ''}
                onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                className="w-full bg-[#FAF9F6] border border-[#E5E1D8] focus:border-[#141413] rounded-sm p-3 text-sm outline-none resize-none"
              />
            </div>

            {/* Details */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-[#5E5B55] block">Product Details</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. 100% heavyweight cotton, rubber sole"
                  value={newSpecInput}
                  onChange={(e) => setNewSpecInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (newSpecInput.trim()) {
                        const specs = editingProduct.specs || [];
                        setEditingProduct({
                          ...editingProduct,
                          specs: [...specs, newSpecInput.trim()],
                        });
                        setNewSpecInput('');
                      }
                    }
                  }}
                  className="flex-1 h-10 bg-[#FAF9F6] border border-[#E5E1D8] focus:border-[#141413] rounded-sm px-3 text-sm outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newSpecInput.trim()) {
                      const specs = editingProduct.specs || [];
                      setEditingProduct({
                        ...editingProduct,
                        specs: [...specs, newSpecInput.trim()],
                      });
                      setNewSpecInput('');
                    }
                  }}
                  className="px-4 h-10 bg-white border border-[#E5E1D8] hover:border-[#141413] text-sm font-medium rounded-sm cursor-pointer"
                >
                  Add Detail
                </button>
              </div>
              {editingProduct.specs && editingProduct.specs.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {editingProduct.specs.map((spec, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 bg-[#FAF9F6] border border-[#E5E1D8] rounded-sm px-2.5 py-1 text-xs text-[#141413]"
                    >
                      <span>{spec}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const filtered = editingProduct.specs?.filter((_, i) => i !== idx);
                          setEditingProduct({ ...editingProduct, specs: filtered });
                        }}
                        className="text-[#5E5B55] hover:text-red-700 cursor-pointer"
                      >
                        <X size={13} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <button
                type="submit"
                className="px-7 py-3 bg-[#141413] text-[#FAF9F6] hover:bg-[#C2410C] text-sm font-medium rounded-sm transition-colors cursor-pointer"
              >
                {editingProduct.id ? 'Save Changes' : 'Save Product'}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Product Directory Table */}
      <section className="bg-white border border-[#E5E1D8] rounded-sm p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#141413] border-b border-[#E5E1D8] pb-3">
          Product Catalog ({products.length})
        </h2>

        {products.length === 0 ? (
          <p className="text-sm text-[#5E5B55] py-4">No products added yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#E5E1D8] text-xs font-medium text-[#5E5B55]">
                  <th className="py-2.5 pr-4">Product</th>
                  <th className="py-2.5 pr-4">Category</th>
                  <th className="py-2.5 pr-4">Price</th>
                  <th className="py-2.5 pr-4">Stock</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} className="border-b border-[#F3F1EC] hover:bg-[#FAF9F6]">
                    <td className="py-3 pr-4 font-medium text-[#141413]">{p.name}</td>
                    <td className="py-3 pr-4 text-[#5E5B55]">
                      {formatCategoryLabel(p.category)}
                    </td>
                    <td className="py-3 pr-4 font-medium tabular-nums">
                      {formatNaira(p.price)}
                    </td>
                    <td className="py-3 pr-4 tabular-nums">{p.stock}</td>
                    <td className="py-3 text-right whitespace-nowrap space-x-3">
                      <button
                        type="button"
                        onClick={() => onStartEditProduct(p)}
                        className="text-sm font-medium text-[#C2410C] hover:underline cursor-pointer"
                      >
                        Edit
                      </button>

                      {confirmDeleteId === p.id ? (
                        <span className="inline-flex items-center gap-2 ml-2">
                          <button
                            type="button"
                            onClick={async () => {
                              await onDeleteProduct(p.id);
                              setConfirmDeleteId(null);
                            }}
                            className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-xs text-[#5E5B55] hover:text-[#141413] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(p.id)}
                          className="text-sm font-medium text-red-700 hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
