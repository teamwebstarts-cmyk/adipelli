import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { ShieldAlert } from 'lucide-react';
import styles from './Unauthorized.module.css';

const UnauthorizedScreen: React.FC = () => {
    const navigate = useNavigate();

    return (
        <div className={styles.container}>
            <div className={styles.card}>
                <div className={styles.icon}>
                    <ShieldAlert size={64} className={styles.iconSvg} />
                </div>
                <h1 className={styles.title}>Access Denied</h1>
                <p className={styles.message}>
                    You do not have permission to view this page.
                    Please contact your administrator if you believe this is an error.
                </p>
                <div className={styles.actions}>
                    <Button onClick={() => navigate(-1)} variant="outline">
                        Go Back
                    </Button>
                    <Button onClick={() => navigate('/')}>
                        Go Home
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default UnauthorizedScreen;
