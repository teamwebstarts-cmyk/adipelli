import React, { useState } from 'react';
import { Calculator, X } from 'lucide-react';
import styles from './Header.module.css';

const Header: React.FC = () => {
    const [open, setOpen] = useState(false);
    const [value, setValue] = useState('');

    const handleClick = (val: string) => {
        if (val === 'C') return setValue('');
        if (val === '=') {
            try {
                // eslint-disable-next-line no-eval
                setValue(eval(value).toString());
            } catch {
                setValue('Error');
            }
            return;
        }
        setValue(prev => (prev === 'Error' ? val : prev + val));
    };

    return (
        <header className={styles.header}>
            <div className={styles.logo}>
                Admin<span className={styles.logoAccent}>Panel</span>
            </div>


            <div style={{ position: 'relative' }}>
                <button className={styles.iconBtn} onClick={() => setOpen(!open)}>
                    {open ? <X size={20} /> : <Calculator size={20} />}
                </button>

                {open && (
                    <div className={styles.calcBox}>
                        {/* Safe display – no overflow */}
                        <input
                            className={styles.display}
                            value={value || '0'}
                            readOnly
                        />

                        <div className={styles.grid}>
                            {['7', '8', '9', '/', '4', '5', '6', '*', '1', '2', '3', '-', '0', '.', 'C', '+'].map(b => (
                                <button
                                    key={b}
                                    className={`
                                        ${styles.btn}
                                        ${b === 'C' ? styles.clear : ''}
                                        ${['+', '-', '*', '/'].includes(b) ? styles.operator : ''}
                                        ${b === '=' ? styles.equal : ''}
                                    `}
                                    onClick={() => handleClick(b)}
                                >
                                    {b === '*' ? '×' : b === '/' ? '÷' : b}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </header>
    );
};

export default Header;
