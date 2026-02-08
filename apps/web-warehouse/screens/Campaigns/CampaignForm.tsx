import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { campaignService } from '../../services/campaign';
import { categoryService } from '../../services/category';
import { storeService } from '../../services/store';
import type { IAdCampaign, IBannerConfig } from '@adipeli/shared-types/src/adCampaign';
import { AUDIENCE, type AdCampaignStatus } from '@adipeli/shared-types/src/adCampaign';
import toast from 'react-hot-toast';
import styles from './CampaignForm.module.css';
import { session } from '../../services/sessionManager';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import SearchableSelect from '../../components/Input/SearchableSelect';
import BannerEditor from '../../components/BannerEditor';
import BannerPreview from '../../components/BannerPreview';
import { BannerTemplateSelector } from '../../components/BannerTemplateSelector';
import type { BannerTemplate } from '../../components/common/BannerTemplatesConfig';
import { X } from 'lucide-react';

import { Country, State, City } from 'country-state-city';


const CAMPAIGN_STEPS = ['Details', 'Targeting', 'Banner Design', 'Preview'];

const CampaignForm: React.FC = () => {
    const navigate = useNavigate();
    // @ts-ignore
    const location = useLocation();
    const { id } = useParams<{ id: string }>();
    const isEdit = !!id;

    const [availableCategories, setAvailableCategories] = useState<{ value: string, label: string }[]>([]);
    const [storeCategories, setStoreCategories] = useState<{ value: string, label: string }[]>([]);

    // Location State
    const [selectedCountry, setSelectedCountry] = useState('');
    const [selectedState, setSelectedState] = useState('');
    const [selectedCity, setSelectedCity] = useState('');

    const countries = Country.getAllCountries().map((c) => ({ value: c.isoCode, label: c.name }));
    const states = selectedCountry ? State.getStatesOfCountry(selectedCountry).map((s) => ({ value: s.isoCode, label: s.name })) : [];
    const cities = selectedState ? City.getCitiesOfState(selectedCountry, selectedState).map((c) => ({ value: c.name, label: c.name })) : [];


    const [form, setForm] = useState<Partial<IAdCampaign>>({
        name: '',
        target: { audience: [] as any, regions: [], categories: [], productCategories: [], storeCategories: [], storeTypes: [] },
        creatives: [],
        conversionUrl: '',
        startAt: undefined,
        endAt: undefined,
        bannerConfig: {
            title: '',
            description: '',
            buttonText: 'Shop Now',
            // Default values required by type but not editable in UI
            alignment: 'left',
            backgroundColor: '#6366F1', // Matches new gradient theme
            titleColor: '#ffffff',
            descriptionColor: '#ffffff',
            buttonColor: '#ffffff',
            buttonTextColor: '#4F46E5'
        }
    });



    useEffect(() => {
        if (location.state?.template) {
             setForm(prev => ({ ...prev, bannerConfig: location.state.template }));
             toast.success('Template loaded');
        }
    }, [location.state]);
    const [loading, setLoading] = useState(false);
    
    // Wizard State
    const [currentStep, setCurrentStep] = useState(0);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [estimatedAudienceCount, setEstimatedAudienceCount] = useState<number | null>(null);

    // Estimate Audience Side Effect
    useEffect(() => {
        // Debounce calculation
        const timer = setTimeout(async () => {
            const hasAudience = form.target?.audience && form.target.audience.length > 0;
            const hasRegions = form.target?.regions && form.target.regions.length > 0;

            if (!hasAudience || !hasRegions) {
                setEstimatedAudienceCount(null);
                return;
            }
            
            try {
                const res = await campaignService.getEstimatedAudience({
                    audience: form.target?.audience || [],
                    regions: form.target?.regions || []
                });
                // res is now { owners: number, customers: number, total: number }
                // We store the whole object in state (cast to any or defining proper type for state would be better, but 'any' works for now as quick fix or update state type)
                setEstimatedAudienceCount(res as any);
            } catch (err) {
                console.error("Failed to fetch audience estimation", err);
            }
        }, 800);

        return () => clearTimeout(timer);
    }, [form.target?.audience, form.target?.regions]);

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
            setForm(prev => ({
                 ...data,
                 bannerConfig: data.bannerConfig || prev.bannerConfig,
                 target: {
                     ...data.target,
                     // Backfill categories if editing old campaign
                     productCategories: data.target?.productCategories || data.target?.categories || [],
                     storeCategories: data.target?.storeCategories || []
                 }
            }));
        } catch (error) {
            toast.error('Failed to load campaign details');
            navigate('/campaigns');
        } finally {
            setLoading(false);
        }
    };

    const loadCategories = async () => {
        try {
            // Load Product Categories
            const categories = await categoryService.getAll();
            if (Array.isArray(categories)) {
                setAvailableCategories(categories.map((c: any) => ({ value: c.name, label: c.name.replace(/_/g, ' ') })));
            } else {
                setAvailableCategories([]);
            }

            // Load Store Categories
            const { categories: sCats } = await storeService.getStoreCategories();
            if (Array.isArray(sCats)) {
                setStoreCategories(sCats.map((c: any) => ({ value: c, label: c })));
            } else {
                setStoreCategories([]);
            }

        } catch (error) {
            console.error('Failed to load categories', error);
            // setAvailableCategories([]); // Don't wipe both if one fails
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        if (!name) return;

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
        if (errors[name]) {
            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[name];
                return newErrors;
            });
        }
    };

    const handleBannerConfigChange = (newConfig: IBannerConfig) => {
        setForm(prev => ({ ...prev, bannerConfig: newConfig }));
    };

    const handleTemplateSelect = (template: BannerTemplate) => {
        setForm(prev => ({
            ...prev,
            bannerConfig: {
                ...prev.bannerConfig, // Keep existing text (or defaults)
                ...template.config,   // Overwrite styles (bg, colors, etc.)
                // Explicitly preserve text fields if they have value, else take from template or default
                 title: prev.bannerConfig?.title || template.config.title || '', 
                 description: prev.bannerConfig?.description || template.config.description || '',
                 
                 // Overwrite alignment as it matches design
                 alignment: template.config.alignment || 'left'
            } as IBannerConfig
        }));
        toast.success(`Selected ${template.name} template`);
    };

    const handleProductCategoryAdd = (category: string) => {
        if (!category) return;
        setForm(prev => {
            const current = prev.target?.productCategories || [];
            if (current.includes(category)) return prev;
            return {
                ...prev,
                target: { ...prev.target!, productCategories: [...current, category] }
            };
        });
        if (errors['target.productCategories']) setErrors(e => { const n = {...e}; delete n['target.productCategories']; return n; });
    };

    const handleProductCategoryRemove = (category: string) => {
        setForm(prev => ({
            ...prev,
            target: {
                ...prev.target!,
                productCategories: (prev.target?.productCategories || []).filter((c: string) => c !== category)
            }
        }));
    };

    const handleStoreCategoryAdd = (category: string) => {
        if (!category) return;
        setForm(prev => {
            const current = prev.target?.storeCategories || [];
            if (current.includes(category)) return prev;
            return {
                ...prev,
                target: { ...prev.target!, storeCategories: [...current, category] }
            };
        });
        if (errors['target.storeCategories']) setErrors(e => { const n = {...e}; delete n['target.storeCategories']; return n; });
    };

    const handleStoreCategoryRemove = (category: string) => {
        setForm(prev => ({
            ...prev,
            target: {
                ...prev.target!,
                storeCategories: (prev.target?.storeCategories || []).filter((c: string) => c !== category)
            }
        }));
    };


    const handleAddCustomLocation = () => {
         if (!selectedCountry) return;
         
         const countryName = Country.getCountryByCode(selectedCountry)?.name;
         const stateName = selectedState ? State.getStateByCodeAndCountry(selectedState, selectedCountry)?.name : null;
         
         const parts = [];
         if (selectedCity) parts.push(selectedCity);
         if (stateName) parts.push(stateName);
         if (countryName) parts.push(countryName);
         
         const regionString = parts.join(', ');
         
         if (regionString) {
            handleRegionAdd(regionString);
            // Reset lower levels for easier next selection
            setSelectedCity('');
         }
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
        if (errors['target.regions']) setErrors(e => { const n = {...e}; delete n['target.regions']; return n; });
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
        if (errors['target.audience']) setErrors(e => { const n = {...e}; delete n['target.audience']; return n; });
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
            if (!form.target?.regions || form.target.regions.length === 0) newErrors['target.regions'] = 'At least one Region is required';
            
            const hasProductCats = form.target?.productCategories && form.target.productCategories.length > 0;
            const hasStoreCats = form.target?.storeCategories && form.target.storeCategories.length > 0;
            
            if (!hasProductCats && !hasStoreCats) {
                 newErrors['target.productCategories'] = 'Select at least one Product OR Store Category';
            }
        } else if (step === 2) { // Banner Design
            if (!form.bannerConfig?.title?.trim()) {
                newErrors.title = 'Banner Title is required';
                toast.error('Banner Title is required');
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
            // toast.error("Please fix the errors before proceeding"); 
        }
    };

    const handleBack = () => {
        setCurrentStep(prev => Math.max(prev - 1, 0));
        window.scrollTo(0, 0);
    };

    const handleSubmit = async () => {
        if (!validateStep(0) || !validateStep(1) || !validateStep(2)) {
             toast.error('Please fix the errors in previous steps');
             return;
        }

        try {
            setLoading(true);
            const currentUser = session.getUser();
            if (!currentUser?._id) {
                toast.error('User session invalid. Please login again.');
                return;
            }

            let updatedForm: Partial<IAdCampaign> & { creatorId?: string; conversionUrl?: string } = {
                ...form,
                creatorId: currentUser._id,
                startAt: form.startAt ? form.startAt : undefined,
                endAt: form.endAt ? form.endAt : undefined,
                status: 'pending_approval' as AdCampaignStatus,
            };

            // Remove empty strings
            if (updatedForm.target) {
                updatedForm.target.productCategories = updatedForm.target.productCategories?.filter(Boolean) || [];
                updatedForm.target.storeCategories = updatedForm.target.storeCategories?.filter(Boolean) || [];
                updatedForm.target.regions = updatedForm.target.regions?.filter(Boolean) || [];
            }

            // Logic for Banner vs Image: if Banner Config exists, we can proceed.
            // Requirement was "choose either a background image or solid color".
            // Banner Config handles background image.
            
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

    const audienceOptions = AUDIENCE
        .filter(a => ['owners', 'customers'].includes(a.toLowerCase()))
        .map(a => ({ value: a, label: a.charAt(0).toUpperCase() + a.slice(1) }));

    const renderStepContent = () => {
        switch (currentStep) {
            case 0: // Details
                return (
                    <div className={styles.formSection}>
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

                        <div className={styles.row}>
                            <div className={styles.col}>
                                <Input
                                    type="date"
                                    label="Start Date"
                                    name="startAt"
                                    value={form.startAt ? new Date(form.startAt).toISOString().split('T')[0] : ''}
                                    onChange={handleChange}
                                    fullWidth
                                    required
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
                                    required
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
                        <div className={styles.row}>
                            <div className={styles.col}>
                                <label className={styles.fieldLabel}>Target Product Categories <span style={{ color: 'red' }}>*</span></label>
                                <SearchableSelect
                                    options={availableCategories} 
                                    value=""
                                    onChange={handleProductCategoryAdd}
                                    placeholder="Select product categories"
                                    error={errors['target.productCategories']}
                                />
                                <div className={styles.chipsContainer}>
                                    {form.target?.productCategories?.map((cat: string) => (
                                        <div key={cat} className={styles.chip}>
                                            <span>{cat}</span>
                                            <X size={14} onClick={() => handleProductCategoryRemove(cat)} className={styles.chipRemove} />
                                        </div>
                                    ))}
                                </div>

                                <label className={styles.fieldLabel} style={{ marginTop: '15px' }}>Target Store Categories <span style={{ color: 'red' }}>*</span></label>
                                <SearchableSelect
                                    options={storeCategories}
                                    value=""
                                    onChange={handleStoreCategoryAdd}
                                    placeholder="Select store categories"
                                    error={errors['target.storeCategories']}
                                />
                                <div className={styles.chipsContainer}>
                                    {form.target?.storeCategories?.map((cat: string) => (
                                        <div key={cat} className={styles.chip}>
                                            <span>{cat}</span>
                                            <X size={14} onClick={() => handleStoreCategoryRemove(cat)} className={styles.chipRemove} />
                                        </div>
                                    ))}
                                </div>

                            </div>
                            <div className={styles.col}>
                                <label className={styles.fieldLabel}>Target Regions <span style={{ color: 'red' }}>*</span></label>
                                
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '10px' }}>
                                    <SearchableSelect
                                        options={countries}
                                        value={selectedCountry}
                                        onChange={(val) => {
                                            setSelectedCountry(val);
                                            setSelectedState('');
                                            setSelectedCity('');
                                        }}
                                        placeholder="Select Country"
                                    />
                                    
                                     {selectedCountry && (
                                        <SearchableSelect
                                            options={states}
                                            value={selectedState}
                                            onChange={(val) => {
                                                setSelectedState(val);
                                                setSelectedCity('');
                                            }}
                                            placeholder="Select State"
                                        />
                                     )}
                                     
                                     {selectedState && (
                                        <SearchableSelect
                                            options={cities}
                                            value={selectedCity}
                                            onChange={setSelectedCity}
                                            placeholder="Select City"
                                        />
                                     )}

                                     <Button 
                                        type="button" 
                                        onClick={handleAddCustomLocation}
                                        disabled={!selectedCountry}
                                        variant={selectedCity ? 'primary' : 'secondary'}
                                        style={{ marginTop: '5px' }}
                                     >
                                        Add Location
                                     </Button>
                                </div>
                                <div className={styles.chipsContainer}>
                                    {form.target?.regions?.map(region => (
                                        <div key={region} className={styles.chip}>
                                            <span>{region}</span>
                                            <X size={14} onClick={() => handleRegionRemove(region)} className={styles.chipRemove} />
                                        </div>
                                    ))}
                                </div>
                                
                                {estimatedAudienceCount !== null && (
                                    <div style={{ marginTop: '20px', padding: '15px', backgroundColor: '#eef2ff', borderRadius: '8px', border: '1px solid #c7d2fe' }}>
                                        <h4 style={{ margin: 0, color: '#4f46e5', marginBottom: '8px' }}>
                                            Estimated Audience
                                        </h4>
                                        <div style={{ display: 'flex', gap: '20px' }}>
                                             {(form.target?.audience as any)?.some((a: string) => a.toLowerCase().includes('owner')) && (
                                                 <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                     <span style={{ fontWeight: 'bold', fontSize: '1.25rem', color: '#312e81' }}>
                                                         {(estimatedAudienceCount as any).owners?.toLocaleString() || 0}
                                                     </span>
                                                     <span style={{ fontSize: '0.875rem', color: '#6366f1' }}>Owners</span>
                                                 </div>
                                             )}
                                             
                                             {(form.target?.audience as any)?.some((a: string) => a.toLowerCase().includes('customer')) && (
                                                 <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                     <span style={{ fontWeight: 'bold', fontSize: '1.25rem', color: '#312e81' }}>
                                                         {(estimatedAudienceCount as any).customers?.toLocaleString() || 0}
                                                     </span>
                                                     <span style={{ fontSize: '0.875rem', color: '#6366f1' }}>Customers</span>
                                                 </div>
                                             )}
                                        </div>
                                        <p style={{ margin: '10px 0 0', fontSize: '0.75rem', color: '#818cf8', fontStyle: 'italic' }}>
                                            Based on selected location(s).
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                );
             case 2: // Banner Design
                return (
                     <div className={styles.formSection}>
                         <div className={styles.row}>
                             <div className={styles.col}>
                                 <div className={styles.formGroup}>
                                     <label className={styles.fieldLabel}>Choose a Style</label>
                                     <BannerTemplateSelector 
                                         onSelect={handleTemplateSelect} 
                                         // activeTemplateId is not stored in backend model currently, so just visual for now
                                     />
                                 </div>
                                 <BannerEditor 
                                    config={form.bannerConfig!}
                                    onChange={handleBannerConfigChange}
                                 />
                             </div>
                         </div>
                         <div className={styles.row}>
                             <div className={styles.col}>
                                 <label className={styles.fieldLabel}>Live Preview</label>
                                 <BannerPreview config={form.bannerConfig} />
                             </div>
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
                            <strong>Product Categories:</strong>
                            <div className={styles.tags}>
                                {form.target?.productCategories?.map((c: string) => <span key={c} className={styles.tag}>{c}</span>)}
                            </div>
                        </div>

                        <div className={styles.previewGroup}>
                            <strong>Store Categories:</strong>
                            <div className={styles.tags}>
                                {form.target?.storeCategories?.map((c: string) => <span key={c} className={styles.tag}>{c}</span>)}
                            </div>
                        </div>

                        <div className={styles.previewGroup}>
                            <strong>Regions:</strong>
                            <div className={styles.tags}>
                                {form.target?.regions?.map((r: string) => <span key={r} className={styles.tag}>{r}</span>)}
                            </div>
                        </div>

                        <div className={styles.previewGroup}>
                            <strong>Banner Preview:</strong>
                            <div className={styles.previewImageContainer}>
                                <BannerPreview config={form.bannerConfig} />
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
            <SectionHeader
                title="Campaign Management"
                breadcrumb={isEdit ? 'Edit Campaign' : 'Create Campaign'}
            />
            
            <div className={styles.stepperContainer}>
                {CAMPAIGN_STEPS.map((step, index) => (
                    <div 
                        key={step} 
                        className={`${styles.stepItem} ${index <= currentStep ? styles.stepActive : ''} ${index < currentStep ? styles.stepCompleted : ''}`}
                        onClick={() => {
                            if (index < currentStep) {
                                setCurrentStep(index);
                                window.scrollTo(0, 0);
                            }
                        }}
                        style={{ cursor: index < currentStep ? 'pointer' : 'default' }}
                    >
                         <div className={styles.stepCircle}>{index + 1}</div>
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
                                <Button type="button" variant="primary" onClick={handleSubmit} disabled={loading}>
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

export default CampaignForm;
