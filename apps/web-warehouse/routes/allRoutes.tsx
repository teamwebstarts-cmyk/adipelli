import React, { lazy } from 'react';
import { UserRole } from '@adipeli/shared-types/src/user';

export interface IRoute {
    path: string;
    element: React.ReactNode;
    roles?: UserRole[];
}

// Lazy imports
const Login = lazy(() => import('../screens/LogIn/Login'));
const SignUp = lazy(() => import('../screens/SignUp/SignUp'));
const ForgotPassword = lazy(() => import('../screens/ForgotPassword/ForgotPassword'));
const Landing = lazy(() => import('../screens/Landing/Landing'));
const Unauthorized = lazy(() => import('../screens/UnauthorizedScreen'));

// Campaign components
const CampaignList = lazy(() => import('../screens/Campaigns/CampaignList'));
const CampaignForm = lazy(() => import('../screens/Campaigns/CampaignForm'));
const AnalyticsDashboard = lazy(() => import('../screens/Campaigns/AnalyticsDashboard'));
const DemandAnalytics = lazy(() => import('../screens/Dashboard/DemandAnalytics'));
const AllRequestedItems = lazy(() => import('../screens/Dashboard/AllRequestedItems'));
const AllCategories = lazy(() => import('../screens/Dashboard/AllCategories'));
const StoreInsights = lazy(() => import('../screens/Dashboard/StoreInsights'));
const StoreDetails = lazy(() => import('../screens/Dashboard/StoreDetails'));
const UserManagement = lazy(() => import('../screens/userManagement/UserManagement'));
const StreakCompletions = lazy(() => import('../screens/streak/StreakCompletions'));

// Placeholder components for demo
// Placeholder components for demo
const WarehouseOrders = () => <div><h1>Warehouse Orders</h1><p>Only for Warehouse Operators.</p></div>;
const ManufacturerLogistics = () => <div><h1>Manufacturer Logistics</h1><p>Only for Manufacturers.</p></div>;

// Private Routes
export const privateRoutes: IRoute[] = [
    {
        path: 'dashboard',
        element: <DemandAnalytics />,
    },
    {
        path: 'dashboard/all-items',
        element: <AllRequestedItems />,
    },
    {
        path: 'dashboard/all-categories',
        element: <AllCategories />,
    },
    {
        path: 'dashboard/stores',
        element: <StoreInsights />,
    },
    {
        path: 'dashboard/stores/:storeId',
        element: <StoreDetails />,
    },
    {
        path: 'warehouse-orders',
        element: <WarehouseOrders />,
        roles: [UserRole.WAREHOUSE]
    },
    {
        path: 'manufacturer-logistics',
        element: <ManufacturerLogistics />,
        roles: [UserRole.MANUFACTURER]
    },
    // Campaign Routes (Accessible by both Owner and Manufacturer)
    {
        path: 'campaigns',
        element: <CampaignList />,
        roles: [UserRole.WAREHOUSE, UserRole.MANUFACTURER]
    },
    {
        path: 'campaigns/new',
        element: <CampaignForm />,
        roles: [UserRole.WAREHOUSE, UserRole.MANUFACTURER]
    },
    {
        path: 'campaigns/:id',
        element: <CampaignForm />,
        roles: [UserRole.WAREHOUSE, UserRole.MANUFACTURER]
    },
    {
        path: 'analytics/ads',
        element: <div style={{ padding: 24 }}><AnalyticsDashboard /></div>,
        roles: [UserRole.WAREHOUSE, UserRole.MANUFACTURER]
    },
    // Streak (Loyalty Program - Owner/Store Manager only)
    {
        path: 'streak/completions',
        element: <StreakCompletions />,
        roles: [UserRole.OWNER, UserRole.STORE_MANAGER]
    },
    {
        path: 'user/management',
        element: <UserManagement />,
        roles: [UserRole.WAREHOUSE, UserRole.MANUFACTURER]
    },
];

// Public Routes
export const publicRoutes: IRoute[] = [
    { path: '/', element: <Landing /> },
    { path: 'login', element: <Login /> },
    { path: 'signup', element: <SignUp /> },
    { path: 'forgot-password', element: <ForgotPassword /> },
    { path: 'unauthorized', element: <Unauthorized /> },
];
