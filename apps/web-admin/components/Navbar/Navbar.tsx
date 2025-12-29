import React from 'react';
import styles from './Navbar.module.css';

const Navbar: React.FC = () => {
    return (
        <nav className={styles.nav}>
            <div className={styles.logo}>PROJECT LOGO</div>
            <div className={styles.userMenu}>
                <button onClick={() => localStorage.clear()}>Logout</button>
            </div>
        </nav>
    );
};

export default Navbar;