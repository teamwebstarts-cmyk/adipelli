import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { campaignService } from '../../services/campaign';
import { categoryService } from '../../services/category';
import { uploadService } from '../../services/upload';
import type { IAdCampaign } from '@adipeli/shared-types/src/adCampaign';
import { AUDIENCE } from '@adipeli/shared-types/src/adCampaign';
import { session } from '../../services/sessionManager';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { SearchableSelect } from '../../components/common/SearchableSelect/SearchableSelect';
import { X, Upload, Check, AlertCircle, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import styles from './CreateCampaign.module.css';

const REGIONS = [
    { value: 'North', label: 'North' },
    { value: 'South', label: 'South' },
    { value: 'East', label: 'East' },
    { value: 'West', label: 'West' },
    { value: 'Midwest', label: 'Midwest' },
    { value: 'Northeast', label: 'Northeast' },
    { value: 'Southeast', label: 'Southeast' },
    { value: 'Southwest', label: 'Southwest' },
    { value: 'NY', label: 'New York' },
    { value: 'CA', label: 'California' },
    { value: 'TX', label: 'Texas' }
];

const CreateCampaign: React.FC = () => {
    const navigate = useNavigate();
    const { id } = useParams<{ id: string }>();
    const isEdit = !!id;

    // Data State
    const [availableCategories, setAvailableCategories] = useState<{ value: string, label: string }[]>([]);
    const [form, setForm] = useState<Partial<IAdCampaign>>({
        name: '',
        budget: 0,
        target: { audience: [] as any, regions: [], categories: [], storeTypes: [] },
        creatives: [],
        conversionUrl: '',
        startAt: undefined,
        endAt: undefined,
    });

    // UI State
    const [loading, setLoading] = useState(false);
    const [pageLoading, setPageLoading] = useState(isEdit); // Show loading initially only if edit
    const [isUploading, setIsUploading] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    // Image Handling
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        loadInitialData();
    }, [id]);

    const loadInitialData = async () => {
        try {
            // Load Categories
            const categories = await categoryService.find();
            setAvailableCategories(categories.map((c: any) => ({ value: c.name, label: c.name })));

            // Load Campaign if Edit
            if (isEdit && id) {
                const data = await campaignService.getById(id);
                if (data) {
                    setForm(data);
                    if (data.creatives?.[0]) {
                        setImagePreview(data.creatives[0]);
                    }
                } else {
                    toast.error('Campaign not found');
                    navigate('/campaign/list');
                }
            }
        } catch (error) {
            console.error('Failed to load data', error);
            toast.error('Failed to load initial data');
        } finally {
            setPageLoading(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        if (!name) return;

        setForm(prev => ({ ...prev, [name]: value }));
        if (errors[name]) {
            setErrors(prev => { const n = { ...prev }; delete n[name]; return n; });
        }
    };

    const handleArrayAdd = (field: 'categories' | 'regions' | 'audience', value: string) => {
        if (!value) return;
        setForm(prev => {
            const target = prev.target || {};
            const current = (target[field] as string[]) || [];
            if (current.includes(value)) return prev;

            return {
                ...prev,
                target: { ...target, [field]: [...current, value] }
            };
        });
    };

    const handleArrayRemove = (field: 'categories' | 'regions' | 'audience', value: string) => {
        setForm(prev => {
            const target = prev.target || {};
            const current = (target[field] as string[]) || [];
            return {
                ...prev,
                target: { ...target, [field]: current.filter(v => v !== value) }
            };
        });
    };

    const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.[0]) {
            const file = e.target.files[0];
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
            setErrors(prev => { const n = { ...prev }; delete n.creatives; return n; });
        }
    };

    const handleRemoveImage = () => {
        setImageFile(null);
        setImagePreview(null);
        setForm(prev => ({ ...prev, creatives: [] }));
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const validate = () => {
        const newErrors: Record<string, string> = {};

        if (!form.name?.trim()) newErrors.name = 'Name is required';
        if (!form.budget || Number(form.budget) <= 0) newErrors.budget = 'Valid budget is required';
        if (!form.startAt) newErrors.startAt = 'Start Date is required';
        if (!form.endAt) newErrors.endAt = 'End Date is required';
        if (form.startAt && form.endAt && new Date(form.startAt) >= new Date(form.endAt)) {
            newErrors.endAt = 'End Date must be after Start Date';
        }

        if (!form.target?.audience?.length) newErrors.audience = 'Target Audience is required';
        if (!form.target?.categories?.length) newErrors.categories = 'Target Categories are required';
        if (!form.target?.regions?.length) newErrors.regions = 'Target Regions are required';

        if (!imagePreview && !imageFile && (!form.creatives || !form.creatives.length)) {
            newErrors.creatives = 'Campaign creative image is required';
        }

        if (form.conversionUrl && !/^https?:\/\/.+/.test(form.conversionUrl)) {
            newErrors.conversionUrl = 'Must be a valid URL (https://...)';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async () => {
        if (!validate()) {
            toast.error('Please fix validation errors');
            return;
        }

        setLoading(true);
        try {
            const currentUser = session.getUser();
            if (!currentUser?._id) throw new Error('Session invalid');

            let creatives = form.creatives || [];

            // Upload Image if new file selected
            if (imageFile) {
                setIsUploading(true);
                const uploadRes = await uploadService.uploadFile(imageFile);
                creatives = [uploadRes.url];
                setIsUploading(false);
            }

            const payload = {
                ...form,
                creatives,
                creatorId: currentUser._id,
                budget: Number(form.budget),
                status: isEdit ? form.status : 'pending_approval'
            };

            if (isEdit && id) {
                await campaignService.update(id, payload);
                toast.success('Campaign Updated');
            } else {
                await campaignService.create(payload);
                toast.success('Campaign Created');
            }
            navigate('/campaign/list');
        } catch (error: any) {
            console.error('Save failed', error);
            toast.error(error?.response?.data?.message || 'Failed to save campaign');
            setIsUploading(false);
        } finally {
            setLoading(false);
        }
    };

    if (pageLoading) {
        return <div className={styles.loadingWrapper}><Loader2 className="animate-spin" /> Loading...</div>;
    }

    const audienceOptions = AUDIENCE.map(a => ({ value: a, label: a.charAt(0).toUpperCase() + a.slice(1) }));

    return (
        <div className={styles.container}>
            <SectionHeader
                title="Ad Management"
                breadcrumb={isEdit ? "Edit Campaign" : "Create Campaign"}
            />

            <div className={styles.layout}>
                {/* Main Form */}
                <div className={styles.mainColumn}>
                    <Card title="Campaign Details">
                        <div className={styles.row}>
                            <Input
                                label="Campaign Name *"
                                name="name"
                                value={form.name}
                                onChange={handleChange}
                                error={errors.name}
                                fullWidth
                            />
                            <Input
                                label="Budget (Total) *"
                                name="budget"
                                type="number"
                                value={form.budget}
                                onChange={handleChange}
                                error={errors.budget}
                                fullWidth
                            />
                        </div>
                        <div className={styles.marginBottom}>
                            <Input
                                label="Conversion URL (Optional)"
                                name="conversionUrl"
                                value={form.conversionUrl}
                                onChange={handleChange}
                                placeholder="https://example.com/promo"
                                error={errors.conversionUrl}
                                fullWidth
                            />
                        </div>
                        <div className={styles.row}>
                            <Input
                                label="Start Date *"
                                name="startAt"
                                type="date"
                                value={form.startAt ? new Date(form.startAt).toISOString().split('T')[0] : ''}
                                onChange={handleChange}
                                error={errors.startAt}
                                fullWidth
                            />
                            <Input
                                label="End Date *"
                                name="endAt"
                                type="date"
                                value={form.endAt ? new Date(form.endAt).toISOString().split('T')[0] : ''}
                                onChange={handleChange}
                                error={errors.endAt}
                                fullWidth
                            />
                        </div>
                    </Card>

                    <Card title="Targeting">
                        <div className={styles.marginBottomLarge}>
                            <SearchableSelect
                                label="Audience *"
                                options={audienceOptions}
                                value=""
                                onChange={(val) => handleArrayAdd('audience', val)}
                                placeholder="Select Audience"
                                error={errors.audience}
                            />
                            <div className={styles.chipContainer}>
                                {(form.target?.audience as any)?.map((aud: string) => (
                                    <div key={aud} className={styles.chip}>
                                        <span>{aud.charAt(0).toUpperCase() + aud.slice(1)}</span>
                                        <X size={12} style={{ cursor: 'pointer' }} onClick={() => handleArrayRemove('audience', aud)} />
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className={styles.marginBottomLarge}>
                            <SearchableSelect
                                label="Target Categories *"
                                options={availableCategories}
                                value=""
                                onChange={(val) => handleArrayAdd('categories', val)}
                                placeholder="Add Categories"
                                error={errors.categories}
                            />
                            <div className={styles.chipContainer}>
                                {form.target?.categories?.map((cat: string) => (
                                    <div key={cat} className={styles.chip}>
                                        <span>{cat}</span>
                                        <X size={12} style={{ cursor: 'pointer' }} onClick={() => handleArrayRemove('categories', cat)} />
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div>
                            <SearchableSelect
                                label="Target Regions *"
                                options={REGIONS}
                                value=""
                                onChange={(val) => handleArrayAdd('regions', val)}
                                placeholder="Add Regions"
                                error={errors.regions}
                                allOptionLabel="All Regions"
                            />
                            <div className={styles.chipContainer}>
                                {form.target?.regions?.map((reg: string) => (
                                    <div key={reg} className={styles.chip}>
                                        <span>{reg}</span>
                                        <X size={12} style={{ cursor: 'pointer' }} onClick={() => handleArrayRemove('regions', reg)} />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </Card>
                </div>

                {/* Right Column / Sidebar */}
                <div className={styles.sidebarColumn}>
                    <Card title="Creative *">
                        <div
                            className={`${styles.imageUploadBox} ${errors.creatives ? styles.imageUploadError : ''}`}
                            onClick={() => !imagePreview && fileInputRef.current?.click()}
                        >
                            {imagePreview ? (
                                <div style={{ position: 'relative' }}>
                                    <img src={imagePreview} alt="Preview" style={{ maxWidth: '100%', borderRadius: '4px' }} />
                                    <button
                                        className={styles.removeImageBtn}
                                        onClick={(e) => { e.stopPropagation(); handleRemoveImage(); }}
                                    >
                                        <X size={14} />
                                    </button>
                                </div>
                            ) : (
                                <div className={styles.uploadPlaceholder}>
                                    <Upload size={24} style={{ marginBottom: '8px', opacity: 0.5 }} />
                                    <div style={{ fontSize: '14px' }}>Click to Upload Image</div>
                                </div>
                            )}
                            <input
                                type="file"
                                accept="image/*"
                                ref={fileInputRef}
                                style={{ display: 'none' }}
                                onChange={handleImageSelect}
                            />
                        </div>
                        {errors.creatives && <div className={styles.errorMessage}>{errors.creatives}</div>}
                    </Card>

                    <Card>
                        <div className={styles.actions}>
                            <Button
                                fullWidth
                                variant="primary"
                                onClick={handleSubmit}
                                disabled={loading}
                                icon={loading ? <Loader2 className="animate-spin" size={18} /> : <Check size={18} />}
                            >
                                {loading ? (isUploading ? 'Uploading...' : 'Saving...') : (isEdit ? 'Update Campaign' : 'Create Campaign')}
                            </Button>
                            <Button
                                fullWidth
                                variant="ghost"
                                onClick={() => navigate('/campaign/list')}
                                disabled={loading}
                            >
                                Cancel
                            </Button>
                        </div>
                    </Card>

                    {Object.keys(errors).length > 0 && (
                        <div className={styles.errorSummary}>
                            <AlertCircle size={16} color="#ef4444" style={{ marginTop: '2px' }} />
                            <div style={{ fontSize: '13px', color: '#b91c1c' }}>
                                Please fix the following errors:
                                <ul className={styles.errorList}>
                                    {Object.values(errors).map((e, i) => <li key={i}>{e}</li>)}
                                </ul>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CreateCampaign;
