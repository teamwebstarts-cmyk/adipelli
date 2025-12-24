import React from 'react';

const Footer: React.FC = () => {
    const footerStyle: React.CSSProperties = {
        padding: '15px',
        textAlign: 'center',
        backgroundColor: '#f8f9fa',
        borderTop: '1px solid #dee2e6',
        marginLeft: '240px' // Sidebar offset
    };

    return (
        <footer style={footerStyle}>
            <p style={{ margin: 0 }}>© {new Date().getFullYear()} Admin Dashboard Framework</p>
        </footer>
    );
};

export default Footer;