import { FormEvent, useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { CategoryItem, Product } from '../../data/catalog';
import { useStore } from '../../lib/storeContext';
import { validateProductImages } from '../../lib/imageRegistry';
import { ImageManagerField } from './ImageManagerField';

interface ProductFormProps {
  open: boolean;
  initialProduct: Product | null;
  categories: CategoryItem[];
  shawlMode?: boolean;
  onClose: () => void;
  onSave: (
    payload: Omit<Product, 'id' | 'rating' | 'reviews' | 'createdAt'>,
    existingId?: string,
  ) => void;
}

const SHAWL_TYPES_LIST = [
  'Pashmina Shawls',
  'Kashmiri Shawls',
  'Embroidered Shawls',
  'Printed Shawls',
  'Pure Wool Shawls',
  'Luxury Winter Shawls',
];

export function ProductForm({
  open,
  initialProduct,
  categories,
  shawlMode = false,
  onClose,
  onSave,
}: ProductFormProps) {
  const { rawProducts } = useStore();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [craftNote, setCraftNote] = useState('');
  const [origin, setOrigin] = useState('');
  const [category, setCategory] = useState('Pashmina Shawls');
  const [wardrobeGroup, setWardrobeGroup] = useState('shawls');
  const [originalPrice, setOriginalPrice] = useState<string>('');
  const [price, setPrice] = useState<string>('12000');
  const [discountPercent, setDiscountPercent] = useState<string>('0');
  const [color, setColor] = useState('');
  const [sizesText, setSizesText] = useState('Standard (2.5m × 1.1m)');
  const [material, setMaterial] = useState('');
  const [stock, setStock] = useState<string>('15');
  const [status, setStatus] = useState<Product['status']>('active');
  const [featured, setFeatured] = useState(false);
  const [tag, setTag] = useState<'bestseller' | 'new'>('new');
  const [images, setImages] = useState<string[]>([]);
  const [mainImage, setMainImage] = useState('');
  const [embroideryType, setEmbroideryType] = useState('');
  const [borderDesign, setBorderDesign] = useState('');
  const [stylingImage, setStylingImage] = useState('');
  const [error, setError] = useState<string | null>(null);

  const usedImagesByOthers = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of rawProducts) {
      if (initialProduct && p.id === initialProduct.id) continue;
      if (p.image) map.set(p.image.trim(), p.name);
    }
    return map;
  }, [rawProducts, initialProduct]);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialProduct) {
      setName(initialProduct.name);
      setDescription(initialProduct.description);
      setCraftNote(initialProduct.craftNote);
      setOrigin(initialProduct.origin);
      setCategory(initialProduct.category);
      setWardrobeGroup(initialProduct.wardrobeGroup);
      setOriginalPrice(initialProduct.originalPrice ? String(initialProduct.originalPrice) : '');
      setPrice(String(initialProduct.price));
      const pct =
        initialProduct.originalPrice && initialProduct.originalPrice > initialProduct.price
          ? Math.round(
              ((initialProduct.originalPrice - initialProduct.price) /
                initialProduct.originalPrice) *
                100,
            )
          : initialProduct.discountPercent ?? 0;
      setDiscountPercent(String(pct));
      setColor(initialProduct.color);
      setSizesText(initialProduct.sizes.join(', '));
      setMaterial(initialProduct.material);
      setStock(String(initialProduct.stock ?? 10));
      setStatus(initialProduct.status ?? 'active');
      setFeatured(Boolean(initialProduct.featured));
      setTag(initialProduct.tag);
      const imgs =
        initialProduct.images && initialProduct.images.length > 0
          ? initialProduct.images
          : initialProduct.image
            ? [initialProduct.image]
            : [];
      setImages(imgs);
      setMainImage(initialProduct.image || imgs[0] || '');
      setEmbroideryType(initialProduct.embroideryType || '');
      setBorderDesign(initialProduct.borderDesign || '');
      setStylingImage(initialProduct.stylingImage || '');
    } else {
      setName('');
      setDescription('');
      setCraftNote('Hand-finished winter piece crafted in small seasonal batches.');
      setOrigin(shawlMode ? 'Kashmir Valley Atelier' : 'Lahore Atelier');
      setCategory(shawlMode ? 'Embroidered Shawls' : categories[0]?.name || 'Winter Shawls');
      setWardrobeGroup(shawlMode ? 'shawls' : categories[0]?.wardrobeGroup || 'shawls');
      setOriginalPrice('');
      setPrice('14500');
      setDiscountPercent('0');
      setColor('chocolate brown');
      setSizesText(shawlMode ? 'Standard (2.5m × 1.1m), Heirloom Full Drape (2.8m × 1.25m)' : 'S, M, L, XL');
      setMaterial(shawlMode ? 'pashmina wool embroidered' : 'merino wool');
      setStock('12');
      setStatus('active');
      setFeatured(shawlMode);
      setTag('new');
      setImages([]);
      setMainImage('');
      setEmbroideryType(shawlMode ? 'Sozni Hand Needlecraft' : '');
      setBorderDesign(shawlMode ? 'Four-Sided Unbroken Border' : '');
      setStylingImage('');
    }
  }, [open, initialProduct, categories, shawlMode]);

  if (!open) return null;

  const isShawlProduct = shawlMode || wardrobeGroup === 'shawls' || category.toLowerCase().includes('shawl');

  const handlePriceOrDiscountChange = (nextOrigStr: string, nextPctStr: string) => {
    setOriginalPrice(nextOrigStr);
    setDiscountPercent(nextPctStr);
    const orig = Number(nextOrigStr);
    const pct = Number(nextPctStr);
    if (Number.isFinite(orig) && orig > 0 && Number.isFinite(pct) && pct > 0 && pct < 100) {
      setPrice(String(Math.round((orig * (100 - pct)) / 100)));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(price);
    const numericOrig = originalPrice.trim() ? Number(originalPrice) : null;
    const numericStock = Math.max(0, Math.floor(Number(stock) || 0));

    if (!name.trim()) {
      setError('Product title is required.');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setError('Enter a valid selling price in PKR.');
      return;
    }

    const imageCheck = validateProductImages({
      mainImage,
      images,
      products: rawProducts,
      excludeProductId: initialProduct?.id,
    });
    if (!imageCheck.valid) {
      setError(imageCheck.error || 'Please provide a unique product image.');
      return;
    }

    let computedPct = Number(discountPercent) || 0;
    if (numericOrig && numericOrig > numericPrice) {
      computedPct = Math.round(((numericOrig - numericPrice) / numericOrig) * 100);
    }

    const discountBadge =
      computedPct > 0
        ? `${computedPct}% OFF`
        : tag === 'new'
          ? 'New Arrival'
          : 'Atelier Pick';

    const parsedSizes = sizesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      onSave(
        {
          name: name.trim(),
          description: description.trim() || `${name.trim()} crafted for winter warmth.`,
          craftNote: craftNote.trim(),
          origin: origin.trim() || 'Zari & Pashm Atelier',
          category: category.trim(),
          wardrobeGroup: shawlMode ? 'shawls' : wardrobeGroup,
          price: numericPrice,
          originalPrice: numericOrig && numericOrig > numericPrice ? numericOrig : null,
          discount: discountBadge,
          discountPercent: computedPct,
          color: color.trim() || 'neutral',
          sizes: parsedSizes.length > 0 ? parsedSizes : ['Standard'],
          material: material.trim() || 'pure wool',
          stock: numericStock,
          status: numericStock === 0 && status === 'active' ? 'out_of_stock' : status,
          featured,
          tag,
          image: imageCheck.cleanedMainImage,
          images: imageCheck.cleanedImages,
          ...(isShawlProduct
            ? {
                embroideryType: embroideryType.trim() || undefined,
                borderDesign: borderDesign.trim() || undefined,
                stylingImage: stylingImage.trim() || undefined,
              }
            : {}),
        },
        initialProduct?.id,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save product.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-form-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-surface-container-lowest border border-outline-variant rounded-lg shadow-2xl p-6 flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-outline-variant pb-4">
          <div>
            <span className="font-label text-[11px] font-bold uppercase tracking-widest text-secondary">
              {shawlMode ? 'Special Shawl Atelier' : 'Catalog Management'}
            </span>
            <h2
              id="product-form-title"
              className="font-headline text-2xl font-semibold text-on-surface"
            >
              {initialProduct ? `Edit ${initialProduct.name}` : shawlMode ? 'Add New Shawl' : 'Add New Product'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form"
            className="w-9 h-9 rounded-full border border-outline-variant inline-flex items-center justify-center text-on-surface hover:border-primary cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {error && (
          <div className="rounded bg-error-container text-on-error-container px-4 py-2.5 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Product Title *
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Black Embroidered Kani Shawl"
                className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Category *
              </span>
              {shawlMode ? (
                <select
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    setWardrobeGroup('shawls');
                  }}
                  className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
                >
                  {SHAWL_TYPES_LIST.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  value={wardrobeGroup}
                  onChange={(e) => {
                    const grp = e.target.value;
                    setWardrobeGroup(grp);
                    const found = categories.find((c) => c.wardrobeGroup === grp);
                    if (found) setCategory(found.name);
                  }}
                  className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.wardrobeGroup}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Display Sub-Category Label
              </span>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Pashmina Shawls"
                className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
              Description *
            </span>
            <textarea
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the weave, silhouette, and winter craftsmanship..."
              className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
            />
          </label>

          {/* Pricing & Stock */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Original Price (PKR)
              </span>
              <input
                type="number"
                min={0}
                value={originalPrice}
                onChange={(e) => handlePriceOrDiscountChange(e.target.value, discountPercent)}
                placeholder="Optional"
                className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 font-body text-sm text-on-surface tabular-nums focus:outline-none focus:border-primary"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Discount (%)
              </span>
              <input
                type="number"
                min={0}
                max={95}
                value={discountPercent}
                onChange={(e) => handlePriceOrDiscountChange(originalPrice, e.target.value)}
                className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 font-body text-sm text-on-surface tabular-nums focus:outline-none focus:border-primary"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Selling Price (PKR) *
              </span>
              <input
                type="number"
                min={1}
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 font-body text-sm text-on-surface tabular-nums focus:outline-none focus:border-primary"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Stock Qty *
              </span>
              <input
                type="number"
                min={0}
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 font-body text-sm text-on-surface tabular-nums focus:outline-none focus:border-primary"
              />
            </label>
          </div>

          {/* Color, Sizes, Material, Origin */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Color(s)
              </span>
              <input
                type="text"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="e.g. black, antique ivory"
                className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Fabric / Material
              </span>
              <input
                type="text"
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                placeholder="e.g. pure pashmina, merino wool"
                className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Sizes (comma-separated)
              </span>
              <input
                type="text"
                value={sizesText}
                onChange={(e) => setSizesText(e.target.value)}
                placeholder="S, M, L, XL"
                className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Atelier Origin
              </span>
              <input
                type="text"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder="e.g. Kashmir Valley Atelier"
                className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
              />
            </label>
          </div>

          {/* Shawl-Specific Craft Details */}
          {isShawlProduct && (
            <div className="rounded border border-outline-variant bg-surface-container-low p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-[11px] font-bold uppercase tracking-wider text-secondary">
                  Embroidery Details
                </span>
                <input
                  type="text"
                  value={embroideryType}
                  onChange={(e) => setEmbroideryType(e.target.value)}
                  placeholder="e.g. Sozni Floral Needlework"
                  className="rounded bg-surface-container-lowest border border-outline-variant px-3 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-[11px] font-bold uppercase tracking-wider text-secondary">
                  Border &amp; Design
                </span>
                <input
                  type="text"
                  value={borderDesign}
                  onChange={(e) => setBorderDesign(e.target.value)}
                  placeholder="e.g. Antique Gold Pallu"
                  className="rounded bg-surface-container-lowest border border-outline-variant px-3 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-[11px] font-bold uppercase tracking-wider text-secondary">
                  Styling Look Image URL
                </span>
                <input
                  type="url"
                  value={stylingImage}
                  onChange={(e) => setStylingImage(e.target.value)}
                  placeholder="https://..."
                  className="rounded bg-surface-container-lowest border border-outline-variant px-3 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
                />
              </label>
            </div>
          )}

          {/* Status & Merchandising Flags */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center bg-surface-container-low border border-outline-variant rounded p-4">
            <label className="flex flex-col gap-1">
              <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                Product Status
              </span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as Product['status'])}
                className="rounded bg-surface-container-lowest border border-outline-variant px-3 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
              >
                <option value="active">Active (Visible on Storefront)</option>
                <option value="out_of_stock">Out of Stock</option>
                <option value="draft">Draft (Hidden from Storefront)</option>
              </select>
            </label>

            <div className="flex flex-wrap items-center gap-4 pt-2 sm:pt-4">
              <label className="inline-flex items-center gap-2 text-sm text-on-surface cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="accent-primary"
                />
                <span>Featured</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-on-surface cursor-pointer">
                <input
                  type="radio"
                  name="merchTag"
                  checked={tag === 'bestseller'}
                  onChange={() => setTag('bestseller')}
                  className="accent-primary"
                />
                <span>Best Seller</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-on-surface cursor-pointer">
                <input
                  type="radio"
                  name="merchTag"
                  checked={tag === 'new'}
                  onChange={() => setTag('new')}
                  className="accent-primary"
                />
                <span>New Arrival</span>
              </label>
            </div>
          </div>

          <ImageManagerField
            images={images}
            mainImage={mainImage}
            usedImagesByOthers={usedImagesByOthers}
            onChange={(nextImgs, nextMain) => {
              setImages(nextImgs);
              setMainImage(nextMain);
            }}
          />

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded border border-outline-variant font-label text-xs font-bold uppercase tracking-wider text-on-surface hover:bg-surface-container cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded bg-primary text-on-primary font-label text-xs font-bold uppercase tracking-wider hover:bg-primary-container transition-colors cursor-pointer"
            >
              {initialProduct ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
