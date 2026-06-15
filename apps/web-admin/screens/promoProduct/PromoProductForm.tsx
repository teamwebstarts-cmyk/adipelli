import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ChevronDown,
  ChevronUp,
  Coins,
  ImagePlus,
  Link as LinkIcon,
  Loader2,
  Plus,
  Upload,
  X,
} from 'lucide-react';
import type { IPromoProduct, PromoStatus } from '@adipeli/shared-types/src/promoProduct';
import { PROMO_STATUSES } from '@adipeli/shared-types/src/promoProduct';
import { promoProductService } from '../../services/promoProduct';
import { productService } from '../../services/product';
import { uploadService } from '../../services/upload';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Select } from '../../components/common/Select';
import {
  AsyncSearchableSelect,
  type AsyncSelectOption,
} from '../../components/common/AsyncSearchableSelect/AsyncSearchableSelect';
import { Loader } from '../../components/Loader/Loader';
import styles from './PromoProductForm.module.css';

type Mode = 'create' | 'edit';

type FormState = {
  productId: string;
  title: string;
  description: string;
  /** URL-pasted + uploaded images, in display order. */
  images: string[];
  coinReward: string;
  maxClaims: string;
  spendThreshold: string;
  status: PromoStatus;
  startsAt: string;
  endsAt: string;
  /** Free-text notes — rendered on the product detail as a bullet list. */
  notes: string;
  /** Optional fuzzy-match synonyms. */
  aliasMap: string;
  /** Substrings that must appear on the receipt. */
  includes: string[];
  /** Substrings that disqualify a receipt. */
  excludes: string[];
};

const blankForm = (): FormState => ({
  productId: '',
  title: '',
  description: '',
  images: [],
  coinReward: '10',
  maxClaims: '5',
  spendThreshold: '5',
  status: 'active',
  startsAt: '',
  endsAt: '',
  notes: '',
  aliasMap: '',
  includes: [],
  excludes: [],
});

const productToForm = (p: IPromoProduct): FormState => ({
  productId: String(p.productId),
  title: p.title,
  description: p.description ?? '',
  // Prefer the rich `images` array; fall back to the legacy `heroImage`.
  images:
    Array.isArray(p.images) && p.images.length > 0
      ? [...p.images]
      : p.heroImage
        ? [p.heroImage]
        : [],
  coinReward: String(p.coinReward),
  maxClaims: String(p.maxClaims),
  spendThreshold: String(p.spendThreshold),
  status: p.status,
  startsAt: p.startsAt ? new Date(p.startsAt).toISOString().slice(0, 10) : '',
  endsAt: p.endsAt ? new Date(p.endsAt).toISOString().slice(0, 10) : '',
  notes: (p as any).notes ?? '',
  aliasMap: (p.aliasMap ?? []).join(', '),
  includes: Array.isArray(p.includes) ? [...p.includes] : [],
  excludes: Array.isArray(p.excludes) ? [...p.excludes] : [],
});

/** Reusable numbered section header — small violet circle + title + description. */
type SectionCardProps = {
  number: number;
  title: string;
  description?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
};

const SectionCard: React.FC<SectionCardProps> = ({ number, title, description, children, action }) => (
  <Card noPadding>
    <div className={styles.formSection} style={{ padding: 24 }}>
      <div className={styles.sectionHeader}>
        <span className={styles.sectionNumber}>{number}</span>
        <div className={styles.sectionTitleBlock}>
          <h3 className={styles.sectionTitle}>{title}</h3>
          {description ? <p className={styles.sectionDescription}>{description}</p> : null}
        </div>
        {action ? <div className={styles.sectionActions}>{action}</div> : null}
      </div>
      {children}
    </div>
  </Card>
);

