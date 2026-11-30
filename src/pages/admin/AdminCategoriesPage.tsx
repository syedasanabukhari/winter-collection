import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Edit3, Eye, EyeOff, Plus, Trash2, X } from 'lucide-react';
import { CategoryItem } from '../../data/catalog';
import { useStore } from '../../lib/storeContext';
import { findDuplicateCategoryByImage } from '../../lib/imageRegistry';
import { deleteImageFromIdb, isValidImageSource } from '../../lib/imageDb';
import { ResilientImage } from '../../components/ResilientImage';
import { ImageManagerField } from '../../components/admin/ImageManagerField';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';

export function AdminCategoriesPage() {
  const { categories, rawProducts, createCategory, updateCategory, deleteCategory } = useStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryItem | null>(null);
  const [name, setName] = useState('');
  const [wardrobeGroup, setWardrobeGroup] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'active' | 'hidden'>('active');
  const [images, setImages] = useState<string[]>([]);
  const [mainImage, setMainImage] = useState('');
  const [pendingDelete, setPendingDelete] = useState<CategoryItem | null>(null);
  const [toast, setToast] = useState<{ text: string; isError?: boolean } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const sessionUploadedRef = useRef<string[]>([]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const usedCategoryImages = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of categories) {
      if (editing && c.id === editing.id) continue;
      if (c.image) map.set(c.image.trim(), `Category: ${c.name}`);
    }
    return map;
  }, [categories, editing]);

  const showToast = (text: string, isError = false) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ text, isError });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3500);
  };

  const cleanupUnsavedUploads = () => {
    for (const uri of sessionUploadedRef.current) {
      void deleteImageFromIdb(uri);
    }
    sessionUploadedRef.current = [];
  };

  const closeModal = () => {
    cleanupUnsavedUploads();
    setFormError(null);
    setModalOpen(false);
    setEditing(null);
  };

  const openCreate = () => {
    sessionUploadedRef.current = [];
    setEditing(null);
    setName('');
    setWardrobeGroup('');
    setDescription('');
    setStatus('active');
    setImages([]);
    setMainImage('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (cat: CategoryItem) => {
    sessionUploadedRef.current = [];
    setEditing(cat);
    setName(cat.name);
    setWardrobeGroup(cat.wardrobeGroup);
    setDescription(cat.description);
    setStatus(cat.status);
    setImages(cat.image ? [cat.image] : []);
    setMainImage(cat.image || '');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setFormError('Category name is required.');
      return;
    }

    const slug =
      (wardrobeGroup.trim() || cleanName)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'winter-wear';

    const dupName = categories.find(
      (c) => (!editing || c.id !== editing.id) && c.name.trim().toLowerCase() === cleanName.toLowerCase(),
    );
    if (dupName) {
      setFormError(`Category "${dupName.name}" already exists.`);
      return;
    }

    const dupSlug = categories.find(
      (c) =>
        (!editing || c.id !== editing.id) &&
        c.wardrobeGroup.trim().toLowerCase() === slug.toLowerCase(),
    );
    if (dupSlug) {
      setFormError(
        `Category "${dupSlug.name}" already uses the group slug "${slug}". Please choose a unique slug.`,
      );
      return;
    }

    const candidateImage = (mainImage || images[0] || '').trim();
    if (!candidateImage || !isValidImageSource(candidateImage)) {
      setFormError('Please upload or enter a valid cover image for this category.');
      return;
    }
    const dupCat = findDuplicateCategoryByImage(candidateImage, categories, editing?.id);
    if (dupCat) {
      setFormError(`Category "${dupCat.name}" already uses this cover image. Please choose a unique image.`);
      return;
    }

    try {
      if (editing) {
        updateCategory(editing.id, {
          name: cleanName,
          wardrobeGroup: slug,
          description: description.trim(),
          status,
          image: candidateImage,
        });
        showToast(`Updated category "${cleanName}".`);
      } else {
        createCategory({
          name: cleanName,
          wardrobeGroup: slug,
          description: description.trim() || `Explore curated ${cleanName} pieces.`,
          status,
          image: candidateImage,
        });
        showToast(`Created category "${cleanName}" on the storefront.`);
      }

      // Discard any session uploads that were replaced before Save
      for (const uri of sessionUploadedRef.current) {
        if (uri !== candidateImage) {
          void deleteImageFromIdb(uri);
        }
      }
      sessionUploadedRef.current = [];
      setFormError(null);
      setModalOpen(false);
      setEditing(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save category.');
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-body text-sm text-on-surface-variant">
          Organize storefront wardrobe categories and header navigation links. Active categories
          appear immediately in the customer storefront.
        </p>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary font-label text-xs font-bold uppercase tracking-wider hover:bg-primary-container transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Category</span>
        </button>
      </div>

      {toast && (
        <div
          role="status"
          className={`rounded border px-4 py-2.5 text-sm font-body ${
            toast.isError
              ? 'bg-error-container text-on-error-container border-error/30'
              : 'bg-secondary-container text-on-secondary-container border-outline-variant'
          }`}
        >
          {toast.text}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => {
          const itemCount = rawProducts.filter(
            (p) =>
              p.wardrobeGroup === cat.wardrobeGroup ||
              p.category.toLowerCase() === cat.name.toLowerCase(),
          ).length;

          return (
            <div
              key={cat.id}
              className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/10] bg-surface-container relative overflow-hidden">
                <ResilientImage
                  src={cat.image}
                  alt={cat.name}
                  className="w-full h-full object-cover object-top"
                />
                <span
                  className={`absolute top-3 left-3 px-2.5 py-0.5 rounded font-label text-[10px] font-bold uppercase tracking-wider ${
                    cat.status === 'active'
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-lowest text-on-surface-variant border border-outline-variant'
                  }`}
                >
                  {cat.status === 'active' ? 'Active' : 'Hidden'}
                </span>
              </div>

              <div className="p-4 flex flex-col gap-2 flex-1 justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-headline text-xl font-semibold text-on-surface">
                      {cat.name}
                    </h3>
                    <span className="font-body text-xs text-on-surface-variant tabular-nums">
                      {itemCount} items
                    </span>
                  </div>
                  <p className="font-body text-xs text-secondary mt-0.5">
                    Group key: {cat.wardrobeGroup}
                  </p>
                  <p className="font-body text-xs text-on-surface-variant mt-2 line-clamp-2">
                    {cat.description}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-outline-variant">
                  <button
                    type="button"
                    onClick={() => {
                      const nextStatus = cat.status === 'active' ? 'hidden' : 'active';
                      try {
                        updateCategory(cat.id, { status: nextStatus });
                        showToast(
                          `Category "${cat.name}" is now ${nextStatus === 'active' ? 'visible' : 'hidden'}.`,
                        );
                      } catch (err) {
                        showToast(
                          err instanceof Error ? err.message : 'Unable to update category.',
                          true,
                        );
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-outline-variant text-xs font-label font-bold uppercase tracking-wider text-on-surface hover:border-primary cursor-pointer"
                  >
                    {cat.status === 'active' ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Hide</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Publish</span>
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(cat)}
                      aria-label={`Edit ${cat.name}`}
                      className="p-2 rounded border border-outline-variant text-on-surface-variant hover:text-primary hover:border-primary cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(cat)}
                      aria-label={`Delete ${cat.name}`}
                      className="p-2 rounded border border-outline-variant text-on-surface-variant hover:text-error hover:border-error cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Category Form Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim/60"
          role="dialog"
          aria-modal="true"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-surface-container-lowest border border-outline-variant rounded-lg shadow-2xl p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-outline-variant pb-3">
              <h3 className="font-headline text-2xl font-semibold text-on-surface">
                {editing ? `Edit ${editing.name}` : 'Create Category'}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close category modal"
                className="w-8 h-8 rounded-full border border-outline-variant inline-flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              <label className="flex flex-col gap-1">
                <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                  Category Name *
                </span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Velvet Shawls"
                  className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                    Wardrobe Group Slug
                  </span>
                  <input
                    type="text"
                    value={wardrobeGroup}
                    onChange={(e) => setWardrobeGroup(e.target.value)}
                    placeholder="e.g. shawls, sweaters, suits"
                    className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                    Visibility
                  </span>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'active' | 'hidden')}
                    className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
                  >
                    <option value="active">Active (Visible)</option>
                    <option value="hidden">Hidden</option>
                  </select>
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                  Description
                </span>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short editorial description for this category..."
                  className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
                />
              </label>

              {formError && (
                <div className="rounded bg-error-container text-on-error-container px-3 py-2 text-xs">
                  {formError}
                </div>
              )}

              <ImageManagerField
                label="Category Cover Image (Unique)"
                images={images}
                mainImage={mainImage}
                usedImagesByOthers={usedCategoryImages}
                maxImages={1}
                onTrackNewUpload={(uri) => {
                  if (!sessionUploadedRef.current.includes(uri)) {
                    sessionUploadedRef.current.push(uri);
                  }
                }}
                onChange={(nextImgs, nextMain) => {
                  setImages(nextImgs);
                  setMainImage(nextMain);
                }}
              />

              <div className="flex justify-end gap-2 pt-3 border-t border-outline-variant">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded border border-outline-variant font-label text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded bg-primary text-on-primary font-label text-xs font-bold uppercase tracking-wider hover:bg-primary-container cursor-pointer"
                >
                  {editing ? 'Save Category' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={`Delete "${pendingDelete?.name}"?`}
        description="Deleting this category removes it from storefront category cards and navigation. Existing products remain safe in your catalog."
        confirmLabel="Delete Category"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            try {
              const deletedName = pendingDelete.name;
              deleteCategory(pendingDelete.id);
              setPendingDelete(null);
              showToast(`Category "${deletedName}" deleted.`);
            } catch (err) {
              setPendingDelete(null);
              showToast(err instanceof Error ? err.message : 'Unable to delete category.', true);
            }
          }
        }}
      />
    </div>
  );
}
