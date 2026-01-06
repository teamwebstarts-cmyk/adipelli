import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { campaignService } from '../../services/campaign';
import { categoryService } from '../../services/category';
import type { IAdCampaign } from '@adipeli/shared-types/src/adCampaign';
import { AUDIENCE } from '@adipeli/shared-types/src/adCampaign';
import toast from 'react-hot-toast';
import styles from './CampaignForm.module.css';
import { mediaService } from '../../services/media';
import { session } from '../../services/sessionManager';
// Shared Components
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import SearchableSelect from '../../components/Input/SearchableSelect'; // Default export in web-warehouse
import ImageUpload from '../../components/Input/ImageUpload';
import { X } from 'lucide-react';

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

const CampaignForm: React.FC = () => {
    // ... hooks ...
    const navigate = useNavigate();
    const { id } = useParams<{ id: string }>();
    const isEdit = !!id;

    // Track selected file locally
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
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
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isEdit && id) {
            loadCampaign(id);
        }
        loadCategories();
    }, [id]);

    const loadCampaign = async (campaignId: string) => {
        try {
            setLoading(true);
            const data = await campaignService.getById(campaignId);
            setForm(data);
        } catch (error) {
            toast.error('Failed to load campaign details');
            navigate('/campaigns');
        } finally {
            setLoading(false);
        }
    };

    const loadCategories = async () => {
        try {
            const categories = await categoryService.getAll();
            if (Array.isArray(categories)) {
                setAvailableCategories(categories.map((c: any) => ({ value: c.name, label: c.name })));
            } else {
                console.warn('Categories response is not an array:', categories);
                setAvailableCategories([]);
            }
        } catch (error) {
            console.error('Failed to load categories', error);
            setAvailableCategories([]);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        if (!name) return; // Guard against missing name

        if (name.includes('.')) {
            const [parent, child] = name.split('.');
            setForm((prev: Partial<IAdCampaign>) => ({
                ...prev,
                [parent]: {
                    ...(prev as any)[parent],
                    [child]: value
                }
            }));
        } else {
            setForm((prev: Partial<IAdCampaign>) => ({ ...prev, [name]: value }));
        }
    };

    const handleImageChange = (file: File | null, previewUrl: string | null) => {
        setSelectedFile(file);
        // If file is null (removed), we should clear creatives/conversionUrl if they were storing the image.
        if (!file && !previewUrl) {
            setForm(prev => ({ ...prev, creatives: [] })); // Clear current image
        }
    };

    const handleCategoryAdd = (category: string) => {
        if (!category) return;
        setForm(prev => {
            const current = prev.target?.categories || [];
            if (current.includes(category)) return prev;
            return {
                ...prev,
                target: { ...prev.target!, categories: [...current, category] }
            };
        });
    };

    const handleCategoryRemove = (category: string) => {
        setForm(prev => ({
            ...prev,
            target: {
                ...prev.target!,
                categories: (prev.target?.categories || []).filter(c => c !== category)
            }
        }));
    };

    const [errors, setErrors] = useState<Record<string, string>>({});

    const validateForm = () => {
        const newErrors: Record<string, string> = {};

        if (!form.name?.trim()) newErrors.name = 'Campaign Name is required';
        if (!form.budget || Number(form.budget) <= 0) newErrors.budget = 'Budget must be greater than 0';

        // URL is optional now, but valid if present
        if (form.conversionUrl && !/^https?:\/\/.+/.test(form.conversionUrl)) {
            newErrors.conversionUrl = 'Must be a valid URL (starting with http:// or https://)';
        }

        if (!form.startAt) newErrors.startAt = 'Start Date is required';
        if (!form.endAt) newErrors.endAt = 'End Date is required'; // Enforce End Date

        if (form.startAt && form.endAt) {
            const start = new Date(form.startAt).getTime();
            const end = new Date(form.endAt).getTime();
            if (end <= start) {
                newErrors.endAt = 'End Date must be after Start Date';
            }
        }

        if (!form.target?.audience || form.target.audience.length === 0) newErrors['target.audience'] = 'Target Audience is required';

        // Enforce at least one category and one region
        if (!form.target?.categories || form.target.categories.length === 0) {
            newErrors['target.categories'] = 'At least one Category is required';
        }

        if (!form.target?.regions || form.target.regions.length === 0) {
            newErrors['target.regions'] = 'At least one Region is required';
        }

        // Enforce Image
        if ((!form.creatives || form.creatives.length === 0) && !selectedFile) {
            newErrors.image = 'Campaign Creative Image is required';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleRegionAdd = (region: string) => {
        if (!region) return;
        setForm(prev => {
            const current = prev.target?.regions || [];
            if (current.includes(region)) return prev;
            return {
                ...prev,
                target: { ...prev.target!, regions: [...current, region] }
            };
        });
    };

    const handleRegionRemove = (region: string) => {
        setForm(prev => ({
            ...prev,
            target: {
                ...prev.target!,
                regions: (prev.target?.regions || []).filter(r => r !== region)
            }
        }));
    };

    const handleAudienceAdd = (audience: string) => {
        if (!audience) return;
        setForm(prev => {
            const current = (prev.target?.audience as unknown as string[]) || [];
            if (current.includes(audience)) return prev;
            return {
                ...prev,
                target: { ...prev.target!, audience: [...current, audience] as any }
            };
        });
    };

    const handleAudienceRemove = (audience: string) => {
        setForm(prev => ({
            ...prev,
            target: {
                ...prev.target!,
                audience: ((prev.target?.audience as unknown as string[]) || []).filter(a => a !== audience) as any
            }
        }));
    };



    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateForm()) {
            toast.error('Please fix the errors in the form');
            return;
        }

        try {
            setLoading(true);

            const currentUser = session.getUser();
            if (!currentUser?._id) {
                toast.error('User session invalid. Please login again.');
                return;
            }

            let updatedForm = {
                ...form,
                creatorId: currentUser._id, // Required by backend
                budget: Number(form.budget), // Ensure budget is a number
                startAt: form.startAt ? form.startAt : undefined,
                endAt: form.endAt ? form.endAt : undefined,
                status: 'pending_approval' as const,
            };

            // Remove empty strings from arrays
            if (updatedForm.target) {
                updatedForm.target.categories = updatedForm.target.categories?.filter(Boolean) || [];
                updatedForm.target.regions = updatedForm.target.regions?.filter(Boolean) || [];
            }

            // Upload image if selected
            if (selectedFile) {
                try {
                    const uploadRes = await mediaService.upload(selectedFile);
                    // Update form with new image URL
                    updatedForm.creatives = [uploadRes.url];
                } catch (err) {
                    toast.error('Failed to upload image');
                    setLoading(false);
                    return;
                }
            }

            if (isEdit && id) {
                await campaignService.update(id, updatedForm);
                toast.success('Campaign updated (Pending Approval)');
            } else {
                await campaignService.create(updatedForm);
                toast.success('Campaign created (Pending Approval)');
            }
            navigate('/campaigns');
        } catch (error: any) {
            console.error('Campaign save error:', error);
            const msg = error.response?.data?.message || error.message || 'Failed to save campaign';
            toast.error(msg);
        } finally {
            setLoading(false);
        }
    };

    if (loading && isEdit && !form._id) return <div className={styles.loading}>Loading...</div>;

    const audienceOptions = AUDIENCE.map(a => ({ value: a, label: a.charAt(0).toUpperCase() + a.slice(1) }));

    return (
        <div className={styles.wrapper}>
            <SectionHeader
                title="Campaign Management"
                breadcrumb={isEdit ? 'Edit Campaign' : 'Create Campaign'}
            />
            <div className={styles.container}>
                <Card noPadding className={styles.formCard}>
                    <form onSubmit={handleSubmit} className={styles.form} noValidate>
                        <div className={styles.formSection}>
                            {/* Row 1: Name and Conversion URL */}
                            <div className={styles.row}>
                                <div className={styles.col}>
                                    <Input
                                        label="Campaign Name"
                                        name="name"
                                        value={form.name}
                                        onChange={handleChange}
                                        required
                                        placeholder="e.g. Summer Sale 2024"
                                        fullWidth
                                        error={errors.name}
                                    />
                                </div>
                                <div className={styles.col}>
                                    <Input
                                        label="Conversion URL"
                                        name="conversionUrl"
                                        value={form.conversionUrl || ''}
                                        onChange={handleChange}
                                        placeholder="https://"
                                        fullWidth
                                        error={errors.conversionUrl}
                                    />
                                </div>
                            </div>

                            {/* Row 2: Budget and Audience */}
                            <div className={styles.row}>
                                <div className={styles.col}>
                                    <Input
                                        type="number"
                                        label="Budget"
                                        name="budget"
                                        value={form.budget}
                                        onChange={handleChange}
                                        fullWidth
                                        error={errors.budget}
                                    />
                                </div>
                                <div className={styles.col}>
                                    <label className={styles.fieldLabel}>Target Audience <span style={{ color: 'red' }}>*</span></label>
                                    <SearchableSelect
                                        options={audienceOptions}
                                        value=""
                                        onChange={handleAudienceAdd}
                                        placeholder="Select audience"
                                        error={errors['target.audience']}
                                    />
                                    <div className={styles.chipsContainer}>
                                        {(form.target?.audience as any)?.map((aud: string) => (
                                            <div key={aud} className={styles.chip}>
                                                <span>{aud.charAt(0).toUpperCase() + aud.slice(1)}</span>
                                                <X size={14} onClick={() => handleAudienceRemove(aud)} className={styles.chipRemove} />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Row 3: Dates */}
                            <div className={styles.row}>
                                <div className={styles.col}>
                                    <Input
                                        type="date"
                                        label="Start Date"
                                        name="startAt"
                                        value={form.startAt ? new Date(form.startAt).toISOString().split('T')[0] : ''}
                                        onChange={handleChange}
                                        fullWidth
                                        error={errors.startAt}
                                    />
                                </div>
                                <div className={styles.col}>
                                    <Input
                                        type="date"
                                        label="End Date"
                                        name="endAt"
                                        value={form.endAt ? new Date(form.endAt).toISOString().split('T')[0] : ''}
                                        onChange={handleChange}
                                        fullWidth
                                        error={errors.endAt}
                                    />
                                </div>
                            </div>

                            {/* Row 4: Targeting (Categories & Regions) */}
                            <div className={styles.row}>
                                <div className={styles.col}>
                                    <label className={styles.fieldLabel}>Target Categories <span style={{ color: 'red' }}>*</span></label>
                                    <SearchableSelect
                                        options={availableCategories}
                                        value=""
                                        onChange={handleCategoryAdd}
                                        placeholder="Select categories to target"
                                        error={errors['target.categories']}
                                    />
                                    <div className={styles.chipsContainer}>
                                        {form.target?.categories?.map(cat => (
                                            <div key={cat} className={styles.chip}>
                                                <span>{cat}</span>
                                                <X size={14} onClick={() => handleCategoryRemove(cat)} className={styles.chipRemove} />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <div className={styles.col}>
                                    <label className={styles.fieldLabel}>Target Regions <span style={{ color: 'red' }}>*</span></label>
                                    <SearchableSelect
                                        options={REGIONS}
                                        value=""
                                        onChange={handleRegionAdd}
                                        placeholder="Select regions to target"
                                        allOptionLabel="All Regions"
                                        error={errors['target.regions']}
                                    />
                                    <div className={styles.chipsContainer}>
                                        {form.target?.regions?.map(region => (
                                            <div key={region} className={styles.chip}>
                                                <span>{region}</span>
                                                <X size={14} onClick={() => handleRegionRemove(region)} className={styles.chipRemove} />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Row 5: Image Upload (Full Width) */}
                            <div className={styles.fullWidthSection}>
                                <label className={styles.fieldLabel}>Campaign Creative (Image) <span style={{ color: 'red' }}>*</span></label>
                                <div className={styles.imageUploadWrapper}>
                                    <ImageUpload
                                        value={form.creatives?.[0] || ''}
                                        onChange={handleImageChange}
                                        error={errors.image}
                                    />
                                </div>
                                <p className={styles.hint}>* Image will be uploaded when you save the campaign.</p>
                            </div>
                        </div>

                        <div className={styles.actions}>
                            <Button type="button" variant="ghost" onClick={() => navigate('/campaigns')}>Cancel</Button>
                            <Button type="submit" variant="primary" disabled={loading}>
                                {loading ? 'Saving...' : 'Request Ad'}
                            </Button>
                        </div>
                    </form>
                </Card>
            </div>
        </div>
    );
};

export default CampaignForm;
