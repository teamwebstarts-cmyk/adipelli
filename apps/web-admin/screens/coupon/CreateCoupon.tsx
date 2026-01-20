import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { couponService } from '../../services/coupon';
import { productService } from '../../services/product';
import { categoryService } from '../../services/category';
import type { ICoupon } from '@adipeli/shared-types/src/coupon';
import { COUPON_TYPES, COUPON_STATUSES } from '@adipeli/shared-types/src/coupon';
import { type IProduct } from '@adipeli/shared-types/src/product';
import toast from 'react-hot-toast';
import styles from './CreateCoupon.module.css';
import { session } from '../../services/sessionManager';
import { uploadService } from '../../services/upload';

// Shared Components
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { SearchableSelect } from '../../components/common/SearchableSelect/SearchableSelect';
import { ImageUpload } from '../../components/common/ImageUpload/ImageUpload';
import { Loader2, X } from 'lucide-react';

type CouponFormData = Omit<Partial<ICoupon>, 'startDate' | 'endDate'> & {
    startDate?: string;
    endDate?: string;
    products?: string[];
    categories?: string[];
};

const CreateCoupon: React.FC = () => {
    const navigate = useNavigate();
    const { id } = useParams<{ id: string }>();
    const isEdit = !!id;

    // Track selected file locally
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [availableCategories, setAvailableCategories] = useState<{ value: string, label: string }[]>([]);
    const [allProducts, setAllProducts] = useState<IProduct[]>([]);

    const [form, setForm] = useState<CouponFormData>({
        code: '',
        name: '',
        description: '',
        type: 'percentage',
        value: 0,
        minPurchaseAmount: 0,
        maxDiscountAmount: undefined,
        image: undefined,
        products: [],
        categories: [],
        startDate: undefined,
        endDate: undefined,
        usageLimit: undefined,
        status: 'active',
    });
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    useEffect(() => {
        if (isEdit && id) {
            loadCoupon(id);
        }
        loadCategories();
        loadProducts();
    }, [id]);

    const loadCoupon = async (couponId: string) => {
        try {
            setLoading(true);
            const data = await couponService.getById(couponId);
            if (data) {
                const formatDate = (date: Date | string | undefined): string | undefined => {
                    if (!date) return undefined;
                    if (typeof date === 'string') {
                        return date.split('T')[0];
                    }
                    return new Date(date).toISOString().split('T')[0];
                };

                const formData: CouponFormData = {
                    ...data,
                    products: Array.isArray((data as any).products) 
                        ? (data as any).products.map((p: any) => typeof p === 'string' ? p : (p._id || p.id || p))
                        : [],
                    startDate: formatDate(data.startDate),
                    endDate: formatDate(data.endDate),
                };
                setForm(formData);
            }
        } catch (error) {
            toast.error('Failed to load coupon details');
            navigate('/coupon/list');
        } finally {
            setLoading(false);
        }
    };

    const loadCategories = async () => {
        try {
            const categoriesData = await categoryService.find();
            setAvailableCategories(categoriesData.map((c: any) => ({
                value: c.name,
                label: c.name.replace(/_/g, ' ')
            })));
        } catch (error) {
            console.error("Failed to load categories", error);
        }
    };

    const loadProducts = async () => {
        try {
            const productsData = await productService.find();
            setAllProducts(productsData);
        } catch (error) {
            console.error("Failed to load products", error);
        }
    };

    // Filter products by selected categories
    const availableProducts = useMemo(() => {
        if (!form.categories || form.categories.length === 0) {
            return allProducts.map(p => ({ value: p._id || '', label: `${p.name} (${p.category})` }));
        }
        return allProducts
            .filter(p => form.categories?.includes(p.category as string))
            .map(p => ({ value: p._id || '', label: `${p.name} (${p.category})` }));
    }, [allProducts, form.categories]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        if (!name) return;

        setForm((prev: CouponFormData) => {
            const updated: any = { ...prev };
            if (name === 'value' || name === 'minPurchaseAmount' || name === 'maxDiscountAmount' || name === 'usageLimit') {
                updated[name] = value === '' ? undefined : Number(value);
            } else {
                updated[name] = value;
            }
            return updated;
        });

        // Clear error for field when changed
        if (errors[name]) {
            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[name];
                return newErrors;
            });
        }
    };

    const handleCategoryAdd = (category: string) => {
        if (!category) return;
        setForm(prev => {
            const current = prev.categories || [];
            if (current.includes(category)) return prev;
            const updated = [...current, category];
            if (errors.categories && updated.length > 0) {
                setErrors(e => { const n = { ...e }; delete n.categories; return n; });
            }
            return { ...prev, categories: updated };
        });
    };

    const handleCategoryRemove = (category: string) => {
        setForm(prev => ({
            ...prev,
            categories: (prev.categories || []).filter(c => c !== category)
        }));
    };

    const handleProductAdd = (productId: string) => {
        if (!productId) return;
        setForm(prev => {
            const current = prev.products || [];
            if (current.includes(productId)) return prev;
            const updated = [...current, productId];
            if (errors.products && updated.length > 0) {
                setErrors(e => { const n = { ...e }; delete n.products; return n; });
            }
            return { ...prev, products: updated };
        });
    };

    const handleProductRemove = (productId: string) => {
        setForm(prev => ({
            ...prev,
            products: (prev.products || []).filter(p => p !== productId)
        }));
    };

    const handleImageChange = (file: File | null, previewUrl: string | null) => {
        setSelectedFile(file);
        if (!file && !previewUrl) {
            setForm((prev: CouponFormData) => ({ ...prev, image: undefined }));
        }
        if (errors.image) {
            setErrors((prev: Record<string, string>) => {
                const newErr = { ...prev };
                delete newErr.image;
                return newErr;
            });
        }
    };

    const validate = () => {
        const newErrors: Record<string, string> = {};

        if (!form.code?.trim()) {
            newErrors.code = 'Coupon code is required';
        }
        if (!form.name?.trim()) {
            newErrors.name = 'Coupon name is required';
        }
        if (form.value === undefined || form.value < 0) {
            newErrors.value = 'Valid discount value is required';
        }
        if (form.type === 'percentage' && form.value !== undefined && (form.value < 0 || form.value > 100)) {
            newErrors.value = 'Percentage must be between 0 and 100';
        }
        if (form.startDate && form.endDate) {
            const start = new Date(form.startDate).getTime();
            const end = new Date(form.endDate).getTime();
            if (end <= start) {
                newErrors.endDate = 'End date must be after start date';
            }
        }
        if (form.usageLimit !== undefined && form.usageLimit < 1) {
            newErrors.usageLimit = 'Usage limit must be at least 1';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async () => {
        if (!validate()) {
            toast.error('Please fix the errors before submitting');
            return;
        }

        try {
            setLoading(true);
            const currentUser = session.getUser();
            if (!currentUser?._id) {
                toast.error('User session invalid. Please login again.');
                return;
            }

            let updatedForm: any = {
                ...form,
                value: Number(form.value),
                minPurchaseAmount: form.minPurchaseAmount ? Number(form.minPurchaseAmount) : undefined,
                maxDiscountAmount: form.maxDiscountAmount ? Number(form.maxDiscountAmount) : undefined,
                usageLimit: form.usageLimit ? Number(form.usageLimit) : undefined,
                startDate: form.startDate ? new Date(form.startDate).toISOString() : undefined,
                endDate: form.endDate ? new Date(form.endDate).toISOString() : undefined,
            };

            // Upload image if selected
            if (selectedFile) {
                try {
                    const uploadRes = await uploadService.uploadFile(selectedFile);
                    updatedForm.image = uploadRes.url;
                } catch (err) {
                    console.error("Upload failed", err);
                    toast.error('Failed to upload image');
                    setLoading(false);
                    return;
                }
            }

            if (isEdit && id) {
                await couponService.update(id, updatedForm);
                toast.success('Coupon updated successfully');
            } else {
                await couponService.create(updatedForm);
                toast.success('Coupon created successfully');
            }
            navigate('/coupon/list');
        } catch (error: any) {
            console.error('Coupon save error:', error);
            const msg = error.response?.data?.message || error.message || 'Failed to save coupon';
            toast.error(msg);
        } finally {
            setLoading(false);
        }
    };

    if (loading && isEdit && !form._id) {
        return <div className={styles.loading}>Loading...</div>;
    }

    return (
        <div className={styles.wrapper}>
            <div className={styles.headerWrapper}>
                <SectionHeader
                    title="Coupon Management"
                    breadcrumb={isEdit ? 'Edit Coupon' : 'Create Coupon'}
                />
            </div>

            <div className={styles.container}>
                <Card noPadding className={styles.formCard}>
                    <div className={styles.formContent}>
                        <div className={styles.formSection}>
                            <div className={styles.row}>
                                <div className={styles.col}>
                                    <Input
                                        label="Coupon Code *"
                                        name="code"
                                        value={form.code || ''}
                                        onChange={handleChange}
                                        placeholder="e.g. SUMMER2024"
                                        fullWidth
                                        error={errors.code}
                                        disabled={isEdit}
                                    />
                                    <p className={styles.hint}>Code will be converted to uppercase</p>
                                </div>
                                <div className={styles.col}>
                                    <Input
                                        label="Coupon Name *"
                                        name="name"
                                        value={form.name || ''}
                                        onChange={handleChange}
                                        placeholder="e.g. Summer Sale 2024"
                                        fullWidth
                                        error={errors.name}
                                    />
                                </div>
                            </div>

                            <div className={styles.row}>
                                <div className={styles.col}>
                                    <label className={styles.fieldLabel}>Description</label>
                                    <textarea
                                        name="description"
                                        value={form.description || ''}
                                        onChange={handleChange}
                                        placeholder="Enter coupon description..."
                                        className={styles.textarea}
                                        rows={3}
                                    />
                                </div>
                            </div>

                            <div className={styles.row}>
                                <div className={styles.col}>
                                    <label className={styles.fieldLabel}>Discount Type *</label>
                                    <select
                                        name="type"
                                        value={form.type || 'percentage'}
                                        onChange={handleChange}
                                        className={styles.select}
                                    >
                                        {COUPON_TYPES.map((type: string) => (
                                            <option key={type} value={type}>
                                                {type === 'percentage' ? 'Percentage Off' : 
                                                 type === 'fixed' ? 'Fixed Amount Off' : 
                                                 'Free Shipping'}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className={styles.col}>
                                    <Input
                                        type="number"
                                        label={`Discount Value ${form.type === 'percentage' ? '(%)' : '(₹)'} *`}
                                        name="value"
                                        value={form.value || ''}
                                        onChange={handleChange}
                                        placeholder="0"
                                        fullWidth
                                        error={errors.value}
                                        min={0}
                                        max={form.type === 'percentage' ? 100 : undefined}
                                    />
                                </div>
                            </div>

                            <div className={styles.row}>
                                <div className={styles.col}>
                                    <Input
                                        type="number"
                                        label="Minimum Purchase Amount (₹)"
                                        name="minPurchaseAmount"
                                        value={form.minPurchaseAmount || ''}
                                        onChange={handleChange}
                                        placeholder="0"
                                        fullWidth
                                        min={0}
                                    />
                                </div>
                                <div className={styles.col}>
                                    <Input
                                        type="number"
                                        label="Maximum Discount Amount (₹)"
                                        name="maxDiscountAmount"
                                        value={form.maxDiscountAmount || ''}
                                        onChange={handleChange}
                                        placeholder="No limit"
                                        fullWidth
                                        min={0}
                                        disabled={form.type !== 'percentage'}
                                    />
                                    {form.type !== 'percentage' && (
                                        <p className={styles.hint}>Only applicable for percentage discounts</p>
                                    )}
                                </div>
                            </div>

                            <div className={styles.row}>
                                <div className={styles.col}>
                                    <Input
                                        type="date"
                                        label="Start Date"
                                        name="startDate"
                                        value={form.startDate || ''}
                                        onChange={handleChange}
                                        fullWidth
                                    />
                                </div>
                                <div className={styles.col}>
                                    <Input
                                        type="date"
                                        label="End Date"
                                        name="endDate"
                                        value={form.endDate || ''}
                                        onChange={handleChange}
                                        fullWidth
                                        error={errors.endDate}
                                    />
                                </div>
                            </div>

                            <div className={styles.row}>
                                <div className={styles.col}>
                                    <Input
                                        type="number"
                                        label="Usage Limit"
                                        name="usageLimit"
                                        value={form.usageLimit || ''}
                                        onChange={handleChange}
                                        placeholder="Unlimited"
                                        fullWidth
                                        error={errors.usageLimit}
                                        min={1}
                                    />
                                    <p className={styles.hint}>Leave empty for unlimited usage</p>
                                </div>
                                <div className={styles.col}>
                                    <label className={styles.fieldLabel}>Status *</label>
                                    <select
                                        name="status"
                                        value={form.status || 'active'}
                                        onChange={handleChange}
                                        className={styles.select}
                                    >
                                        {COUPON_STATUSES.map((status: string) => (
                                            <option key={status} value={status}>
                                                {status.charAt(0).toUpperCase() + status.slice(1)}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className={styles.row}>
                                <div className={styles.col}>
                                    <SearchableSelect
                                        label="Categories (Optional)"
                                        options={availableCategories}
                                        value=""
                                        onChange={handleCategoryAdd}
                                        placeholder="Select categories to filter products"
                                        error={errors.categories}
                                        showAllOption={false}
                                    />
                                    <div className={styles.chipsContainer}>
                                        {form.categories?.map(cat => (
                                            <div key={cat} className={styles.chip}>
                                                <span>{cat.replace(/_/g, ' ')}</span>
                                                <X size={14} onClick={() => handleCategoryRemove(cat)} className={styles.chipRemove} />
                                            </div>
                                        ))}
                                    </div>
                                    <p className={styles.hint}>Select categories to filter available products. Leave empty to show all products.</p>
                                </div>
                            </div>

                            <div className={styles.row}>
                                <div className={styles.col}>
                                    <SearchableSelect
                                        label="Products (Optional)"
                                        options={availableProducts}
                                        value=""
                                        onChange={handleProductAdd}
                                        placeholder={form.categories && form.categories.length > 0 ? "Select products from filtered categories" : "Select products (all products available)"}
                                        error={errors.products}
                                        showAllOption={false}
                                    />
                                    <div className={styles.chipsContainer}>
                                        {form.products?.map(productId => {
                                            const product = allProducts.find(p => (p._id || '') === productId);
                                            return (
                                                <div key={productId} className={styles.chip}>
                                                    <span>{product?.name || productId}</span>
                                                    <X size={14} onClick={() => handleProductRemove(productId)} className={styles.chipRemove} />
                                                </div>
                                            );
                                        })}
                                    </div>
                                    <p className={styles.hint}>
                                        {form.products && form.products.length > 0 
                                            ? `Selected ${form.products.length} product(s). Leave empty for all products.`
                                            : 'Leave empty to apply coupon to all products. Select specific products to restrict coupon usage.'}
                                    </p>
                                </div>
                            </div>

                            <div className={styles.fullWidthSection}>
                                <label className={styles.fieldLabel}>Coupon Image</label>
                                <div className={styles.imageUploadWrapper}>
                                    <ImageUpload
                                        value={form.image}
                                        onChange={handleImageChange}
                                        error={errors.image}
                                    />
                                </div>
                                <p className={styles.hint}>Upload an image for the coupon (optional)</p>
                            </div>

                            {form.qrCode && (
                                <div className={styles.fullWidthSection}>
                                    <label className={styles.fieldLabel}>QR Code (Auto-generated)</label>
                                    <div className={styles.qrCodeContainer}>
                                        <img 
                                            src={form.qrCode} 
                                            alt="QR Code" 
                                            className={styles.qrCodeImage}
                                        />
                                        <p className={styles.hint}>
                                            QR code contains the coupon code: <strong>{form.code}</strong>
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className={styles.actions}>
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={() => navigate('/coupon/list')}
                                disabled={loading}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                variant="primary"
                                onClick={handleSubmit}
                                disabled={loading}
                                icon={loading ? <Loader2 size={18} className="animate-spin" /> : undefined}
                            >
                                {loading ? 'Saving...' : (isEdit ? 'Update Coupon' : 'Create Coupon')}
                            </Button>
                        </div>
                    </div>
                </Card>
            </div>
        </div>
    );
};

export default CreateCoupon;
