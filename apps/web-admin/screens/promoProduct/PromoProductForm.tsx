import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Loader2 } from 'lucide-react';
import type {
  IPromoProduct,
  IPromoCondition,
  PromoStatus,
  PromoCooldown,
} from '@adipeli/shared-types/src/promoProduct';
import {
  PROMO_STATUSES,
  PROMO_COOLDOWNS,
} from '@adipeli/shared-types/src/promoProduct';
import { promoProductService } from '../../services/promoProduct';
import { productService } from '../../services/product';
import { storeService } from '../../services/store';
import { categoryService } from '../../services/category';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Select } from '../../components/common/Select';
import ConditionsBuilder, {
  type ConditionsBuilderScope,
  type ConditionsBuilderScopeOption,
} from '../../components/promo/ConditionsBuilder';

type Mode = 'create' | 'edit';

type FormState = {
  productId: string;
  title: string;
  description: string;
  heroImage: string;
  coinReward: string;
  maxClaims: string;
  spendThreshold: string;
  cooldownWindow: PromoCooldown;
  status: PromoStatus;
  startsAt: string;
  endsAt: string;
  conditions: IPromoCondition[];
  aliasMap: string;
  includes: string;
  excludes: string;
};

const blankCondition = (): IPromoCondition => ({
  kind: 'spend_amount_total',
  target: 0,
  window: 'lifetime',
  description: '',
});

const blankForm = (): FormState => ({
  productId: '',
  title: '',
  description: '',
  heroImage: '',
  coinReward: '10',
  maxClaims: '5',
  spendThreshold: '5',
  cooldownWindow: 'lifetime',
  status: 'active',
  startsAt: '',
  endsAt: '',
  conditions: [blankCondition()],
  aliasMap: '',
  includes: '',
  excludes: '',
});

const productToForm = (p: IPromoProduct): FormState => ({
  productId: String(p.productId),
  title: p.title,
  description: p.description ?? '',
  heroImage: p.heroImage ?? '',
  coinReward: String(p.coinReward),
  maxClaims: String(p.maxClaims),
  spendThreshold: String(p.spendThreshold),
  cooldownWindow: p.cooldownWindow,
  status: p.status,
  startsAt: p.startsAt ? new Date(p.startsAt).toISOString().slice(0, 10) : '',
  endsAt: p.endsAt ? new Date(p.endsAt).toISOString().slice(0, 10) : '',
  conditions: p.conditions?.length ? p.conditions.map((c) => ({ ...c })) : [blankCondition()],
  aliasMap: (p.aliasMap ?? []).join(', '),
  includes: (p.includes ?? []).join(', '),
  excludes: (p.excludes ?? []).join(', '),
});

