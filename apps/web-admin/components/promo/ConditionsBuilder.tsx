import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  type IPromoCondition,
  type IPromoConditionTemplate,
  type PromoConditionKind,
  type PromoCooldown,
  PROMO_CONDITION_KINDS,
  PROMO_CONDITION_TEMPLATES,
  PROMO_COOLDOWNS,
} from '@adipeli/shared-types/src/promoProduct';
import { Card } from '../common/Card';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { Button } from '../common/Button';
import { SearchableSelect } from '../common/SearchableSelect/SearchableSelect';
import { ConfirmationModal } from '../common/ConfirmationModal';
import styles from './ConditionsBuilder.module.css';

export interface ConditionsBuilderScopeOption {
  id: string;
  name: string;
}

export interface ConditionsBuilderScope {
  stores?: ConditionsBuilderScopeOption[];
  categories?: ConditionsBuilderScopeOption[];
  products?: ConditionsBuilderScopeOption[];
}

export interface ConditionsBuilderProps {
  /** Controlled list of conditions. */
  value: IPromoCondition[];
  /** Called whenever the user adds, removes, or edits a condition. */
  onChange: (next: IPromoCondition[]) => void;
  /** Optional pickers for store/category/product scope fields. */
  scopeOptions?: ConditionsBuilderScope;
  /** Disable the whole builder (read-only mode). */
  disabled?: boolean;
}

const BLANK_ROW_LABEL = '— Blank row —';

const KINDS_WITH_STORE: PromoConditionKind[] = [
  'spend_amount_at_store',
  'receipt_count_at_store',
  'make_visits',
];

function isStoreScopedKind(kind: PromoConditionKind): boolean {
  return KINDS_WITH_STORE.includes(kind);
}

function windowOptions() {
  return PROMO_COOLDOWNS.filter((c) => c !== 'none').map((c) => ({
    value: c,
    label: c.replace(/_utc|_lifetime/g, (m) => (m === '_utc' ? ' (UTC)' : '')),
  }));
}

function kindOptions() {
  return PROMO_CONDITION_KINDS.map((k) => ({
    value: k,
    label: k.replace(/_/g, ' '),
  }));
}

