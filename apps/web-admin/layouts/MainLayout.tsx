// MainLayout.tsx
import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar/Sidebar';
import Header from '../components/Header/Header';

const MainLayout: React.FC = () => {
    return (
        <div style={{ display: 'flex', backgroundColor: '#F6F7FB', minHeight: '100vh' }}>
            <Header />
            <Sidebar />
            <main
                style={{
                    flexGrow: 1,
                    marginTop: '64px',
                    marginLeft: '250px',
                }}
            >
                <Outlet />
            </main>
        </div>
    );
};

export default MainLayout;
