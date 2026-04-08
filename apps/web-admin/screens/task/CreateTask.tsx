import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Loader2, X } from 'lucide-react';
import type { ITask } from '@adipeli/shared-types/src/task';
import {
  TASK_BADGES,
  TASK_CATEGORIES,
  TASK_LEVELS,
  TASK_PROGRESS_METRICS,
  TASK_PROGRESS_WINDOWS,
  TASK_REWARD_TYPES,
  normalizeTaskReward,
  type TaskCategory,
  type TaskBadge,
  type TaskRewardType,
  type TaskProgressMetric,
  type TaskProgressWindow,
  type TaskLevel,
} from '@adipeli/shared-types/src/task';
import { taskService } from '../../services/task';
import { categoryService } from '../../services/category';
import { uploadService } from '../../services/upload';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { SearchableSelect } from '../../components/common/SearchableSelect/SearchableSelect';
import styles from './CreateTask.module.css';

type TaskForm = {
  heading: string;
  subHeading: string;
  reward: string;
  expiresAt: string;
  description: string;
  storeTypeTags: string[];
  inStoreOnly: boolean;
  image: string;
  category: TaskCategory | '';
  badge: TaskBadge | '' | 'none';
  receiptRequired: boolean;
  rewardType: TaskRewardType;
  rewardCashbackAmount: string;
  enableAutomation: boolean;
  automationMetric: TaskProgressMetric;
  automationTarget: string;
  automationWindow: TaskProgressWindow;
  automationRewardTier: TaskLevel;
  automationRepeatable: boolean;
};

