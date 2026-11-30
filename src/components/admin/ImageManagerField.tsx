import { ChangeEvent, KeyboardEvent, useRef, useState } from 'react';
import { AlertTriangle, Plus, Star, Trash2, Upload } from 'lucide-react';
import { deleteImageFromIdb, isValidImageSource, saveImageFileToIdb } from '../../lib/imageDb';
import { buildReservedSectionMap, normalizeImageUrl } from '../../lib/imageRegistry';
import { ResilientImage } from '../ResilientImage';

interface ImageManagerFieldProps {
  label?: string;
  images: string[];
  mainImage: string;
  usedImagesByOthers?: Map<string, string>;
  maxImages?: number;
  onTrackNewUpload?: (uri: string) => void;
  onChange: (nextImages: string[], nextMain: string) => void;
}

export function ImageManagerField({
  label = 'Product Images (Unique Gallery & IndexedDB Uploads)',
  images,
  mainImage,
  usedImagesByOthers,
  maxImages,
  onTrackNewUpload,
  onChange,
}: ImageManagerFieldProps) {
  const [urlInput, setUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const sessionUploadedRef = useRef<Set<string>>(new Set());

  const reservedSections = buildReservedSectionMap();
  const isSingleMode = maxImages === 1;

  const handleAddUrl = () => {
    const trimmed = normalizeImageUrl(urlInput);
    if (!isValidImageSource(trimmed)) {
      setError('Enter a valid https://, http://, relative path (/src/assets/...), or uploaded image.');
      setNotice(null);
      return;
    }

    if (!isSingleMode && images.includes(trimmed)) {
      setError('This image is already attached to this item.');
      setNotice(null);
      return;
    }

    const otherOwner = usedImagesByOthers?.get(trimmed);
    if (otherOwner && (isSingleMode || !mainImage || images.length === 0)) {
      setError(
        `Duplicate main image prevented: "${otherOwner}" already uses this image. Choose or upload a unique image.`,
      );
      setNotice(null);
      return;
    }

    const reservedLabel = reservedSections.get(trimmed);
    setError(null);
    setNotice(
      otherOwner
        ? `Added as secondary angle (main photo belongs to "${otherOwner}"). Do not set as Main.`
        : reservedLabel
          ? `Note: this image is also used in "${reservedLabel}". Prefer a unique image.`
          : null,
    );

    if (isSingleMode) {
      for (const existing of images) {
        if (existing !== trimmed && sessionUploadedRef.current.has(existing)) {
          sessionUploadedRef.current.delete(existing);
          void deleteImageFromIdb(existing);
        }
      }
      onChange([trimmed], trimmed);
    } else {
      const nextImages = [...images, trimmed];
      onChange(nextImages, mainImage || trimmed);
    }
    setUrlInput('');
  };

  const handleUrlKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddUrl();
    }
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setUploading(true);
    setError(null);
    setNotice(null);

    try {
      const targetFiles = isSingleMode ? files.slice(0, 1) : files;
      const addedUris: string[] = [];
      for (const file of targetFiles) {
        if (!file.type.startsWith('image/')) {
          setError('Only image files (JPG, PNG, WebP) are supported.');
          continue;
        }
        const uri = await saveImageFileToIdb(file);
        sessionUploadedRef.current.add(uri);
        onTrackNewUpload?.(uri);
        addedUris.push(uri);
      }
      if (addedUris.length > 0) {
        if (isSingleMode) {
          for (const existing of images) {
            if (sessionUploadedRef.current.has(existing)) {
              sessionUploadedRef.current.delete(existing);
              void deleteImageFromIdb(existing);
            }
          }
          onChange([addedUris[0]], addedUris[0]);
        } else {
          const nextImages = [...images, ...addedUris];
          const nextMain =
            mainImage && !usedImagesByOthers?.has(mainImage) ? mainImage : addedUris[0];
          onChange(nextImages, nextMain);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to store uploaded image in IndexedDB.',
      );
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSetMain = (img: string) => {
    const otherOwner = usedImagesByOthers?.get(img);
    if (otherOwner) {
      setError(
        `Cannot set as Main image: "${otherOwner}" already uses this photo as its main image.`,
      );
      return;
    }
    setError(null);
    onChange(images, img);
  };

  const handleRemoveImage = async (target: string) => {
    // Only delete immediately from IndexedDB if this upload was created in the current unsaved session.
    // Pre-existing saved images are cleaned up only after Save succeeds via collectOrphanedIdbImages.
    if (sessionUploadedRef.current.has(target)) {
      sessionUploadedRef.current.delete(target);
      await deleteImageFromIdb(target);
    }
    const nextImages = images.filter((img) => img !== target);
    const nextMain =
      mainImage === target
        ? nextImages.find((u) => !usedImagesByOthers?.has(u)) || nextImages[0] || ''
        : mainImage;
    setError(null);
    onChange(nextImages, nextMain);
  };

  const activeMain = mainImage || images[0] || '';
  const activeMainOwner = activeMain ? usedImagesByOthers?.get(activeMain) : undefined;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
          {label}
        </span>
        {activeMain && !activeMainOwner && (
          <span className="font-label text-[10px] font-bold uppercase tracking-wider text-tertiary">
            Unique Main Image Verified
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          onKeyDown={handleUrlKeyDown}
          placeholder="Paste unique image URL (https://... or /src/assets/images/...)"
          className="flex-1 min-w-[200px] rounded bg-surface-container-lowest border border-outline-variant px-3 py-2 font-body text-sm text-on-surface focus:outline-none focus:border-primary"
        />
        <button
          type="button"
          onClick={handleAddUrl}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-outline-variant bg-surface-container-low font-label text-xs font-bold uppercase tracking-wider text-on-surface hover:border-primary cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isSingleMode ? 'Set URL' : 'Add URL'}</span>
        </button>

        <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-primary text-on-primary font-label text-xs font-bold uppercase tracking-wider hover:bg-primary-container transition-colors cursor-pointer">
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{uploading ? 'Storing...' : 'Upload Unique Image'}</span>
          <input
            type="file"
            accept="image/*"
            multiple={!isSingleMode}
            onChange={(e) => void handleFileUpload(e)}
            className="sr-only"
          />
        </label>
      </div>

      {error && (
        <p className="flex items-start gap-1.5 text-xs text-error bg-error-container/60 border border-error/30 rounded px-3 py-2">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}

      {notice && !error && (
        <p className="text-xs text-secondary bg-surface-container-low border border-outline-variant rounded px-3 py-2">
          {notice}
        </p>
      )}

      {activeMainOwner && (
        <p className="flex items-start gap-1.5 text-xs text-error bg-error-container/60 border border-error/30 rounded px-3 py-2">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Duplicate detected: Main image is currently shared with “{activeMainOwner}”. Upload or
            select a unique image before saving.
          </span>
        </p>
      )}

      {images.length > 0 ? (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 pt-1">
          {images.map((img, idx) => {
            const isMain = activeMain === img;
            const duplicateOwner = usedImagesByOthers?.get(img);
            const reservedLabel = reservedSections.get(img);
            return (
              <div
                key={`${img}-${idx}`}
                className={`relative rounded overflow-hidden border bg-surface-container ${
                  duplicateOwner && isMain
                    ? 'border-error ring-1 ring-error'
                    : isMain
                      ? 'border-primary ring-1 ring-primary'
                      : 'border-outline-variant'
                }`}
              >
                <div className="aspect-[3/4] relative">
                  <ResilientImage
                    src={img}
                    alt={`Preview ${idx + 1}`}
                    className="w-full h-full object-cover object-top"
                  />
                  {duplicateOwner && (
                    <span
                      title={`Used by ${duplicateOwner}`}
                      className="absolute top-1.5 left-1.5 bg-error text-on-error px-1.5 py-0.5 rounded-sm font-label text-[9px] font-bold uppercase"
                    >
                      Duplicate
                    </span>
                  )}
                  {!duplicateOwner && reservedLabel && (
                    <span
                      title={`Also used in ${reservedLabel}`}
                      className="absolute top-1.5 left-1.5 bg-secondary text-on-secondary px-1.5 py-0.5 rounded-sm font-label text-[9px] font-bold uppercase"
                    >
                      Banner
                    </span>
                  )}
                </div>
                <div className="p-1.5 bg-surface-container-lowest border-t border-outline-variant flex items-center justify-between gap-1">
                  {!isSingleMode ? (
                    <button
                      type="button"
                      onClick={() => handleSetMain(img)}
                      className={`inline-flex items-center gap-1 text-[10px] font-label font-bold uppercase cursor-pointer ${
                        isMain ? 'text-primary' : 'text-on-surface-variant hover:text-primary'
                      }`}
                    >
                      <Star
                        className={`h-3 w-3 ${isMain ? 'fill-primary text-primary' : ''}`}
                        aria-hidden="true"
                      />
                      <span>{isMain ? 'Main' : 'Set Main'}</span>
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-label font-bold uppercase text-primary">
                      <Star className="h-3 w-3 fill-primary text-primary" aria-hidden="true" />
                      <span>Cover</span>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleRemoveImage(img)}
                    aria-label="Remove image"
                    className="text-on-surface-variant hover:text-error cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-xs text-on-surface-variant bg-surface-container-low border border-outline-variant rounded px-3 py-2">
          Upload a unique product photo or paste an unused URL. Duplicate main product images are
          automatically blocked.
        </p>
      )}
    </div>
  );
}