const ConditionsBuilder: React.FC<ConditionsBuilderProps> = ({
  value,
  onChange,
  scopeOptions,
  disabled,
}) => {
  const [pendingRemove, setPendingRemove] = useState<number | null>(null);

  const templateOptions = useMemo(() => {
    return [
      { value: BLANK_ROW_LABEL, label: BLANK_ROW_LABEL },
      ...PROMO_CONDITION_TEMPLATES.map((t: IPromoConditionTemplate) => ({
        value: t.id,
        label: t.label,
      })),
    ];
  }, []);

  const onTemplatePick = (id: string) => {
    if (!id || id === BLANK_ROW_LABEL) return;
    const tpl = PROMO_CONDITION_TEMPLATES.find((t) => t.id === id);
    if (!tpl) return;
    onChange([
      ...value,
      {
        // _id will be assigned by the backend at save time.
        kind: tpl.condition.kind,
        target: tpl.condition.target,
        window: tpl.condition.window,
        description: tpl.condition.description,
        ...(tpl.condition.storeId ? { storeId: tpl.condition.storeId } : {}),
        ...(tpl.condition.categoryName ? { categoryName: tpl.condition.categoryName } : {}),
        ...(tpl.condition.productId ? { productId: tpl.condition.productId } : {}),
      },
    ]);
  };

  const addBlank = () => {
    onChange([
      ...value,
      { kind: 'spend_amount_total', target: 1, window: 'lifetime', description: '' },
    ]);
  };

  const updateRow = (idx: number, patch: Partial<IPromoCondition>) => {
    onChange(value.map((c, i) => (i === idx ? { ...c, ...patch } : c)));
  };

  const removeRow = (idx: number) => {
    onChange(value.filter((_, i) => i !== idx));
    setPendingRemove(null);
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.toolbar}>
        <div style={{ minWidth: 240, maxWidth: 360 }}>
          <Select
            label="Insert template"
            fullWidth
            options={templateOptions}
            value=""
            onChange={(e) => onTemplatePick(e.target.value)}
            disabled={disabled}
          />
        </div>
        <Button
          variant="outline"
          icon={<Plus size={16} />}
          onClick={addBlank}
          disabled={disabled}
        >
          Add blank row
        </Button>
      </div>

      {value.length === 0 ? (
        <Card>
          <div className={styles.empty}>No conditions yet. Use a template or add a blank row.</div>
        </Card>
      ) : (
        <div className={styles.list}>
          {value.map((c, idx) => {
            const showStore = isStoreScopedKind(c.kind);
            const showCategory = c.kind === 'buy_from_category';
            const showProduct = c.kind === 'buy_specific_product';
            return (
              <Card key={idx} noPadding>
                <div className={styles.row}>
                  <div className={styles.rowHeader}>
                    <div className={styles.rowTitle}>Condition #{idx + 1}</div>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Trash2 size={14} />}
                      onClick={() => setPendingRemove(idx)}
                      disabled={disabled}
                    >
                      Remove
                    </Button>
                  </div>

                  <div className={styles.fieldRow}>
                    <div className={styles.field}>
                      <Select
                        label="Kind"
                        fullWidth
                        options={kindOptions()}
                        value={c.kind}
                        onChange={(e) =>
                          updateRow(idx, { kind: e.target.value as PromoConditionKind })
                        }
                        disabled={disabled}
                      />
                    </div>
                    <div className={styles.field}>
                      <Input
                        label="Target"
                        type="number"
                        min={0}
                        fullWidth
                        value={String(c.target ?? 0)}
                        onChange={(e) =>
                          updateRow(idx, { target: Number(e.target.value) || 0 })
                        }
                        disabled={disabled}
                      />
                    </div>
                    <div className={styles.field}>
                      <Select
                        label="Window"
                        fullWidth
                        options={windowOptions()}
                        value={c.window}
                        onChange={(e) =>
                          updateRow(idx, {
                            window: e.target.value as Exclude<PromoCooldown, 'none'>,
                          })
                        }
                        disabled={disabled}
                      />
                    </div>
                  </div>

                  {(showStore || showCategory || showProduct) && (
                    <div className={styles.fieldRow}>
                        {showStore ? (
                        <div className={styles.field}>
                          <SearchableSelect
                            label="Store"
                            value={c.storeId ?? ''}
                            onChange={(v: string) => updateRow(idx, { storeId: v || undefined })}
                            options={(scopeOptions?.stores ?? []).map((s) => ({
                              value: s.id,
                              label: s.name,
                            }))}
                            placeholder="Select a store…"
                            allOptionLabel="Any store"
                            showAllOption
                          />
                        </div>
                      ) : null}
                      {showCategory ? (
                        <div className={styles.field}>
                          <Input
                            label="Category name"
                            fullWidth
                            value={c.categoryName ?? ''}
                            onChange={(e) =>
                              updateRow(idx, { categoryName: e.target.value || undefined })
                            }
                            disabled={disabled}
                          />
                          {(scopeOptions?.categories ?? []).length > 0 ? (
                            <div className={styles.hint}>
                              Or pick from a known list:{' '}
                              <select
                                value=""
                                onChange={(e) => {
                                  const v = e.target.value;
                                  if (v) updateRow(idx, { categoryName: v });
                                }}
                                disabled={disabled}
                                className={styles.inlineSelect}
                              >
                                <option value="">Select…</option>
                                {(scopeOptions?.categories ?? []).map((cat) => (
                                  <option key={cat.id} value={cat.name}>
                                    {cat.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          ) : null}
                        </div>
                      ) : null}
                      {showProduct ? (
                        <div className={styles.field}>
                          <SearchableSelect
                            label="Specific product"
                            value={c.productId ?? ''}
                            onChange={(v: string) => updateRow(idx, { productId: v || undefined })}
                            options={(scopeOptions?.products ?? []).map((p) => ({
                              value: p.id,
                              label: p.name,
                            }))}
                            placeholder="Select a product…"
                            allOptionLabel="Any product"
                            showAllOption
                          />
                        </div>
                      ) : null}
                    </div>
                  )}

                  <div className={styles.field}>
                    <Input
                      label="Description"
                      fullWidth
                      value={c.description}
                      onChange={(e) => updateRow(idx, { description: e.target.value })}
                      placeholder="Admin-facing description"
                      disabled={disabled}
                    />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmationModal
        isOpen={pendingRemove != null}
        onClose={() => setPendingRemove(null)}
        onConfirm={() => pendingRemove != null && removeRow(pendingRemove)}
        title="Remove condition?"
        message="This condition will be removed from the promo. The change is saved when you click Save."
        confirmText="Remove"
        variant="danger"
      />
    </div>
  );
};

export default ConditionsBuilder;
