import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Coins,
  GripVertical,
  ImagePlus,
  Lightbulb,
  Link as LinkIcon,
  ListChecks,
  Loader2,
  Package,
  Plus,
  Receipt,
  Save,
  ShieldCheck,
  Sparkles,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import type { IPromoProduct, PromoStatus } from '@adipeli/shared-types/src/promoProduct';
import { PROMO_STATUSES } from '@adipeli/shared-types/src/promoProduct';
import { promoProductService } from '../../services/promoProduct';
import { productService } from '../../services/product';
import { uploadService } from '../../services/upload';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Select } from '../../components/common/Select';
import { Badge } from '../../components/common/Badge';
import {
  AsyncSearchableSelect,
  type AsyncSelectOption,
} from '../../components/common/AsyncSearchableSelect/AsyncSearchableSelect';
import { Loader } from '../../components/Loader/Loader';
import { formatDate } from '../../utils/date';
import styles from './PromoProductForm.module.css';

type Mode = 'create' | 'edit';

type FormState = {
  productId: string;
  /** URL-pasted + uploaded images, in display order. */
  images: string[];
  coinReward: string;
  maxClaims: string;
  spendThreshold: string;
  status: PromoStatus;
  startsAt: string;
  endsAt: string;
  /**
   * Free-text conditions shown on the product detail. One numbered
   * bullet per array entry. Combined with `includes` / `excludes` in
   * the form's "Rules" section card.
   */
  notes: string[];
  /** Optional fuzzy-match synonyms. */
  aliasMap: string;
  /** Substrings that must appear on the receipt. */
  includes: string[];
  /** Substrings that disqualify a receipt. */
  excludes: string[];
};

const blankForm = (): FormState => ({
  productId: '',
  images: [],
  coinReward: '10',
  maxClaims: '5',
  spendThreshold: '5',
  status: 'active',
  startsAt: '',
  endsAt: '',
  notes: [],
  aliasMap: '',
  includes: [],
  excludes: [],
});

const productToForm = (p: IPromoProduct): FormState => ({
  productId: String(p.productId),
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
  notes: Array.isArray((p as any).notes) ? [...(p as any).notes] : [],
  aliasMap: (p.aliasMap ?? []).join(', '),
  includes: Array.isArray(p.includes) ? [...p.includes] : [],
  excludes: Array.isArray(p.excludes) ? [...p.excludes] : [],
});

/**
 * Render a product category enum (or free-text) as a human-friendly
 * label. Replaces underscores with spaces and trims.
 */
