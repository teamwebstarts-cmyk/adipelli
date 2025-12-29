import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import SectionHeader from '../../components/Header/SectionHeader';
import { ProductForm } from './ProductForm';
import styles from './AddProduct.module.css';
import { productService } from '../../services/product';
import { Loader } from '../../components/Loader/Loader';
import { type IProduct } from '@adipeli/shared-types/src/product';
import toast from 'react-hot-toast';

const EditProduct: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [initialValues, setInitialValues] = useState<Partial<IProduct> | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchProduct = async () => {
            if (!id) return;
            try {
                setLoading(true);
                const data = await productService.get(id);
                if (data) {
                    setInitialValues(data);
                }
            } catch (error) {
                console.error("Failed to fetch product", error);
                toast.error("Failed to load product details");
                navigate('/product/list');
            } finally {
                setLoading(false);
            }
        };
        fetchProduct();
    }, [id, navigate]);

    const handleUpdate = async (values: any) => {
        if (!id) return;
        try {
            await productService.update(id, values);
            toast.success("Product Updated Successfully!");
            navigate('/product/list');
        } catch (error: any) {
            console.error("Failed to update product", error);
            toast.error(error?.response?.data?.message || "Failed to update product");
        }
    };

    if (loading) return <Loader message="Loading product details..." />;
    if (!initialValues) return <div>Product not found</div>;

    return (
        <div className={styles.wrapper}>
            <SectionHeader
                title="Edit Product"
                breadcrumb="Product Management / Edit Product"
            />
            <ProductForm
                initialValues={initialValues}
                onSubmit={handleUpdate}
                submitLabel="Update Product"
            />
        </div>
    );
};

export default EditProduct;
