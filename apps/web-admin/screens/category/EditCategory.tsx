import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import SectionHeader from '../../components/Header/SectionHeader';
import { CategoryForm } from './CategoryForm';
import styles from './AddCategory.module.css';
import { categoryService } from '../../services/category';
import { Loader } from '../../components/Loader/Loader';
import toast from 'react-hot-toast';

const EditCategory: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [initialValues, setInitialValues] = useState<{ name: string; type: 'store' | 'products'; icon: string; bgGradient: string } | null>(null);
    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        const fetchCategory = async () => {
            if (!id) return;
            try {
                setLoading(true);
                const data = await categoryService.get(id);
                if (data) {
                    const d = data as { name: string; type?: 'store' | 'products'; icon: string; bgGradient?: string };
                    setInitialValues({
                        name: d.name,
                        type: d.type || 'store',
                        icon: d.icon,
                        bgGradient: d.bgGradient || '#4F46E5'
                    });
                }
            } catch (error) {
                console.error("Failed to fetch category", error);
                toast.error("Failed to load category details");
                navigate('/category/list');
            } finally {
                setLoading(false);
            }
        };
        fetchCategory();
    }, [id, navigate]);

    const handleUpdate = async (values: { name: string; type: 'store' | 'products'; icon: string; bgGradient: string }) => {
        if (!id) return;
        try {
            setIsSaving(true);
            await categoryService.update(id, values);
            toast.success("Category Updated Successfully!");
            navigate('/category/list');
        } catch (error) {
            console.error("Failed to update category", error);
            toast.error("Failed to update category. Please try again.");
        } finally {
            setIsSaving(false);
        }
    };

    if (loading) return <Loader message="Loading category details..." />;
    if (!initialValues) return <div>Category not found</div>;

    return (
        <div className={styles.wrapper}>
            <SectionHeader
                title="Edit Category"
                breadcrumb="Category Management / Edit Category"
            />

            <div className={styles.formContainer}>
                <CategoryForm
                    initialValues={initialValues}
                    onSubmit={handleUpdate}
                    submitLabel={isSaving ? "Updating..." : "Update Category"}
                />
            </div>
        </div>
    );
};

export default EditCategory;
