import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import styles from './PageNotFound.module.css';

const PageNotFound: React.FC = () => {
    const navigate = useNavigate();

    return (
        <div className={styles.wrapper}>
            <div className={styles.content}>
                <div className={styles.code}>404</div>

                <div className={styles.title}>Page not found</div>

                <div className={styles.subtitle}>
                    The page you’re looking for doesn’t exist or may have been moved.
                    <br />
                    Let’s get you back on track.
                </div>

                <button
                    className={styles.action}
                    onClick={() => navigate('/dashboard')}
                >
                    <ArrowLeft size={16} />
                    Back to Dashboard
                </button>
            </div>
        </div>
    );
};

export default PageNotFound;
