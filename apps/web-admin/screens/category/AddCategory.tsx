import React from 'react';
import SectionHeader from '../../components/Header/SectionHeader';
import { CategoryForm } from './CategoryForm';
import styles from './AddCategory.module.css';

const AddCategory: React.FC = () => {
    const [key, setKey] = React.useState(0);

    const handleCreate = (values: { name: string; icon: string; bgGradient: string }) => {
        console.log('Creating Category:', values);
        // API call goes here
        alert('Category Created Successfully!');
        setKey(prev => prev + 1); // Reset form
    };

    return (
        <div className={styles.wrapper}>
            <SectionHeader
                title="Add New Category"
                breadcrumb="Category Management / Add Category"
            />

            <div className={styles.formContainer}>
                <CategoryForm key={key} onSubmit={handleCreate} />
            </div>
        </div>
    );
};

export default AddCategory;