const CreateTask: React.FC = () => {
  const navigate = useNavigate();
  const [storeCategoryOptions, setStoreCategoryOptions] = useState<{ value: string; label: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState<TaskForm>({
    heading: '',
    subHeading: '',
    reward: '',
    expiresAt: '',
    description: '',
    storeTypeTags: [],
    inStoreOnly: false,
    image: '',
    category: '',
    badge: 'none',
    receiptRequired: false,
    rewardType: 'non_cashback',
    rewardCashbackAmount: '',
    enableAutomation: false,
    automationMetric: 'receipt_count',
    automationTarget: '',
    automationWindow: 'daily_utc',
    automationRewardTier: 'bronze',
    automationRepeatable: false,
  });

  useEffect(() => {
    (async () => {
      try {
        const cats = await categoryService.find();
        const storeOnly = (cats || []).filter((c) => c.type === 'store');
        setStoreCategoryOptions(
          storeOnly.map((c) => ({
            value: c.name,
            label: c.name.replace(/_/g, ' '),
          }))
        );
      } catch (e) {
        console.warn('Failed to load categories', e);
      }
    })();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    if (name && errors[name]) {
      setErrors((prev) => {
        const n = { ...prev };
        delete n[name];
        return n;
      });
    }
  };

  const addStoreCategory = (name: string) => {
    if (!name) return;
    setForm((prev) => {
      if (prev.storeTypeTags.includes(name)) return prev;
      return { ...prev, storeTypeTags: [...prev.storeTypeTags, name] };
    });
  };

  const removeStoreCategory = (name: string) => {
    setForm((prev) => ({
      ...prev,
      storeTypeTags: prev.storeTypeTags.filter((x) => x !== name),
    }));
  };

  const onImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setUploadingImage(true);
      const { url } = await uploadService.uploadFile(file);
      setForm((prev) => ({ ...prev, image: url }));
      toast.success('Image uploaded');
    } catch (err: unknown) {
      console.error(err);
      toast.error('Image upload failed');
    } finally {
      setUploadingImage(false);
    }
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.heading.trim()) e.heading = 'Heading is required';
    if (!form.reward.trim()) e.reward = 'Reward is required';
    if (!form.description.trim()) e.description = 'Description is required';
    if (!form.expiresAt) e.expiresAt = 'Expiry date is required';
    if (!form.category) e.category = 'Select a task type';
    if (form.rewardType === 'cashback') {
      const n = Number(form.rewardCashbackAmount);
      if (!Number.isFinite(n) || n <= 0) {
        e.rewardCashbackAmount = 'Cashback amount must be greater than 0';
      }
    }
    if (form.enableAutomation) {
      const t = Number(form.automationTarget);
      if (!Number.isFinite(t) || t <= 0) {
        e.automationTarget = 'Automation target must be greater than 0';
      }
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) {
      toast.error('Please fix the errors before submitting');
      return;
    }

    const payload: Partial<ITask> = {
      heading: form.heading.trim(),
      subHeading: form.subHeading.trim() || undefined,
      reward: normalizeTaskReward(form.reward),
      expiresAt: new Date(form.expiresAt).toISOString(),
      description: form.description.trim(),
      storeTypeTags: form.storeTypeTags,
      inStoreOnly: form.inStoreOnly,
      image: form.image.trim() || undefined,
      category: form.category as TaskCategory,
      badge: form.badge === 'none' || !form.badge ? undefined : (form.badge as TaskBadge),
      receiptRequired: form.receiptRequired,
      rewardType: form.rewardType,
      rewardCashbackAmount:
        form.rewardType === 'cashback'
          ? Math.round(Number(form.rewardCashbackAmount || 0) * 100) / 100
          : 0,
      automation: form.enableAutomation
        ? {
            metric: form.automationMetric,
            target: Number(form.automationTarget),
            window: form.automationWindow,
            rewardTier: form.automationRewardTier,
            repeatable: form.automationRepeatable,
          }
        : undefined,
    };

    try {
      setLoading(true);
      await taskService.create(payload);
      toast.success('Task created');
      navigate('/task/list');
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      toast.error(msg || 'Failed to create task');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.headerWrapper}>
        <SectionHeader title="Task Management" breadcrumb="Create Task" />
      </div>

      <div style={{ maxWidth: 1000, margin: '0 auto 12px', display: 'flex', justifyContent: 'flex-end' }}>
        <Button type="button" variant="outline" onClick={() => navigate('/task/list')}>
          View task list
        </Button>
      </div>

      <div className={styles.container}>
        <Card noPadding className={styles.formCard}>
          <div className={styles.formContent}>
            <div className={styles.formSection}>
              <div className={styles.row}>
                <div className={styles.col}>
                  <label className={styles.fieldLabel}>
                    Task type <span style={{ color: '#b91c1c' }}>*</span>
                  </label>
                  <select
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                    className={styles.select}
                  >
                    <option value="">Select type…</option>
                    {TASK_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c.charAt(0).toUpperCase() + c.slice(1)}
                      </option>
                    ))}
                  </select>
                  {errors.category && <p className={styles.hint} style={{ color: '#b91c1c' }}>{errors.category}</p>}
                </div>
              </div>

              <div className={styles.ruleBlock}>
                <h4 className={styles.ruleHeading}>Reward payout</h4>
                <div className={styles.row}>
                  <div className={styles.col}>
                    <label className={styles.fieldLabel}>Reward type</label>
                    <select name="rewardType" value={form.rewardType} onChange={handleChange} className={styles.select}>
                      {TASK_REWARD_TYPES.map((r) => (
                        <option key={r} value={r}>
                          {r === 'cashback' ? 'Cashback' : 'Non-cashback'}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className={styles.col}>
                    <Input
                      label="Cashback amount ($)"
                      name="rewardCashbackAmount"
                      value={form.rewardCashbackAmount}
                      onChange={handleChange}
                      placeholder="e.g. 3"
                      fullWidth
                      error={errors.rewardCashbackAmount}
                    />
                  </div>
                </div>
              </div>

              <div className={styles.ruleBlock}>
                <h4 className={styles.ruleHeading}>Automation rule (explicit tracking)</h4>
                <label className={styles.checkRow}>
                  <input
                    type="checkbox"
                    name="enableAutomation"
                    checked={form.enableAutomation}
                    onChange={handleChange}
                  />
                  <span>Enable automation for this task</span>
                </label>
                {form.enableAutomation ? (
                  <>
                    <div className={styles.row}>
                      <div className={styles.col}>
                        <label className={styles.fieldLabel}>Metric</label>
                        <select
                          name="automationMetric"
                          value={form.automationMetric}
                          onChange={handleChange}
                          className={styles.select}
                        >
                          {TASK_PROGRESS_METRICS.map((m) => (
                            <option key={m} value={m}>
                              {m}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className={styles.col}>
                        <Input
                          label="Target"
                          name="automationTarget"
                          value={form.automationTarget}
                          onChange={handleChange}
                          placeholder="e.g. 10"
                          fullWidth
                          error={errors.automationTarget}
                        />
                      </div>
                    </div>
                    <div className={styles.row}>
                      <div className={styles.col}>
                        <label className={styles.fieldLabel}>Window</label>
                        <select
                          name="automationWindow"
                          value={form.automationWindow}
                          onChange={handleChange}
                          className={styles.select}
                        >
                          {TASK_PROGRESS_WINDOWS.map((w) => (
                            <option key={w} value={w}>
                              {w}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className={styles.col}>
                        <label className={styles.fieldLabel}>Reward tier</label>
                        <select
                          name="automationRewardTier"
                          value={form.automationRewardTier}
                          onChange={handleChange}
                          className={styles.select}
                        >
                          {TASK_LEVELS.map((lv) => (
                            <option key={lv} value={lv}>
                              {lv}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <label className={styles.checkRow}>
                      <input
                        type="checkbox"
                        name="automationRepeatable"
                        checked={form.automationRepeatable}
                        onChange={handleChange}
                      />
                      <span>Repeatable per window</span>
                    </label>
                  </>
                ) : null}
              </div>

              <div className={styles.row}>
                <div className={styles.col}>
                  <Input
                    label="Heading *"
                    name="heading"
                    value={form.heading}
                    onChange={handleChange}
                    placeholder="e.g. 7-Day Coffee Streak"
                    fullWidth
                    error={errors.heading}
                  />
                </div>
                <div className={styles.col}>
                  <Input
                    label="Sub-heading"
                    name="subHeading"
                    value={form.subHeading}
                    onChange={handleChange}
                    placeholder="Short summary shown on the card"
                    fullWidth
                  />
                </div>
              </div>

              <div className={styles.row}>
                <div className={styles.col}>
                  <Input
                    label="Reward *"
                    name="reward"
                    value={form.reward}
                    onChange={handleChange}
                    placeholder="e.g. Free coffee, $5 off, or $1.50"
                    fullWidth
                    error={errors.reward}
                  />
                  <p className={styles.hint}>
                    For cash rewards, use a dollar amount with <strong>$</strong> (e.g. <code>$5</code> or <code>$1.50</code>).
                    If you enter only a number like <code>5</code>, we will save it as <code>$5</code>.
                  </p>
                </div>
                <div className={styles.col}>
                  <Input
                    type="date"
                    label="Expires *"
                    name="expiresAt"
                    value={form.expiresAt}
                    onChange={handleChange}
                    fullWidth
                    error={errors.expiresAt}
                  />
                </div>
              </div>

              <div className={styles.row}>
                <div className={styles.col}>
                  <label className={styles.fieldLabel}>Description *</label>
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    className={styles.textarea}
                    rows={5}
                    placeholder="Full rules (e.g. receipt required, purchase rules)"
                  />
                  {errors.description && <p className={styles.hint} style={{ color: '#b91c1c' }}>{errors.description}</p>}
                </div>
              </div>

              <div className={styles.row}>
                <div className={styles.col}>
                  <label className={styles.fieldLabel}>Badge</label>
                  <select name="badge" value={form.badge} onChange={handleChange} className={styles.select}>
                    <option value="none">None</option>
                    {TASK_BADGES.map((b) => (
                      <option key={b} value={b}>
                        {b.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={styles.row}>
                <div className={styles.col}>
                  <label className={styles.checkRow}>
                    <input type="checkbox" name="inStoreOnly" checked={form.inStoreOnly} onChange={handleChange} />
                    <span>In-store only</span>
                  </label>
                </div>
                <div className={styles.col}>
                  <label className={styles.checkRow}>
                    <input type="checkbox" name="receiptRequired" checked={form.receiptRequired} onChange={handleChange} />
                    <span>Receipt required</span>
                  </label>
                </div>
              </div>

              <div className={styles.row}>
                <div className={styles.col}>
                  <SearchableSelect
                    label="Store categories (from category list)"
                    options={storeCategoryOptions}
                    value=""
                    onChange={addStoreCategory}
                    placeholder={storeCategoryOptions.length ? 'Select a store category to add' : 'No store categories found'}
                    showAllOption={false}
                  />
                  <div className={styles.chipsContainer}>
                    {form.storeTypeTags.map((name) => (
                      <div key={name} className={styles.chip}>
                        <span>{name.replace(/_/g, ' ')}</span>
                        <X size={14} onClick={() => removeStoreCategory(name)} className={styles.chipRemove} />
                      </div>
                    ))}
                  </div>
                  <p className={styles.hint}>Uses the same store categories as Store / product setup.</p>
                </div>
              </div>

              <div className={styles.row}>
                <div className={styles.col}>
                  <label className={styles.fieldLabel}>Task image</label>
                  <input type="file" accept="image/*" className={styles.fileInput} onChange={onImageFile} disabled={uploadingImage} />
                  {uploadingImage && <p className={styles.hint}>Uploading…</p>}
                  {form.image ? (
                    <>
                      <img src={form.image} alt="" className={styles.previewImg} />
                      <Button type="button" variant="ghost" onClick={() => setForm((p) => ({ ...p, image: '' }))}>
                        Remove image
                      </Button>
                    </>
                  ) : null}
                </div>
              </div>
            </div>

            <div className={styles.actions}>
              <Button type="button" variant="ghost" onClick={() => navigate(-1)} disabled={loading}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={handleSubmit}
                disabled={loading || uploadingImage}
                icon={loading ? <Loader2 size={18} className="animate-spin" /> : undefined}
              >
                {loading ? 'Creating…' : 'Create Task'}
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default CreateTask;
