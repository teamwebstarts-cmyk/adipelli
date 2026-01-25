import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { campaignService } from '../../services/campaign';
import { categoryService } from '../../services/category';
import type { IAdCampaign } from '@adipeli/shared-types/src/adCampaign';
import { AUDIENCE } from '@adipeli/shared-types/src/adCampaign';
import toast from 'react-hot-toast';
import styles from './CreateCampaign.module.css';
import { session } from '../../services/sessionManager';
import { uploadService } from '../../services/upload';

// Shared Components
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { SearchableSelect } from '../../components/common/SearchableSelect/SearchableSelect';
import { ImageUpload } from '../../components/common/ImageUpload/ImageUpload';
import { X, Check, Loader2 } from 'lucide-react';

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

const CAMPAIGN_STEPS = ['Details', 'Targeting', 'Creative', 'Preview'];

const CreateCampaign: React.FC = () => {
    const navigate = useNavigate();
    const { id } = useParams<{ id: string }>();
    const isEdit = !!id;

    // Track selected file locally
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [availableCategories, setAvailableCategories] = useState<{ value: string, label: string }[]>([]);

    const [form, setForm] = useState<Partial<IAdCampaign> & { conversionUrl?: string }>({
        name: '',
        budget: 0,
        target: { audience: [] as any, regions: [], categories: [], storeTypes: [] },
        creatives: [],
        conversionUrl: '',
        startAt: undefined,
        endAt: undefined,
    });
    const [loading, setLoading] = useState(false);

    // Wizard State
    const [currentStep, setCurrentStep] = useState(0);
    const [errors, setErrors] = useState<Record<string, string>>({});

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
            if (data) {
                setForm(data);
            }
        } catch (error) {
            toast.error('Failed to load campaign details');
            navigate('/campaign/list');
        } finally {
            setLoading(false);
        }
    };

    const loadCategories = async () => {
        try {
            const categories = await categoryService.find();
            if (Array.isArray(categories)) {
                setAvailableCategories(categories.map((c: any) => ({ value: c.name, label: c.name.replace(/_/g, ' ') })));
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
        if (!name) return;

        if (name.includes('.')) {
            const [parent, child] = name.split('.');
            setForm((prev: any) => ({
                ...prev,
                [parent]: {
                    ...prev[parent],
                    [child]: value
                }
            }));
        } else {
            setForm((prev: Partial<IAdCampaign>) => ({ ...prev, [name]: value }));
        }
        // Clear error for field when changed
        if (errors[name]) {
            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[name];
                return newErrors;
            });
        }
    };

    const handleImageChange = (file: File | null, previewUrl: string | null) => {
        setSelectedFile(file);
        // If we are clearing, we should also clear the creatives array so it shows empty
        if (!file && !previewUrl) {
            // careful not to wipe out existing *uploaded* image if we just cancelled a new selection
            // BUT logic for ImageUpload usually means if I click remove, I want no image.
            setForm(prev => ({ ...prev, creatives: [] }));
        }
        if (errors.image) {
            setErrors(prev => {
                const newErr = { ...prev };
                delete newErr.image;
                return newErr;
            });
        }
    };

    const handleCategoryAdd = (category: string) => {
        if (!category) return;
        setForm(prev => {
            const current = prev.target?.categories || [];
            if (current.includes(category)) return prev;
            const updated = [...current, category];
            if (errors['target.categories'] && updated.length > 0) {
                setErrors(e => { const n = { ...e }; delete n['target.categories']; return n; });
            }
            return {
                ...prev,
                target: { ...prev.target!, categories: updated }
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

    const handleRegionAdd = (region: string) => {
        if (!region) return;
        setForm(prev => {
            const current = prev.target?.regions || [];
            if (current.includes(region)) return prev;
            const updated = [...current, region];
            if (errors['target.regions'] && updated.length > 0) {
                setErrors(e => { const n = { ...e }; delete n['target.regions']; return n; });
            }
            return {
                ...prev,
                target: { ...prev.target!, regions: updated }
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
            const updated = [...current, audience];
            if (errors['target.audience'] && updated.length > 0) {
                setErrors(e => { const n = { ...e }; delete n['target.audience']; return n; });
            }
            return {
                ...prev,
                target: { ...prev.target!, audience: updated as any }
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

    const validateStep = (step: number) => {
        const newErrors: Record<string, string> = {};

        if (step === 0) { // Details
            if (!form.name?.trim()) newErrors.name = 'Campaign Name is required';
            if (form.conversionUrl && !/^https?:\/\/.+/.test(form.conversionUrl)) {
                newErrors.conversionUrl = 'Must be a valid URL (starting with http:// or https://)';
            }
            if (!form.budget || Number(form.budget) <= 0) newErrors.budget = 'Budget must be greater than 0';
            if (!form.startAt) newErrors.startAt = 'Start Date is required';
            if (!form.endAt) newErrors.endAt = 'End Date is required';

            if (form.startAt && form.endAt) {
                const start = new Date(form.startAt).getTime();
                const end = new Date(form.endAt).getTime();
                if (end <= start) {
                    newErrors.endAt = 'End Date must be after Start Date';
                }
            }
        } else if (step === 1) { // Targeting
            if (!form.target?.audience || form.target.audience.length === 0) newErrors['target.audience'] = 'Target Audience is required';
            if (!form.target?.categories || form.target.categories.length === 0) newErrors['target.categories'] = 'At least one Category is required';
            if (!form.target?.regions || form.target.regions.length === 0) newErrors['target.regions'] = 'At least one Region is required';
        } else if (step === 2) { // Creative
            // Ensure either we have a selected local file OR we have an existing remote file
            if ((!form.creatives || form.creatives.length === 0) && !selectedFile) {
                newErrors.image = 'Campaign Creative Image is required';
            }
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleNext = () => {
        if (validateStep(currentStep)) {
            setCurrentStep(prev => Math.min(prev + 1, CAMPAIGN_STEPS.length - 1));
            window.scrollTo(0, 0);
        } else {
            toast.error("Please fix the errors before proceeding");
        }
    };

    const handleBack = () => {
        setCurrentStep(prev => Math.max(prev - 1, 0));
        window.scrollTo(0, 0);
    };

    const handleSubmit = async () => {
        // Final validation just in case A user might bypass steps if logic was different, but here we enforce linear.
        // But verifying last step validity is good practice.
        // Actually, we should validate ALL steps to be safe, but validating current step (Preview/Review) is trivial.

        try {
            setLoading(true);
            const currentUser = session.getUser();
            if (!currentUser?._id) {
                toast.error('User session invalid. Please login again.');
                return;
            }

            let updatedForm: Partial<IAdCampaign<string>> & { creatorId?: string; conversionUrl?: string } = {
                ...form,
                creatorId: currentUser._id,
                budget: Number(form.budget),
                startAt: form.startAt ? form.startAt : undefined,
                endAt: form.endAt ? form.endAt : undefined,
                status: (isEdit ? form.status : 'pending_approval') as any,
            };

            // Remove empty strings from arrays
            if (updatedForm.target) {
                updatedForm.target.categories = updatedForm.target.categories?.filter(Boolean) || [];
                updatedForm.target.regions = updatedForm.target.regions?.filter(Boolean) || [];
            }

            // Upload image if selected
            if (selectedFile) {
                try {
                    const uploadRes = await uploadService.uploadFile(selectedFile);
                    updatedForm.creatives = [uploadRes.url];
                } catch (err) {
                    console.error("Upload failed", err);
                    toast.error('Failed to upload image');
                    setLoading(false);
                    return;
                }
            }

            if (isEdit && id) {
                await campaignService.update(id, updatedForm);
                toast.success('Campaign updated');
            } else {
                await campaignService.create(updatedForm);
                toast.success('Campaign created');
            }
            navigate('/campaign/list');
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

    const renderStepContent = () => {
        switch (currentStep) {
            case 0: // Details
                return (
                    <div className={styles.formSection}>
                        <div className={styles.row}>
                            <div className={styles.col}>
                                <Input
                                    label="Campaign Name *"
                                    name="name"
                                    value={form.name}
                                    onChange={handleChange}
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
                        </div>
                        <div className={styles.row}>
                            <div className={styles.col}>
                                <Input
                                    type="date"
                                    label="Start Date *"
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
                                    label="End Date *"
                                    name="endAt"
                                    value={form.endAt ? new Date(form.endAt).toISOString().split('T')[0] : ''}
                                    onChange={handleChange}
                                    fullWidth
                                    error={errors.endAt}
                                />
                            </div>
                        </div>
                    </div>
                );
            case 1: // Targeting
                return (
                    <div className={styles.formSection}>
                        <div className={styles.row}>
                            <div className={styles.col}>
                                <SearchableSelect
                                    label="Target Audience *"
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
                        <div className={styles.row}>
                            <div className={styles.col}>
                                <SearchableSelect
                                    label="Target Categories *"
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
                                <SearchableSelect
                                    label="Target Regions *"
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
                    </div>
                );
            case 2: // Creative
                return (
                    <div className={styles.formSection}>
                        <div className={styles.fullWidthSection}>
                            <label className={styles.fieldLabel}>Campaign Creative (Image) <span style={{ color: '#ef4444' }}>*</span></label>
                            <div className={styles.imageUploadWrapper}>
                                <ImageUpload
                                    value={form.creatives?.[0]}
                                    onChange={handleImageChange}
                                    error={errors.image}
                                />
                            </div>
                            <p className={styles.hint}>* Image will be uploaded when you save the campaign.</p>
                        </div>
                    </div>
                );
            case 3: // Preview
                return (
                    <div className={styles.previewSection}>
                        <h3>Campaign Summary</h3>

                        <div className={styles.previewRow}>
                            <strong>Name:</strong> <span>{form.name}</span>
                        </div>
                        <div className={styles.previewRow}>
                            <strong>Budget:</strong> <span>${form.budget}</span>
                        </div>
                        <div className={styles.previewRow}>
                            <strong>Duration:</strong> <span>{form.startAt ? new Date(form.startAt).toLocaleDateString() : '-'} to {form.endAt ? new Date(form.endAt).toLocaleDateString() : '-'}</span>
                        </div>
                        <div className={styles.previewRow}>
                            <strong>Conversion URL:</strong> <span>{form.conversionUrl || 'N/A'}</span>
                        </div>

                        <div className={styles.previewGroup}>
                            <strong>Audience:</strong>
                            <div className={styles.tags}>
                                {(form.target?.audience as any)?.map((a: string) => <span key={a} className={styles.tag}>{a}</span>)}
                            </div>
                        </div>

                        <div className={styles.previewGroup}>
                            <strong>Categories:</strong>
                            <div className={styles.tags}>
                                {form.target?.categories?.map((c: string) => <span key={c} className={styles.tag}>{c}</span>)}
                            </div>
                        </div>

                        <div className={styles.previewGroup}>
                            <strong>Regions:</strong>
                            <div className={styles.tags}>
                                {form.target?.regions?.map((r: string) => <span key={r} className={styles.tag}>{r}</span>)}
                            </div>
                        </div>

                        <div className={styles.previewGroup}>
                            <strong>Creative:</strong>
                            <div className={styles.previewImageContainer}>
                                {/* ImageUpload preview logic handles local files, but here we want to show what will be saved. 
                                    We should show the selected file or existing file content */}
                                {selectedFile ? (
                                    <img src={URL.createObjectURL(selectedFile)} alt="Preview" className={styles.previewImage} />
                                ) : form.creatives?.[0] ? (
                                    <img src={form.creatives[0]} alt="Preview" className={styles.previewImage} />
                                ) : (
                                    <span>No image selected</span>
                                )}
                            </div>
                        </div>
                    </div>
                );
            default:
                return null;
        }
    };

    return (
        <div className={styles.wrapper}>
            <div className={styles.headerWrapper}>
                <SectionHeader
                    title="Campaign Management"
                    breadcrumb={isEdit ? 'Edit Campaign' : 'Create Campaign'}
                />
            </div>

            {/* Stepper Header */}
            <div className={styles.stepperContainer}>
                {CAMPAIGN_STEPS.map((step, index) => (
                    <div key={step} className={`${styles.stepItem} ${index <= currentStep ? styles.stepActive : ''} ${index < currentStep ? styles.stepCompleted : ''}`}>
                        <div className={styles.stepCircle}>
                            {index < currentStep ? <Check size={16} /> : index + 1}
                        </div>
                        <div className={styles.stepLabel}>{step}</div>
                        {index < CAMPAIGN_STEPS.length - 1 && <div className={styles.stepLine} />}
                    </div>
                ))}
            </div>

            <div className={styles.container}>
                <Card noPadding className={styles.formCard}>
                    <div className={styles.formContent}>
                        {renderStepContent()}

                        <div className={styles.actions}>
                            {currentStep > 0 && (
                                <Button type="button" variant="ghost" onClick={handleBack} disabled={loading}>
                                    Back
                                </Button>
                            )}

                            {currentStep < CAMPAIGN_STEPS.length - 1 ? (
                                <Button type="button" variant="primary" onClick={handleNext}>
                                    Next
                                </Button>
                            ) : (
                                <Button
                                    type="button"
                                    variant="primary"
                                    onClick={handleSubmit}
                                    disabled={loading}
                                    icon={loading ? <Loader2 size={18} className="animate-spin" /> : undefined}
                                >
                                    {loading ? 'Saving...' : (isEdit ? 'Update Campaign' : 'Request Ad')}
                                </Button>
                            )}
                        </div>
                    </div>
                </Card>
            </div>
        </div>
    );
};

export default CreateCampaign;