const StatusScreen: React.FC<{ mode: Mode }> = ({ mode }) => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [form, setForm] = useState<FormState>(blankForm);
  const [loading, setLoading] = useState(mode === 'edit');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showAdvanced, setShowAdvanced] = useState(false);

  // ---- Image section state ----
  const [newImageUrl, setNewImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useState<React.RefObject<HTMLInputElement | null>>(() => React.createRef())[0];

  // ---- Include/Exclude editors ----
  const [includeDraft, setIncludeDraft] = useState('');
  const [excludeDraft, setExcludeDraft] = useState('');

  useEffect(() => {
    if (mode !== 'edit' || !id) return;
    let cancelled = false;
    (async () => {
      try {
        const row = await promoProductService.getById(id);
        if (!cancelled) {
          const next = productToForm(row);
          setForm(next);
          if (next.aliasMap || next.includes.length > 0 || next.excludes.length > 0) {
            setShowAdvanced(true);
          }
        }
      } catch {
        toast.error('Failed to load promo');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [mode, id]);

  // ---- Image handlers ----
  const handleAddImageUrl = () => {
    const url = newImageUrl.trim();
    if (!url) return;
    setForm((f) => ({ ...f, images: [...f.images, url] }));
    setNewImageUrl('');
  };

  const handleRemoveImage = (idx: number) => {
    setForm((f) => ({ ...f, images: f.images.filter((_, i) => i !== idx) }));
  };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const list = Array.from(files);
      // uploadService.uploadFiles accepts an array; if the backend ever
      // rejects multi-upload, this still works because we append each
      // returned URL sequentially.
      const result = (await uploadService.uploadFiles(list)) as
        | Array<{ url: string; originalName: string }>
        | { url: string; originalName: string };
      const urls = Array.isArray(result)
        ? result.map((r) => r?.url).filter((u): u is string => typeof u === 'string' && u.length > 0)
        : result?.url
          ? [result.url]
          : [];
      if (urls.length === 0) {
        toast.error('Upload returned no URL');
      } else {
        setForm((f) => ({ ...f, images: [...f.images, ...urls] }));
        toast.success(`Uploaded ${urls.length} image${urls.length === 1 ? '' : 's'}`);
      }
    } catch (err: any) {
      const msg =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      toast.error(msg || 'Image upload failed');
    } finally {
      setUploading(false);
      // Reset the input so the same file can be re-selected.
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // ---- Include / Exclude handlers ----
  const addChip = (kind: 'includes' | 'excludes', value: string) => {
    const v = value.trim();
    if (!v) return;
    setForm((f) => (f[kind].includes(v) ? f : { ...f, [kind]: [...f[kind], v] }));
  };
  const removeChip = (kind: 'includes' | 'excludes', value: string) => {
    setForm((f) => ({ ...f, [kind]: f[kind].filter((x) => x !== value) }));
  };

  const handleSave = async () => {
    const errs: Record<string, string> = {};
    if (!form.productId) errs.productId = 'Product is required';
    if (!form.title.trim()) errs.title = 'Title is required';
    const coin = Number(form.coinReward);
    if (!Number.isFinite(coin) || coin < 1) errs.coinReward = 'Coins must be a number ≥ 1';
    const max = Number(form.maxClaims);
    if (!Number.isFinite(max) || max < 1) errs.maxClaims = 'Max claims must be a number ≥ 1';
    const spend = Number(form.spendThreshold);
    if (!Number.isFinite(spend) || spend < 0) errs.spendThreshold = 'Spend must be ≥ 0';
    if (form.notes.length > 2000) errs.notes = 'Notes must be 2000 characters or fewer';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const payload: Partial<IPromoProduct> = {
      productId: form.productId,
      title: form.title.trim(),
      description: form.description,
      // Send both fields: `images` is the canonical array, `heroImage` is
      // kept as a back-compat fallback for older Finder clients.
      images: form.images,
      heroImage: form.images[0],
      coinReward: coin,
      maxClaims: max,
      spendThreshold: spend,
      status: form.status,
      startsAt: form.startsAt ? new Date(form.startsAt) : undefined,
      endsAt: form.endsAt ? new Date(form.endsAt) : undefined,
      notes: form.notes,
      aliasMap: form.aliasMap
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      includes: form.includes,
      excludes: form.excludes,
    };

    try {
      setSaving(true);
      if (mode === 'create') {
        await promoProductService.create(payload);
        toast.success('Promo created');
      } else {
        await promoProductService.update(String(id), payload);
        toast.success('Promo updated');
      }
      navigate('/promo-product/list');
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      toast.error(msg || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  // AsyncSearchableSelect fetcher: debounce happens inside the component,
  // so the fetcher just calls the service with whatever term is current.
  const fetcher = async (q: string, skip: number): Promise<{ items: AsyncSelectOption[]; hasMore: boolean }> => {
    const page = await productService.asyncFindBySearch(q, 20, skip);
    return {
      items: page.items
        .map((p): AsyncSelectOption | null => {
          if (!p || (p as any)._id == null) return null;
          const upc = (p as any).upc ?? '—';
          return {
            value: String((p as any)._id),
            label: `${p.name} (${upc})`,
          };
        })
        .filter((x): x is AsyncSelectOption => x !== null),
      hasMore: page.hasMore,
    };
  };

  const statusOptions = PROMO_STATUSES.map((s) => ({ value: s, label: s }));

  if (loading) {
    return <Loader message="Loading promo..." centered />;
  }

  const subtitle =
    mode === 'create'
      ? 'Create a new promotional product and start earning coins on qualifying receipts.'
      : 'Edit an existing promotional product. Changes apply after you save.';

  return (
    <div className={styles.wrapper}>
      <div className={styles.headerWrapper}>
        <SectionHeader
          title={mode === 'create' ? 'Create promo product' : 'Edit promo product'}
          breadcrumb="Promo management"
        />
        <p className={styles.subtitle}>{subtitle}</p>
      </div>

      <div className={styles.container}>
        <Card noPadding className={styles.formCard}>
          <div className={styles.formContent} style={{ padding: 24, gap: 24 }}>

            {/* 1. Product */}
            <SectionCard
              number={1}
              title="Linked product"
              description="Pick the product this promo decorates. A product can only have one active promo."
            >
              <div className={styles.row}>
                <div className={styles.col}>
                  <AsyncSearchableSelect
                    label="Product"
                    required
                    fetcher={fetcher}
                    value={form.productId}
                    onChange={(v) => setForm((f) => ({ ...f, productId: v }))}
                    placeholder="Search products by name or UPC…"
                    error={errors.productId}
                  />
                  <p className={styles.hint}>
                    The product the promo is attached to. Receipts must mention this product for the
                    promo to evaluate.
                  </p>
                </div>
              </div>
            </SectionCard>

            {/* 2. Basics */}
            <SectionCard
              number={2}
              title="Basics"
              description="The title, description, and images shown on the deal card."
            >
              <div className={styles.row}>
                <div className={styles.col}>
                  <Input
                    label="Title"
                    fullWidth
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    error={errors.title}
                    placeholder="e.g. Earn coins on every latte"
                  />
                </div>
              </div>
              <div className={styles.row}>
                <div className={styles.col}>
                  <label className={styles.fieldLabel}>Description</label>
                  <textarea
                    className={styles.textarea}
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    placeholder="Short marketing blurb shown on the deal card."
                  />
                </div>
              </div>
            </SectionCard>

            {/* 3. Images */}
            <SectionCard
              number={3}
              title="Images"
              description="Add one or more images for this promo. The first one is used as the deal-card hero."
            >
              <div className={styles.imageGallery}>
                {form.images.length === 0 ? (
                  <p className={styles.hint}>No images yet — add a URL or upload a file below.</p>
                ) : null}
                {form.images.map((url, idx) => (
                  <div key={`${url}-${idx}`} className={styles.imageThumb}>
                    <img src={url} alt={`Promo image ${idx + 1}`} />
                    <div
                      className={styles.imageThumbRemove}
                      onClick={() => handleRemoveImage(idx)}
                      role="button"
                      aria-label={`Remove image ${idx + 1}`}
                    >
                      <X size={12} />
                    </div>
                  </div>
                ))}
              </div>

              <div className={styles.imageAddRow}>
                <LinkIcon size={14} style={{ color: '#6b7280' }} />
                <input
                  type="url"
                  placeholder="https://example.com/promo.jpg"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddImageUrl();
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  icon={<Plus size={14} />}
                  onClick={handleAddImageUrl}
                  disabled={!newImageUrl.trim()}
                >
                  Add
                </Button>
              </div>

              <div className={styles.imageUploadRow}>
                <input
                  ref={fileInputRef as React.RefObject<HTMLInputElement>}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileChange}
                  className={styles.hiddenFileInput}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  icon={<Upload size={14} />}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                >
                  {uploading ? 'Uploading…' : 'Upload file(s)'}
                </Button>
                {uploading ? (
                  <span className={styles.uploadingHint}>
                    <Loader2 size={12} className={styles.spin || ''} />
                    Sending to GCS…
                  </span>
                ) : null}
                <span className={styles.hint} style={{ marginLeft: 'auto' }}>
                  <ImagePlus size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                  Files are uploaded to the existing GCS bucket.
                </span>
              </div>
            </SectionCard>

            {/* 4. Rewards (with live preview) */}
            <SectionCard
              number={4}
              title="Rewards"
              description="How many coins a user earns per claim, the cap, and the spend required."
            >
              <div className={`${styles.row} ${styles.rowWrap}`}>
                <div className={styles.colThird}>
                  <Input
                    label="Coins per claim"
                    type="number"
                    min={1}
                    value={form.coinReward}
                    onChange={(e) => setForm((f) => ({ ...f, coinReward: e.target.value }))}
                    error={errors.coinReward}
                    fullWidth
                  />
                </div>
                <div className={styles.colThird}>
                  <Input
                    label="Max claims"
                    type="number"
                    min={1}
                    value={form.maxClaims}
                    onChange={(e) => setForm((f) => ({ ...f, maxClaims: e.target.value }))}
                    error={errors.maxClaims}
                    fullWidth
                  />
                </div>
                <div className={styles.colThird}>
                  <Input
                    label="Spend threshold ($)"
                    type="number"
                    min={0}
                    value={form.spendThreshold}
                    onChange={(e) => setForm((f) => ({ ...f, spendThreshold: e.target.value }))}
                    error={errors.spendThreshold}
                    fullWidth
                  />
                </div>
              </div>

              <div>
                <p className={styles.previewLabel}>Live preview</p>
                <div className={styles.previewCard}>
                  <div className={styles.previewIcon}>
                    <Coins size={20} />
                  </div>
                  <div className={styles.previewBody}>
                    {(() => {
                      const coinN = Number(form.coinReward);
                      const claimsN = Number(form.maxClaims);
                      const spendN = Number(form.spendThreshold);
                      const previewValid =
                        Number.isFinite(coinN) && coinN >= 1 &&
                        Number.isFinite(claimsN) && claimsN >= 1 &&
                        Number.isFinite(spendN) && spendN >= 0;
                      const previewTotal = previewValid ? coinN * claimsN : 0;
                      return previewValid ? (
                        <>
                          <p className={styles.previewLine}>
                            Earn{' '}
                            <span className={styles.previewStrong}>{coinN} coins</span> per claim · Up to{' '}
                            <span className={styles.previewStrong}>{claimsN} claim{claimsN === 1 ? '' : 's'}</span>{' '}
                            ·{' '}
                            <span className={styles.previewStrong}>{previewTotal} total coins</span>
                          </p>
                          <p className={styles.previewSub}>
                            Triggers when the user spends{' '}
                            <span className={styles.previewStrong}>${spendN}</span> on the linked product.
                          </p>
                        </>
                      ) : (
                        <p className={styles.previewMuted}>
                          Enter valid numbers above to see a preview of the user-facing offer.
                        </p>
                      );
                    })()}
                  </div>
                </div>
              </div>
            </SectionCard>

            {/* 5. Notes / Conditions */}
            <SectionCard
              number={5}
              title="Notes / conditions"
              description="Free-text rules shown on the product detail. One bullet per non-empty line."
            >
              <div className={styles.row}>
                <div className={styles.col}>
                  <textarea
                    className={styles.textarea}
                    rows={4}
                    value={form.notes}
                    onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                    placeholder={'e.g.\n- Limit 1 per customer per day\n- Must be 21+ to redeem\n- Excludes gift cards'}
                  />
                  {errors.notes ? (
                    <p className={styles.errorText}>{errors.notes}</p>
                  ) : (
                    <p className={styles.hint}>
                      Each non-empty line becomes a bullet. Lines that already start with a bullet
                      marker (-, •, *, or a numbered prefix) are rendered as-is.
                    </p>
                  )}
                </div>
              </div>
            </SectionCard>

            {/* 6. Validity */}
            <SectionCard
              number={6}
              title="Validity"
              description="When this promo is active and its lifecycle state."
            >
              <div className={styles.row}>
                <div className={styles.col}>
                  <Input
                    label="Starts at"
                    type="date"
                    value={form.startsAt}
                    onChange={(e) => setForm((f) => ({ ...f, startsAt: e.target.value }))}
                    fullWidth
                  />
                </div>
                <div className={styles.col}>
                  <Input
                    label="Ends at"
                    type="date"
                    value={form.endsAt}
                    onChange={(e) => setForm((f) => ({ ...f, endsAt: e.target.value }))}
                    fullWidth
                  />
                </div>
              </div>
              <div className={styles.row}>
                <div className={styles.col}>
                  <Select
                    label="Status"
                    fullWidth
                    options={statusOptions}
                    value={form.status}
                    onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as PromoStatus }))}
                  />
                  <p className={styles.hint}>
                    Only <strong>active</strong> promos surface on the public deal card list.
                  </p>
                </div>
              </div>
            </SectionCard>

            {/* 7. Advanced (collapsed) */}
            <SectionCard
              number={7}
              title="Advanced"
              description="Receipt-matching tweaks. Leave blank for the defaults."
              action={
                <button
                  type="button"
                  className={styles.advancedToggle}
                  onClick={() => setShowAdvanced((v) => !v)}
                >
                  {showAdvanced ? (
                    <>
                      <ChevronUp size={14} /> Hide
                    </>
                  ) : (
                    <>
                      <ChevronDown size={14} /> Show
                    </>
                  )}
                </button>
              }
            >
              {showAdvanced ? (
                <div className={styles.row}>
                  <div className={styles.col}>
                    <Input
                      label="Alias map (comma-separated)"
                      fullWidth
                      value={form.aliasMap}
                      onChange={(e) => setForm((f) => ({ ...f, aliasMap: e.target.value }))}
                      placeholder="e.g. latte, latte grande"
                    />
                    <p className={styles.hint}>
                      Admin-curated name synonyms used for fuzzy receipt matching.
                    </p>
                  </div>
                </div>
              ) : null}

              {showAdvanced ? (
                <div className={styles.row}>
                  <div className={styles.col}>
                    <label className={styles.fieldLabel}>Include rules (must appear on receipt)</label>
                    <div className={styles.chipInputRow}>
                      <input
                        type="text"
                        value={includeDraft}
                        onChange={(e) => setIncludeDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addChip('includes', includeDraft);
                            setIncludeDraft('');
                          }
                        }}
                        placeholder="e.g. tall"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        icon={<Plus size={14} />}
                        onClick={() => {
                          addChip('includes', includeDraft);
                          setIncludeDraft('');
                        }}
                        disabled={!includeDraft.trim()}
                      >
                        Add
                      </Button>
                    </div>
                    <div className={styles.chipsContainer}>
                      {form.includes.length === 0 ? (
                        <p className={styles.hint}>No include rules yet.</p>
                      ) : (
                        form.includes.map((v) => (
                          <div key={`in-${v}`} className={styles.chip}>
                            <span>{v}</span>
                            <X
                              size={14}
                              className={styles.chipRemove}
                              onClick={() => removeChip('includes', v)}
                            />
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className={styles.col}>
                    <label className={styles.fieldLabel}>Exclude rules (disqualify receipt)</label>
                    <div className={styles.chipInputRow}>
                      <input
                        type="text"
                        value={excludeDraft}
                        onChange={(e) => setExcludeDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addChip('excludes', excludeDraft);
                            setExcludeDraft('');
                          }
                        }}
                        placeholder="e.g. decaf"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        icon={<Plus size={14} />}
                        onClick={() => {
                          addChip('excludes', excludeDraft);
                          setExcludeDraft('');
                        }}
                        disabled={!excludeDraft.trim()}
                      >
                        Add
                      </Button>
                    </div>
                    <div className={styles.chipsContainer}>
                      {form.excludes.length === 0 ? (
                        <p className={styles.hint}>No exclude rules yet.</p>
                      ) : (
                        form.excludes.map((v) => (
                          <div key={`ex-${v}`} className={styles.chip}>
                            <span>{v}</span>
                            <X
                              size={14}
                              className={styles.chipRemove}
                              onClick={() => removeChip('excludes', v)}
                            />
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              ) : null}
            </SectionCard>

          </div>

          {/* Sticky action footer */}
          <div className={styles.stickyFooter}>
            <Button variant="ghost" onClick={() => navigate('/promo-product/list')} disabled={saving}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="animate-spin" size={16} /> : null}
              {mode === 'create' ? 'Create promo' : 'Save changes'}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};

export const CreatePromoProduct: React.FC = () => <StatusScreen mode="create" />;
export const EditPromoProduct: React.FC = () => <StatusScreen mode="edit" />;

export default CreatePromoProduct;
