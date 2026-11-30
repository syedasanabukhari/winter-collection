import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { Download, RotateCcw, Save, Upload } from 'lucide-react';
import { WebsiteSettings } from '../../data/catalog';
import { buildBackupPayload } from '../../lib/storage';
import { useStore } from '../../lib/storeContext';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';

function triggerJsonDownload(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function AdminSettingsPage() {
  const { settings, updateSettings, importBackup, restoreDefaults } = useStore();
  const [form, setForm] = useState<WebsiteSettings>(settings);
  const [toast, setToast] = useState<{ text: string; isError?: boolean } | null>(null);
  const [restoreConfirmOpen, setRestoreConfirmOpen] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const showToast = (text: string, isError = false) => {
    setToast({ text, isError });
    window.setTimeout(() => setToast(null), 4000);
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    updateSettings(form);
    showToast('Website content & theme settings saved to storefront.');
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = importBackup(text);
      showToast(result.message, !result.ok);
    } catch {
      showToast('Failed to read backup JSON file.', true);
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {toast && (
        <div
          role="status"
          className={`rounded border px-4 py-3 text-sm font-body ${
            toast.isError
              ? 'bg-error-container text-on-error-container border-error/30'
              : 'bg-secondary-container text-on-secondary-container border-outline-variant'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Website Content & Branding Settings */}
      <form
        onSubmit={handleSave}
        className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 flex flex-col gap-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant pb-4">
          <div>
            <span className="font-label text-[11px] font-bold uppercase tracking-widest text-secondary">
              Storefront Content Management
            </span>
            <h2 className="font-headline text-2xl font-semibold text-on-surface">
              Brand Identity, Hero &amp; Contact Settings
            </h2>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary font-label text-xs font-bold uppercase tracking-wider hover:bg-primary-container cursor-pointer"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>Save Settings</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-label text-xs font-bold uppercase text-on-surface-variant">
              Store Name
            </span>
            <input
              type="text"
              value={form.storeName}
              onChange={(e) => setForm({ ...form, storeName: e.target.value })}
              className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-xs font-bold uppercase text-on-surface-variant">
              Logo Text
            </span>
            <input
              type="text"
              value={form.logoText}
              onChange={(e) => setForm({ ...form, logoText: e.target.value })}
              className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
            />
          </label>

          <label className="flex flex-col gap-1 md:col-span-2">
            <span className="font-label text-xs font-bold uppercase text-on-surface-variant">
              Top Announcement Banner
            </span>
            <input
              type="text"
              value={form.announcementBanner}
              onChange={(e) => setForm({ ...form, announcementBanner: e.target.value })}
              className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-xs font-bold uppercase text-on-surface-variant">
              Hero Eyebrow
            </span>
            <input
              type="text"
              value={form.heroEyebrow}
              onChange={(e) => setForm({ ...form, heroEyebrow: e.target.value })}
              className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-xs font-bold uppercase text-on-surface-variant">
              Hero Headline
            </span>
            <input
              type="text"
              value={form.heroTitle}
              onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
              className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
            />
          </label>

          <label className="flex flex-col gap-1 md:col-span-2">
            <span className="font-label text-xs font-bold uppercase text-on-surface-variant">
              Hero Subtitle
            </span>
            <textarea
              rows={2}
              value={form.heroSubtitle}
              onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
              className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-xs font-bold uppercase text-on-surface-variant">
              Contact Phone
            </span>
            <input
              type="text"
              value={form.contactPhone}
              onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
              className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-xs font-bold uppercase text-on-surface-variant">
              WhatsApp Number (digits only)
            </span>
            <input
              type="text"
              value={form.whatsappNumber}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
              className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-xs font-bold uppercase text-on-surface-variant">
              Contact Email
            </span>
            <input
              type="email"
              value={form.contactEmail}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-xs font-bold uppercase text-on-surface-variant">
              Instagram URL
            </span>
            <input
              type="url"
              value={form.instagramUrl}
              onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
              className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-xs font-bold uppercase text-on-surface-variant">
              Store Currency
            </span>
            <input
              type="text"
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-xs font-bold uppercase text-on-surface-variant">
              Editorial Accent Theme
            </span>
            <select
              value={form.accentTone}
              onChange={(e) =>
                setForm({
                  ...form,
                  accentTone: e.target.value as WebsiteSettings['accentTone'],
                })
              }
              className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
            >
              <option value="espresso">Dark Espresso (#321910)</option>
              <option value="forest">Kashmiri Pine (#23362B)</option>
              <option value="walnut">Burnished Walnut (#4E3222)</option>
            </select>
          </label>

          <label className="flex flex-col gap-1 md:col-span-2">
            <span className="font-label text-xs font-bold uppercase text-on-surface-variant">
              Footer Brand Description
            </span>
            <textarea
              rows={2}
              value={form.storeDescription}
              onChange={(e) => setForm({ ...form, storeDescription: e.target.value })}
              className="rounded bg-surface-container-low border border-outline-variant px-3 py-2 text-sm"
            />
          </label>
        </div>
      </form>

      {/* LocalStorage Backup & Restore */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 flex flex-col gap-4">
        <div>
          <span className="font-label text-[11px] font-bold uppercase tracking-widest text-secondary">
            Data Portability &amp; Safety
          </span>
          <h2 className="font-headline text-2xl font-semibold text-on-surface">
            JSON Backup, Import &amp; Factory Restore
          </h2>
          <p className="font-body text-xs text-on-surface-variant mt-1">
            Export store data from LocalStorage as validated JSON backups, restore from file, or
            reset sample catalog data.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() =>
              triggerJsonDownload('winter-products-backup.json', buildBackupPayload('products'))
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded border border-outline-variant bg-surface-container-low font-label text-xs font-bold uppercase tracking-wider hover:border-primary cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export Products JSON</span>
          </button>

          <button
            type="button"
            onClick={() =>
              triggerJsonDownload('winter-categories-backup.json', buildBackupPayload('categories'))
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded border border-outline-variant bg-surface-container-low font-label text-xs font-bold uppercase tracking-wider hover:border-primary cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export Categories JSON</span>
          </button>

          <button
            type="button"
            onClick={() =>
              triggerJsonDownload('winter-orders-backup.json', buildBackupPayload('orders'))
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded border border-outline-variant bg-surface-container-low font-label text-xs font-bold uppercase tracking-wider hover:border-primary cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export Orders JSON</span>
          </button>

          <button
            type="button"
            onClick={() =>
              triggerJsonDownload('zari-pashm-full-backup.json', buildBackupPayload('all'))
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-primary text-on-primary font-label text-xs font-bold uppercase tracking-wider hover:bg-primary-container cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export Full Store Backup</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-outline-variant">
          <label className="inline-flex items-center gap-2 px-4 py-2 rounded border border-outline-variant bg-surface-container-low font-label text-xs font-bold uppercase tracking-wider hover:border-primary cursor-pointer">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Import JSON Backup</span>
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={() => setRestoreConfirmOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded border border-error/40 text-error font-label text-xs font-bold uppercase tracking-wider hover:bg-error-container cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Restore Default Sample Data</span>
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={restoreConfirmOpen}
        title="Restore Default Store Data?"
        description="This replaces current LocalStorage products, categories, orders, discounts, and settings with the original Zari & Pashm sample winter catalog."
        confirmLabel="Restore Defaults"
        onCancel={() => setRestoreConfirmOpen(false)}
        onConfirm={() => {
          restoreDefaults();
          setRestoreConfirmOpen(false);
          showToast('Store data restored to original sample catalog.');
        }}
      />
    </div>
  );
}