function formatCategory(value?: string | null): string {
  if (!value) return '';
  return String(value)
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Section card used for the main column. Each section has a small
 * violet icon, a title, a short description, and an optional action
 * (e.g. "Show" toggle for the Advanced accordion).
 */
type SectionProps = {
  icon: React.ReactNode;
  title: string;
  description?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  /**
   * Extra class names appended to the section root. Used to opt into
   * a 2-column-wide layout (`styles.spanTwo`) for cards like Validity
   * and Advanced that benefit from the full main-column width.
   */
  className?: string;
};

const Section: React.FC<SectionProps> = ({
  icon,
  title,
  description,
  children,
  action,
  className,
}) => (
  <div className={`${styles.section} ${className ?? ''}`.trim()}>
    <div className={styles.sectionHeader}>
      <span className={styles.sectionIcon}>{icon}</span>
      <div className={styles.sectionTitleBlock}>
        <h3 className={styles.sectionTitle}>{title}</h3>
        {description ? <p className={styles.sectionDescription}>{description}</p> : null}
      </div>
      {action ? <div className={styles.sectionActions}>{action}</div> : null}
    </div>
    {children}
  </div>
);

/**
 * Inline chip-list editor used by the Rules tabs. Each item renders
 * as a small removable pill; the user can add new items with the
 * input + "Add" button or by pressing Enter.
 */
type ChipListEditorProps = {
  value: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
};

const ChipListEditor: React.FC<ChipListEditorProps> = ({ value, onChange, placeholder }) => {
  const [draft, setDraft] = useState('');
  const draftTrimmed = draft.trim();
  const dup = useMemo(
    () => draftTrimmed.length > 0 && value.some((v) => v.toLowerCase() === draftTrimmed.toLowerCase()),
    [draftTrimmed, value],
  );
  const canAdd = draftTrimmed.length > 0 && !dup;

  const commit = () => {
    if (!canAdd) return;
    onChange([...value, draftTrimmed]);
    setDraft('');
  };

  return (
    <div className={styles.tabPanel}>
      <div className={styles.tabInputRow}>
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commit();
            }
          }}
          placeholder={placeholder}
          aria-label="Add rule"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          icon={<Plus size={14} />}
          onClick={commit}
          disabled={!canAdd}
        >
          Add
        </Button>
      </div>

      {value.length === 0 ? (
        <p className={styles.tabEmpty}>No items yet — type above and press Enter.</p>
      ) : (
        <ul className={styles.rulesList}>
          {value.map((item, idx) => (
            <li key={`${idx}-${item}`} className={styles.rulesListItem}>
              <span
                className={styles.rulesListGrip}
                aria-hidden="true"
                title="Drag to reorder"
              >
                <GripVertical size={14} />
              </span>
              <span className={styles.rulesListText}>{item}</span>
              <button
                type="button"
                className={styles.rulesListRemove}
                onClick={() => onChange(value.filter((_, i) => i !== idx))}
                aria-label={`Remove ${item}`}
                title="Remove"
              >
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const StatusScreen: React.FC<{ mode: Mode }> = ({ mode }) => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [form, setForm] = useState<FormState>(blankForm);
  const [loading, setLoading] = useState(mode === 'edit');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Pre-resolved label for the linked product. The form's `value` is
  // just the product's ID; we need its name + UPC to render the
  // dropdown trigger before the user opens the dropdown, and to
  // populate the compact Product Info Card + Promo Summary panel.
  const [linkedProductOption, setLinkedProductOption] =
    useState<AsyncSelectOption | undefined>(undefined);
  /**
   * Full product details used by the Product Info Card and Promo
   * Summary panel. Optional so the UI gracefully shows placeholders
   * before the product loads (e.g. in create mode until the user
   * picks one).
   */
  const [linkedProductDetails, setLinkedProductDetails] = useState<{
    name?: string;
    upc?: string;
    category?: string;
    description?: string;
    image?: string;
  } | null>(null);

  // Active Rules tab. Defaults to "conditions".
  const [rulesTab, setRulesTab] = useState<'conditions' | 'include' | 'exclude'>('conditions');

  // ---- Image section state ----
  const [newImageUrl, setNewImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useState<React.RefObject<HTMLInputElement | null>>(() => React.createRef())[0];

  useEffect(() => {
    if (mode !== 'edit' || !id) return;
    let cancelled = false;
    (async () => {
      try {
        const row = await promoProductService.getById(id);
        if (!cancelled) {
          const next = productToForm(row);
          setForm(next);
          if (next.aliasMap) {
            setShowAdvanced(true);
          }
          // Resolve the linked product's display name + full details so
          // the AsyncSearchableSelect trigger, Product Info Card, and
          // Promo Summary panel all show a real label / thumbnail on
          // first render — before the user opens the dropdown.
          if (next.productId) {
            try {
              const product = await productService.get(next.productId);
              if (!cancelled && product) {
                const upc = (product as any).upc ?? '';
                setLinkedProductOption({
                  value: next.productId,
                  label: `${product.name} (${upc || '—'})`,
                });
                setLinkedProductDetails({
                  name: product.name,
                  upc,
                  category: (product as any).category,
                  description: (product as any).description,
                  image:
                    (Array.isArray((product as any).images) && (product as any).images[0]) ||
                    (product as any).image ||
                    undefined,
                });
              }
            } catch {
              // Non-fatal: the field will fall back to the raw ID and
              // the user can re-select from the dropdown.
            }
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

  /**
   * Drag-and-drop reordering for the image gallery. We use the native
   * HTML5 drag/drop API. The drag state lives in a ref so we don't
   * trigger re-renders during the drag.
   */
  const dragSrcRef = React.useRef<number | null>(null);
  const handleDragStart = (idx: number) => (e: React.DragEvent<HTMLDivElement>) => {
    dragSrcRef.current = idx;
    e.dataTransfer.effectAllowed = 'move';
    try {
      e.dataTransfer.setData('text/plain', String(idx));
    } catch {
      // Some browsers throw when setData is called with an unsupported
      // type. We don't need the data — ref is enough.
    }
  };
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };
  const handleDrop = (idx: number) => (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const from = dragSrcRef.current;
    dragSrcRef.current = null;
    if (from == null || from === idx) return;
    setForm((f) => {
      const next = [...f.images];
      const [moved] = next.splice(from, 1);
      next.splice(idx, 0, moved);
      return { ...f, images: next };
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const list = Array.from(files);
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
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSave = async () => {
    const errs: Record<string, string> = {};
    if (!form.productId) errs.productId = 'Product is required';
    const coin = Number(form.coinReward);
    if (!Number.isFinite(coin) || coin < 1) errs.coinReward = 'Coins must be a number ≥ 1';
    const max = Number(form.maxClaims);
    if (!Number.isFinite(max) || max < 1) errs.maxClaims = 'Max claims must be a number ≥ 1';
    const spend = Number(form.spendThreshold);
    if (!Number.isFinite(spend) || spend < 0) errs.spendThreshold = 'Spend must be ≥ 0';
    const notesLen = form.notes.reduce((acc, s) => acc + s.length, 0);
    if (notesLen > 2000) errs.notes = 'Notes total length must be 2000 characters or fewer';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const payload: Partial<IPromoProduct> = {
      productId: form.productId,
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

  // AsyncSearchableSelect fetcher: debounce happens inside the
  // component, so the fetcher just calls the service with whatever
  // term is current. When the user picks a product, we also fetch
  // its full details so the Product Info Card + Promo Summary panel
  // can show the thumbnail, category, and description.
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

  const handleProductChange = async (v: string) => {
    setForm((f) => ({ ...f, productId: v }));
    setLinkedProductOption((prev) => (prev && prev.value === v ? prev : undefined));
    if (!v) {
      setLinkedProductDetails(null);
      return;
    }
    try {
      const product = await productService.get(v);
      if (!product) {
        setLinkedProductDetails(null);
        return;
      }
      const upc = (product as any).upc ?? '';
      setLinkedProductDetails({
        name: product.name,
        upc,
        category: (product as any).category,
        description: (product as any).description,
        image:
          (Array.isArray((product as any).images) && (product as any).images[0]) ||
          (product as any).image ||
          undefined,
      });
    } catch {
      setLinkedProductDetails(null);
    }
  };

  const statusOptions = PROMO_STATUSES.map((s) => ({ value: s, label: s }));

  // ---- Derived values for the summary panel and live previews ----
  const coinN = Number(form.coinReward);
  const claimsN = Number(form.maxClaims);
  const spendN = Number(form.spendThreshold);
  const rewardValid =
    Number.isFinite(coinN) && coinN >= 1 &&
    Number.isFinite(claimsN) && claimsN >= 1 &&
    Number.isFinite(spendN) && spendN >= 0;
  const totalCoins = rewardValid ? coinN * claimsN : 0;
  const totalRulesCount = form.notes.length + form.includes.length + form.excludes.length;
  // Date window: both ends present, start ≤ end, both parseable.
  const validityValid =
    !!form.startsAt &&
    !!form.endsAt &&
    !Number.isNaN(new Date(form.startsAt).getTime()) &&
    !Number.isNaN(new Date(form.endsAt).getTime()) &&
    new Date(form.startsAt).getTime() <= new Date(form.endsAt).getTime();

  const productName =
    linkedProductDetails?.name ||
    linkedProductOption?.label?.replace(/\s*\([^)]*\)\s*$/, '') ||
    'No product selected';
  const productCategory = formatCategory(linkedProductDetails?.category);
  const productDescription =
    linkedProductDetails?.description ||
    'Pick a product above to see its description here. This helps you confirm the promo is attached to the right item.';
  const productStatusLabel =
    linkedProductDetails?.category ? 'Active' : '—';
  const productStatusVariant: 'success' | 'neutral' = linkedProductDetails?.category
    ? 'success'
    : 'neutral';
  const productThumbnail = linkedProductDetails?.image;

  const promoStatusActive = form.status === 'active';

  if (loading) {
    return <Loader message="Loading promo..." centered />;
  }

  const subtitle =
    mode === 'create'
      ? 'Create a new promotional product and start earning coins on qualifying receipts.'
      : 'Edit an existing promotional product. Changes apply after you save.';

  return (
    <div className={styles.wrapper}>
      {/* Page-level header — title + subtitle on the left, Cancel / Save
          on the right. Sits inline at the top of the workspace grid, so
          it spans both the main column and the right summary column. */}
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderTitle}>
          <h1 className={styles.pageHeaderTitle_h1}>
            {mode === 'create' ? 'Create Promo Product' : 'Edit Promo Product'}
          </h1>
          <span className={styles.pageHeaderSubtitle}>{subtitle}</span>
        </div>
        <div className={styles.pageHeaderActions}>
          <Button variant="ghost" onClick={() => navigate('/promo-product/list')} disabled={saving}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleSave}
            disabled={saving}
            icon={
              saving ? (
                <Loader2 className="animate-spin" size={16} />
              ) : (
                <Save size={16} />
              )
            }
          >
            {mode === 'create' ? 'Create promo' : 'Save changes'}
          </Button>
        </div>
      </div>

      <div className={styles.workspace}>
        {/* ---------- Main column ---------- */}
        <div className={styles.mainColumn}>
          {/* 1. Product */}
          <Section
            icon={<Package size={16} />}
            title="Linked product"
            description="Choose the product this promo is attached to."
          >
            <AsyncSearchableSelect
              label="Product"
              required
              fetcher={fetcher}
              value={form.productId}
              onChange={handleProductChange}
              selectedOption={linkedProductOption}
              placeholder="Search products by name or UPC…"
              error={errors.productId}
            />
            <p className={styles.hint}>
              <AlertCircle size={12} style={{ color: '#7c3aed' }} />
              Receipts must mention this product for the promo to evaluate.
            </p>

            {form.productId ? (
              <div className={styles.productInfoCard}>
                <div className={styles.productInfoThumb}>
                  {productThumbnail ? (
                    <img src={productThumbnail} alt={productName} />
                  ) : (
                    <span>{(productName || '?').charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <div className={styles.productInfoBody}>
                  <div className={styles.productInfoTopRow}>
                    <h4 className={styles.productInfoName}>{productName}</h4>
                    <Badge variant={productStatusVariant}>{productStatusLabel}</Badge>
                  </div>
                  <div className={styles.productInfoMeta}>
                    {linkedProductDetails?.upc ? (
                      <>
                        <span>UPC {linkedProductDetails.upc}</span>
                        <span className={styles.productInfoMetaSep} />
                      </>
                    ) : null}
                    {productCategory ? (
                      <>
                        <span>{productCategory}</span>
                      </>
                    ) : null}
                  </div>
                  <p className={styles.productInfoDescription}>{productDescription}</p>
                </div>
              </div>
            ) : null}
          </Section>

          {/* 2. Images */}
          <Section
            icon={<ImagePlus size={16} />}
            title="Images"
            description="Add one or more images for this promo. The first one is used as the deal-card hero."
          >
            <div className={styles.imageGallery}>
              {form.images.map((url, idx) => (
                <div
                  key={`${url}-${idx}`}
                  className={styles.imageThumb}
                  draggable
                  onDragStart={handleDragStart(idx)}
                  onDragOver={handleDragOver}
                  onDrop={handleDrop(idx)}
                  title="Drag to reorder"
                >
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
              <button
                type="button"
                className={styles.imageAddTile}
                onClick={() => fileInputRef.current?.click()}
                aria-label="Add image"
              >
                <ImagePlus size={20} />
                <span>Add</span>
              </button>
            </div>

            <input
              ref={fileInputRef as React.RefObject<HTMLInputElement>}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileChange}
              className={styles.hiddenFileInput}
            />

            <div className={styles.imageUrlRow}>
              <LinkIcon size={14} className={styles.imageUrlIcon} />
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
                aria-label="Image URL"
                className={styles.imageUrlInput}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={<Plus size={14} />}
                onClick={handleAddImageUrl}
                disabled={!newImageUrl.trim()}
              >
                Add URL
              </Button>
            </div>

            <div className={styles.imageUploadRow}>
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
                  <Loader2 size={12} className="animate-spin" />
                  Sending to GCS…
                </span>
              ) : (
                <span className={styles.imageUploadHint}>
                  <ImagePlus size={12} />
                  Files are uploaded to the existing GCS bucket.
                </span>
              )}
            </div>
          </Section>

          {/* 3. Rewards (with live preview) */}
          <Section
            icon={<Coins size={16} />}
            title="Rewards"
            description="Define how customers earn coins."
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

            <p className={styles.previewLabel}>Live preview</p>
            <div className={styles.previewCard}>
              <div className={styles.previewIcon}>
                <Sparkles size={16} />
              </div>
              <div className={styles.previewBody}>
                {rewardValid ? (
                  <>
                    <p className={styles.previewLine}>
                      Earn{' '}
                      <span className={styles.previewStrong}>{coinN} coins</span> per claim · Up to{' '}
                      <span className={styles.previewStrong}>
                        {claimsN} claim{claimsN === 1 ? '' : 's'}
                      </span>{' '}
                      ·{' '}
                      <span className={styles.previewStrong}>
                        {totalCoins.toLocaleString()} total coins
                      </span>
                    </p>
                    <p className={styles.previewSub}>
                      Triggers when the customer spends{' '}
                      <span className={styles.previewStrong}>${spendN}</span> on the linked product.
                    </p>
                  </>
                ) : (
                  <p className={styles.previewMuted}>
                    Enter valid numbers above to see a preview of the user-facing offer.
                  </p>
                )}
              </div>
            </div>
            <div className={styles.rewardsHint}>
              <Check size={12} />
              <span>
                Each claim requires a single receipt that meets the spend threshold on the
                linked product. Coins credit instantly on a successful scan.
              </span>
            </div>
          </Section>

          {/* 3b. Validation — readiness checks for the promo */}
          <Section
            icon={<ShieldCheck size={16} />}
            title="Validation"
            description="Pre-flight checks before this promo goes live."
          >
            <ul className={styles.validationList}>
              <li
                className={`${styles.validationItem} ${
                  productName ? styles.validationItemOk : styles.validationItemWarn
                }`}
              >
                <span className={styles.validationItemIcon}>
                  {productName ? <Check size={12} /> : <AlertCircle size={12} />}
                </span>
                <span className={styles.validationItemBody}>
                  <span className={styles.validationItemTitle}>Linked product</span>
                  <span className={styles.validationItemSub}>
                    {productName || 'Pick a product to attach this promo to.'}
                  </span>
                </span>
              </li>
              <li
                className={`${styles.validationItem} ${
                  rewardValid ? styles.validationItemOk : styles.validationItemWarn
                }`}
              >
                <span className={styles.validationItemIcon}>
                  {rewardValid ? <Check size={12} /> : <AlertCircle size={12} />}
                </span>
                <span className={styles.validationItemBody}>
                  <span className={styles.validationItemTitle}>Reward math</span>
                  <span className={styles.validationItemSub}>
                    {rewardValid
                      ? `${coinN} coins · ${claimsN} claim${claimsN === 1 ? '' : 's'} · $${spendN} threshold`
                      : 'Coins, max claims, and spend threshold must all be positive numbers.'}
                  </span>
                </span>
              </li>
              <li
                className={`${styles.validationItem} ${
                  form.images.length > 0 ? styles.validationItemOk : styles.validationItemWarn
                }`}
              >
                <span className={styles.validationItemIcon}>
                  {form.images.length > 0 ? <Check size={12} /> : <AlertCircle size={12} />}
                </span>
                <span className={styles.validationItemBody}>
                  <span className={styles.validationItemTitle}>Promo image</span>
                  <span className={styles.validationItemSub}>
                    {form.images.length > 0
                      ? `${form.images.length} image${form.images.length === 1 ? '' : 's'} ready · first is the deal-card hero.`
                      : 'Add at least one image — the first is used as the deal-card hero.'}
                  </span>
                </span>
              </li>
              <li
                className={`${styles.validationItem} ${
                  validityValid ? styles.validationItemOk : styles.validationItemWarn
                }`}
              >
                <span className={styles.validationItemIcon}>
                  {validityValid ? <Check size={12} /> : <AlertCircle size={12} />}
                </span>
                <span className={styles.validationItemBody}>
                  <span className={styles.validationItemTitle}>Active window</span>
                  <span className={styles.validationItemSub}>
                    {validityValid
                      ? `Live ${formatDate(form.startsAt)} → ${formatDate(form.endsAt)}`
                      : 'Set a start date and an end date for the promo.'}
                  </span>
                </span>
              </li>
              <li
                className={`${styles.validationItem} ${
                  totalRulesCount > 0 ? styles.validationItemOk : styles.validationItemNeutral
                }`}
              >
                <span className={styles.validationItemIcon}>
                  {totalRulesCount > 0 ? <Check size={12} /> : <ListChecks size={12} />}
                </span>
                <span className={styles.validationItemBody}>
                  <span className={styles.validationItemTitle}>Rules</span>
                  <span className={styles.validationItemSub}>
                    {totalRulesCount > 0
                      ? `${totalRulesCount} rule${totalRulesCount === 1 ? '' : 's'} configured (${form.notes.length} conditions · ${form.includes.length} include · ${form.excludes.length} exclude).`
                      : 'Optional. Add include / exclude substrings for stricter receipt matching.'}
                  </span>
                </span>
              </li>
            </ul>
          </Section>

          {/* 4. Validity — full-width row */}
          <Section
            className={styles.spanTwo}
            icon={<Calendar size={16} />}
            title="Validity"
            description="Set when this promo is active and its status."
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
              <div className={styles.col}>
                <Select
                  label="Status"
                  fullWidth
                  options={statusOptions}
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as PromoStatus }))}
                />
              </div>
            </div>
            <div className={styles.inlineNotice}>
              <Check size={14} />
              <span>Only active promotions appear in the public deals list.</span>
            </div>
          </Section>

          {/* 5. Rules (tabbed: Conditions / Include / Exclude) — full-width row */}
          <Section
            className={styles.spanTwo}
            icon={<ListChecks size={16} />}
            title="Rules"
            description="Set conditions and receipt rules."
          >
            <div className={styles.tabsBar} role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={rulesTab === 'conditions'}
                className={`${styles.tab} ${rulesTab === 'conditions' ? styles.tabActive : ''}`}
                onClick={() => setRulesTab('conditions')}
              >
                Conditions
                <span className={styles.tabCount}>{form.notes.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={rulesTab === 'include'}
                className={`${styles.tab} ${rulesTab === 'include' ? styles.tabActive : ''}`}
                onClick={() => setRulesTab('include')}
              >
                Include Rules
                <span className={styles.tabCount}>{form.includes.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={rulesTab === 'exclude'}
                className={`${styles.tab} ${rulesTab === 'exclude' ? styles.tabActive : ''}`}
                onClick={() => setRulesTab('exclude')}
              >
                Exclude Rules
                <span className={styles.tabCount}>{form.excludes.length}</span>
              </button>
            </div>

            {rulesTab === 'conditions' ? (
              <ChipListEditor
                value={form.notes}
                onChange={(next) => setForm((f) => ({ ...f, notes: next }))}
                placeholder="e.g. Limit 1 per customer per day"
              />
            ) : null}
            {rulesTab === 'include' ? (
              <ChipListEditor
                value={form.includes}
                onChange={(next) => setForm((f) => ({ ...f, includes: next }))}
                placeholder="e.g. tall, regular"
              />
            ) : null}
            {rulesTab === 'exclude' ? (
              <ChipListEditor
                value={form.excludes}
                onChange={(next) => setForm((f) => ({ ...f, excludes: next }))}
                placeholder="e.g. decaf, iced"
              />
            ) : null}
            {errors.notes ? (
              <p className={styles.errorText}>{errors.notes}</p>
            ) : (
              <p className={styles.hint}>
                <AlertCircle size={12} style={{ color: '#7c3aed' }} />
                {rulesTab === 'conditions'
                  ? 'Free-text rules shown on the product detail. Type a line and press Enter to add it.'
                  : rulesTab === 'include'
                    ? 'Substrings that must appear on the receipt for the promo to count.'
                    : 'Substrings that disqualify a receipt from earning the promo.'}
              </p>
            )}
          </Section>

          {/* 6. Advanced (collapsed) — full-width row at the bottom of the 2-col grid */}
          <Section
            className={styles.spanTwo}
            icon={<Receipt size={16} />}
            title="Advanced settings"
            description="Receipt matching and validation options."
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
                    <AlertCircle size={12} style={{ color: '#7c3aed' }} />
                    Admin-curated name synonyms used for fuzzy receipt matching.
                  </p>
                </div>
              </div>
            ) : null}
          </Section>
        </div>

        {/* ---------- Right column: Promo Summary panel ---------- */}
        <div className={styles.summaryColumn}>
          <div className={styles.summaryCard}>
            <div className={styles.summaryHeader}>
              <div className={styles.summaryProductThumb}>
                {productThumbnail ? (
                  <img src={productThumbnail} alt={productName} />
                ) : (
                  <span>{(productName || '?').charAt(0).toUpperCase()}</span>
                )}
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <h3 className={styles.summaryProductName} title={productName}>
                  {productName}
                </h3>
                {linkedProductDetails?.upc ? (
                  <div className={styles.summaryProductMeta}>
                    {linkedProductDetails.upc}
                    {productCategory ? ` · ${productCategory}` : ''}
                  </div>
                ) : productCategory ? (
                  <div className={styles.summaryProductMeta}>{productCategory}</div>
                ) : null}
              </div>
            </div>

            <div className={styles.summaryDivider} />

            <div className={styles.summaryRows}>
              <div className={styles.summaryRow}>
                <div className={styles.summaryRowIcon}>
                  <Coins size={14} />
                </div>
                <div className={styles.summaryRowBody}>
                  <p className={styles.summaryRowLabel}>Reward</p>
                  <p className={styles.summaryRowValue}>
                    {rewardValid ? `${coinN} coins per claim` : '—'}
                  </p>
                  {rewardValid ? (
                    <p className={styles.summaryRowSub}>
                      Up to {claimsN.toLocaleString()} claim{claimsN === 1 ? '' : 's'} ·{' '}
                      {totalCoins.toLocaleString()} total coins
                    </p>
                  ) : null}
                </div>
              </div>

              <div className={styles.summaryRow}>
                <div className={styles.summaryRowIcon}>
                  <Wallet size={14} />
                </div>
                <div className={styles.summaryRowBody}>
                  <p className={styles.summaryRowLabel}>Spend threshold</p>
                  <p className={styles.summaryRowValue}>
                    {rewardValid ? `$${spendN.toFixed(2)}` : '—'}
                  </p>
                  <p className={styles.summaryRowSub}>
                    Minimum purchase required per claim
                  </p>
                </div>
              </div>

              <div className={styles.summaryRow}>
                <div className={styles.summaryRowIcon}>
                  <Calendar size={14} />
                </div>
                <div className={styles.summaryRowBody}>
                  <p className={styles.summaryRowLabel}>Active period</p>
                  <p className={styles.summaryRowValue}>
                    {form.startsAt || form.endsAt
                      ? `${formatDate(form.startsAt)} → ${formatDate(form.endsAt)}`
                      : '—'}
                  </p>
                </div>
              </div>

              <div className={styles.summaryRow}>
                <div className={styles.summaryRowIcon}>
                  <ListChecks size={14} />
                </div>
                <div className={styles.summaryRowBody}>
                  <p className={styles.summaryRowLabel}>Status</p>
                  <span
                    className={`${styles.summaryStatus} ${
                      promoStatusActive ? '' : styles.summaryStatusInactive
                    }`}
                  >
                    <span className={styles.summaryStatusDot} />
                    {form.status.charAt(0).toUpperCase() + form.status.slice(1)}
                  </span>
                  <p className={styles.summaryRowSub}>
                    {totalRulesCount > 0
                      ? `${totalRulesCount} rule${totalRulesCount === 1 ? '' : 's'} configured`
                      : 'No rules configured yet'}
                  </p>
                </div>
              </div>
            </div>

            <div className={styles.summaryTip}>
              <Lightbulb size={14} />
              <span>
                Ensure the product name appears on the receipt exactly as
                configured for accurate matching.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const CreatePromoProduct: React.FC = () => <StatusScreen mode="create" />;
export const EditPromoProduct: React.FC = () => <StatusScreen mode="edit" />;

export default CreatePromoProduct;
