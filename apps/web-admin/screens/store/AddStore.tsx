import React, { useState } from 'react';
import SectionHeader from '../../components/Header/SectionHeader';
import { Camera, FileText } from 'lucide-react';
import styles from './AddStore.module.css';
import { categoryService } from '../../services/category';

const AddStore: React.FC = () => {
    const [formData, setFormData] = useState({
        name: '',
        category: '',
        description: '',
        address: '',
        city: '',
        zip: '',
        photos: [] as string[],
        documents: [] as string[],
    });

    const [categories, setCategories] = useState<{ value: string, label: string }[]>([]);

    React.useEffect(() => {
        const fetchCategories = async () => {
            try {
                const data = await categoryService.find({ type: 'store' });
                setCategories(data.map((c: any) => ({
                    value: c.name,
                    label: c.name
                })));
            } catch (error) {
                console.error("Failed to fetch store categories", error);
            }
        };
        fetchCategories();
    }, []);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    return (
        <div className={styles.wrapper}>
            <SectionHeader
                title="Store Management"
                breadcrumb="Add Store"
            />

            <div className={styles.card}>
                <div className={styles.sectionTitle}>
                    Store Information
                </div>

                <div className={styles.grid}>
                    <div className={styles.fullWidth}>
                        <label className={styles.label}>Store Name</label>
                        <input
                            name="name"
                            className={styles.input}
                            placeholder="e.g. Fresh Mart"
                            value={formData.name}
                            onChange={handleChange}
                        />
                    </div>

                    <div>
                        <label className={styles.label}>Category</label>
                        <select
                            name="category"
                            className={styles.input}
                            value={formData.category}
                            onChange={handleChange}
                        >
                            <option value="">Select Category</option>
                            {categories.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                        </select>
                    </div>

                    <div>
                        <label className={styles.label}>City</label>
                        <input
                            name="city"
                            className={styles.input}
                            placeholder="e.g. Hyderabad"
                            value={formData.city}
                            onChange={handleChange}
                        />
                    </div>

                    <div>
                        <label className={styles.label}>Zip Code</label>
                        <input
                            name="zip"
                            className={styles.input}
                            placeholder="e.g. 110001"
                            value={formData.zip}
                            onChange={handleChange}
                        />
                    </div>

                    <div className={styles.fullWidth}>
                        <label className={styles.label}>Address</label>
                        <textarea
                            name="address"
                            className={styles.textarea}
                            placeholder="Complete store address"
                            value={formData.address}
                            onChange={handleChange}
                        />
                    </div>

                    <div className={styles.fullWidth}>
                        <label className={styles.label}>Description</label>
                        <textarea
                            name="description"
                            className={styles.textarea}
                            placeholder="Brief description of the store..."
                            value={formData.description}
                            onChange={handleChange}
                        />
                    </div>
                </div>

                <div className={`${styles.sectionTitle} ${styles.sectionTitleNext}`}>
                    <div style={{ marginRight: 8 }}><Camera size={18} /></div>
                    Store Photos
                </div>
                <div className={styles.fileBox}>
                    <div className={styles.uploadText}>Click to upload photos</div>
                    <div className={styles.uploadHint}>JPG, PNG up to 5MB</div>
                </div>

                <div className={`${styles.sectionTitle} ${styles.sectionTitleNext}`}>
                    <div style={{ marginRight: 8 }}><FileText size={18} /></div>
                    Documents
                </div>
                <div className={styles.fileBox}>
                    <div className={styles.uploadText}>Upload GST / License</div>
                    <div className={styles.uploadHint}>PDF, JPG up to 10MB</div>
                </div>

                <div className={styles.actions}>
                    <button className={styles.btnSecondary} onClick={() => console.log("Cancel")}>Cancel</button>
                    <button className={styles.btnPrimary} onClick={() => console.log("Save", formData)}>Create Store</button>
                </div>
            </div>
        </div>
    );
};
export default AddStore;
