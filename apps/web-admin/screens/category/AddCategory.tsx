import React from 'react';
import SectionHeader from '../../components/Header/SectionHeader';
import { CategoryForm } from './CategoryForm';
import styles from './AddCategory.module.css';
import { categoryService } from '../../services/category';
import toast from 'react-hot-toast';

const AddCategory: React.FC = () => {
    const [key, setKey] = React.useState(0);
    const [loading, setLoading] = React.useState(false);

    const handleCreate = async (values: { name: string; icon: string; bgGradient: string; type: 'products' | 'stores' }) => {
        try {
            setLoading(true);
            console.log('Creating Category:', values);
            await categoryService.create(values);
            toast.success("Category Created!");
            setKey(prev => prev + 1); // Reset form
        } catch (error) {
            console.error("Failed to create category", error);
            toast.error("Failed to create category. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={styles.wrapper}>
            <SectionHeader
                title="Category Management"
                breadcrumb="Add Category"
            />

            <div className={styles.formContainer}>
                <CategoryForm key={key} onSubmit={handleCreate} submitLabel={loading ? "Saving..." : "Save Category"} />
            </div>
        </div>
    );
};

export default AddCategory;
