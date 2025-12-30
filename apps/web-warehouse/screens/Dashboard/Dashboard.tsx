import React from 'react';
import styles from './Dashboard.module.css';

const Dashboard: React.FC = () => {
    return (
        <div className={styles.container}>
            <h1 className={styles.title}>Dashboard</h1>
            <p className={styles.welcome}>Welcome to the Warehouse Management System</p>
            <div className={styles.grid}>
                <div className={styles.card}>
                    <h3>Total Orders</h3>
                    <p className={styles.value}>124</p>
                </div>
                <div className={styles.card}>
                    <h3>Pending Shipments</h3>
                    <p className={styles.value}>12</p>
                </div>
                <div className={styles.card}>
                    <h3>Inventory Status</h3>
                    <p className={styles.value}>Good</p>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