const StatusScreen: React.FC<{ mode: Mode }> = ({ mode }) => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [form, setForm] = useState<FormState>(blankForm);
  const [loading, setLoading] = useState(mode === 'edit');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [products, setProducts] = useState<{ value: string; label: string }[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // productService.find accepts a query map; we don't filter on
        // isPromotional because admin may need to re-link a product.
        const list: any[] = (await productService.find({ limit: '100' } as any)) || [];
        if (cancelled) return;
        setProducts(
          list.map((p: any) => ({ value: String(p._id), label: `${p.name} (${p.upc ?? '—'})` }))
        );
      } catch {
        // Non-blocking; admin can still type a productId.
      } finally {
        if (!cancelled) setLoadingProducts(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Scope options for ConditionsBuilder (stores, categories, products).
  const [scope, setScope] = useState<ConditionsBuilderScope>({});
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const next: ConditionsBuilderScope = {};
      try {
        const stores: any[] = (await storeService.find({ limit: '200' } as any)) || [];
        if (!cancelled) {
          next.stores = stores
            .filter((s: any) => s?._id)
            .map((s: any): ConditionsBuilderScopeOption => ({ id: String(s._id), name: s.name || s._id }));
        }
      } catch {
        // non-blocking
      }
      try {
        const cats: any[] = (await categoryService.find({ limit: '200' } as any)) || [];
        if (!cancelled) {
          next.categories = cats
            .filter((c: any) => c?.name)
            .map((c: any): ConditionsBuilderScopeOption => ({ id: String(c._id ?? c.name), name: String(c.name) }));
        }
      } catch {
        // non-blocking
      }
      try {
        // Products — reuse the same list as the product picker.
        const prods: any[] = (await productService.find({ limit: '200' } as any)) || [];
        if (!cancelled) {
          next.products = prods
            .filter((p: any) => p?._id)
            .map((p: any): ConditionsBuilderScopeOption => ({ id: String(p._id), name: p.name || String(p._id) }));
        }
      } catch {
        // non-blocking
      }
      if (!cancelled) setScope(next);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (mode !== 'edit' || !id) return;
    let cancelled = false;
    (async () => {
      try {
        const row = await promoProductService.getById(id);
        if (!cancelled) setForm(productToForm(row));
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

  const updateConditions = (next: IPromoCondition[]) => {
    setForm((f) => ({ ...f, conditions: next }));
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
    if (form.conditions.some((c) => !c.description.trim())) {
      errs.conditions = 'Each condition needs a description';
    }
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const payload: Partial<IPromoProduct> = {
      productId: form.productId,
      title: form.title.trim(),
      description: form.description,
      heroImage: form.heroImage || undefined,
      coinReward: coin,
      maxClaims: max,
      spendThreshold: spend,
      cooldownWindow: form.cooldownWindow,
      status: form.status,
      startsAt: form.startsAt ? new Date(form.startsAt) : undefined,
      endsAt: form.endsAt ? new Date(form.endsAt) : undefined,
      conditions: form.conditions,
      aliasMap: form.aliasMap
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      includes: form.includes
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      excludes: form.excludes
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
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

  const productOptions = useMemo(
    () => [{ value: '', label: '— Select a product —' }, ...products],
    [products]
  );
  const cooldownOptions = PROMO_COOLDOWNS.map((c) => ({
    value: c,
    label: c.replace(/_utc|_none|_lifetime/g, (m) => (m === '_utc' ? ' (UTC)' : m === '_lifetime' ? '' : ' (none)')),
  }));
  const statusOptions = PROMO_STATUSES.map((s) => ({ value: s, label: s }));

  if (loading) {
    return (
      <div style={{ padding: 24 }}>
        <Loader2 className="animate-spin" />
      </div>
    );
  }

  return (
    <div style={{ padding: 24, maxWidth: 900, margin: '0 auto' }}>
      <SectionHeader
        title={mode === 'create' ? 'Create promo product' : 'Edit promo product'}
        breadcrumb="Promo management"
      />

      <Card>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div>
            <h3 style={{ marginBottom: 12 }}>1. Product</h3>
            <Select
              label="Linked product"
              fullWidth
              options={productOptions}
              value={form.productId}
              onChange={(e) => setForm((f) => ({ ...f, productId: e.target.value }))}
              error={errors.productId}
            />
            {loadingProducts ? <p style={{ fontSize: 12, color: '#6b7280' }}>Loading products…</p> : null}
          </div>

          <div>
            <h3 style={{ marginBottom: 12 }}>2. Basics</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <Input
                label="Title"
                fullWidth
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                error={errors.title}
              />
              <Input
                label="Description"
                fullWidth
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
              <Input
                label="Hero image URL"
                fullWidth
                value={form.heroImage}
                onChange={(e) => setForm((f) => ({ ...f, heroImage: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <h3 style={{ marginBottom: 12 }}>3. Rewards</h3>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Input
                label="Coins per claim"
                type="number"
                value={form.coinReward}
                onChange={(e) => setForm((f) => ({ ...f, coinReward: e.target.value }))}
                error={errors.coinReward}
              />
              <Input
                label="Max claims"
                type="number"
                value={form.maxClaims}
                onChange={(e) => setForm((f) => ({ ...f, maxClaims: e.target.value }))}
                error={errors.maxClaims}
              />
              <Input
                label="Spend threshold ($)"
                type="number"
                value={form.spendThreshold}
                onChange={(e) => setForm((f) => ({ ...f, spendThreshold: e.target.value }))}
                error={errors.spendThreshold}
              />
            </div>
          </div>

          <div>
            <h3 style={{ marginBottom: 12 }}>4. Cooldown</h3>
            <Select
              label="Cooldown window"
              fullWidth
              options={cooldownOptions}
              value={form.cooldownWindow}
              onChange={(e) => setForm((f) => ({ ...f, cooldownWindow: e.target.value as PromoCooldown }))}
            />
          </div>

          <div>
            <h3 style={{ marginBottom: 12 }}>5. Conditions</h3>
            <ConditionsBuilder
              value={form.conditions}
              onChange={updateConditions}
              scopeOptions={scope}
            />
            {errors.conditions ? (
              <p style={{ color: '#dc2626', fontSize: 12 }}>{errors.conditions}</p>
            ) : null}
          </div>

          <div>
            <h3 style={{ marginBottom: 12 }}>6. Validity</h3>
            <div style={{ display: 'flex', gap: 12 }}>
              <Input
                label="Starts at"
                type="date"
                value={form.startsAt}
                onChange={(e) => setForm((f) => ({ ...f, startsAt: e.target.value }))}
              />
              <Input
                label="Ends at"
                type="date"
                value={form.endsAt}
                onChange={(e) => setForm((f) => ({ ...f, endsAt: e.target.value }))}
              />
              <Select
                label="Status"
                options={statusOptions}
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as PromoStatus }))}
              />
            </div>
          </div>

          <div>
            <h3 style={{ marginBottom: 12 }}>7. Includes / Excludes / Aliases</h3>
            <Input
              label="Alias map (comma-separated names that match the receipt)"
              fullWidth
              value={form.aliasMap}
              onChange={(e) => setForm((f) => ({ ...f, aliasMap: e.target.value }))}
            />
            <Input
              label="Includes (comma-separated)"
              fullWidth
              value={form.includes}
              onChange={(e) => setForm((f) => ({ ...f, includes: e.target.value }))}
              style={{ marginTop: 8 }}
            />
            <Input
              label="Excludes (comma-separated)"
              fullWidth
              value={form.excludes}
              onChange={(e) => setForm((f) => ({ ...f, excludes: e.target.value }))}
              style={{ marginTop: 8 }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button variant="outline" onClick={() => navigate('/promo-product/list')}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="animate-spin" size={16} /> : null}
              {mode === 'create' ? 'Create promo' : 'Save changes'}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export const CreatePromoProduct: React.FC = () => <StatusScreen mode="create" />;
export const EditPromoProduct: React.FC = () => <StatusScreen mode="edit" />;

export default CreatePromoProduct;
