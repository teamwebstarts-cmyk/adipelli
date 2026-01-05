import React from 'react';
import styles from './Dashboard.module.css';
import SectionHeader from '../../components/Header/SectionHeader';

const Dashboard: React.FC = () => {
    return (
        <div className={styles.container}>
            <SectionHeader
                title="Dashboard"
                breadcrumb="Overview"
            />
            <div className="p-6">
                <h2 className="text-xl font-semibold mb-4 text-gray-800">Welcome back!</h2>
                <p className="text-gray-600">
                    Select an option from the sidebar to get started.
                </p>
            </div>
        </div>
    );
};

export default Dashboard;
