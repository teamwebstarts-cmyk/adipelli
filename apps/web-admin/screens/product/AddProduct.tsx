import React, { useState } from 'react';
import SectionHeader from '../../components/Header/SectionHeader';
import styles from './AddProduct.module.css';
import { productService } from '../../services/product';
import { ProductForm } from './ProductForm';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { BulkUploadModal } from './BulkUploadModal';
import toast from 'react-hot-toast';

import { Upload } from 'lucide-react';

const AddProduct: React.FC = () => {
    const navigate = useNavigate();
    const [formKey, setFormKey] = useState(0);
    const [showBulkModal, setShowBulkModal] = useState(false);

    const handleCreate = async (values: any) => {
        try {
            // Backend generates IDs usually, but we keep the custom ID logic if desired or rely on backend
            // For consistency with previous code:
            const productData = {
                ...values,
                productId: values.productId || `PROD-${Date.now()}`,
            };

            await productService.create(productData);
            toast.success('Product Created Successfully!');

            // Form reset is handled by unmounting/remounting or key change. 
            setFormKey(prev => prev + 1);
        } catch (error: any) {
            console.error("Creation failed", error);
            toast.error(error?.response?.data?.message || "Failed to create product");
        }
    };

    return (
        <div className={styles.wrapper}>
            <SectionHeader
                title="Add New Product"
                breadcrumb="Product Management / Add Product"
            />
            <ProductForm
                key={formKey}
                onSubmit={handleCreate}
                submitLabel="Create Product"
                headerAction={
                    <Button
                        size="sm"
                        style={{ backgroundColor: '#7C3AED', color: 'white', cursor: 'pointer', border: 'none' }}
                        icon={<Upload size={16} />}
                        onClick={() => setShowBulkModal(true)}
                    >
                        Bulk Upload
                    </Button>
                }
            />
            {showBulkModal && (
                <BulkUploadModal
                    onClose={() => setShowBulkModal(false)}
                    onSuccess={() => {
                        // Navigate to list on bulk success, or just stay? 
                        // Plan mentioned "Navigate to Product List".
                        navigate('/product/list');
                    }}
                />
            )}
        </div>
    );
};

export default AddProduct;
