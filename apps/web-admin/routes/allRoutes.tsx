import React, { lazy } from 'react';

export interface IRoute {
    path: string;
    element: React.ReactNode;
}

// Lazy imports for pages
const Dashboard = lazy(() => import('../screens/Dashboard/Dashboard'));
const StoreList = lazy(() => import('../screens/store/StoreList'));
const StoreApprovals = lazy(() => import('../screens/store/StoreApprovals.tsx'));
const DeletedStores = lazy(() => import('../screens/store/DeletedStores.tsx'));

const CategoryList = lazy(() => import('../screens/category/CategoryList.tsx'));
const AddCategory = lazy(() => import('../screens/category/AddCategory.tsx'));
const EditCategory = lazy(() => import('../screens/category/EditCategory.tsx'));

const ProductList = lazy(() => import('../screens/product/ProductList.tsx'));
const ProductsWithIssues = lazy(() => import('../screens/product/ProductsWithIssues.tsx'));
const AddProduct = lazy(() => import('../screens/product/AddProduct.tsx'));
const EditProduct = lazy(() => import('../screens/product/EditProduct.tsx'));
const ProductApprovals = lazy(() => import('../screens/product/ProductApprovals.tsx'));

const CampaignList = lazy(() => import('../screens/campaign/CampaignList.tsx'));
const CampaignApprovals = lazy(() => import('../screens/campaign/CampaignApprovals.tsx'));
const CreateCampaign = lazy(() => import('../screens/campaign/CreateCampaign.tsx'));

const CouponList = lazy(() => import('../screens/coupon/CouponList.tsx'));
const CreateCoupon = lazy(() => import('../screens/coupon/CreateCoupon.tsx'));

const CreateTask = lazy(() => import('../screens/task/CreateTask.tsx'));
const TaskList = lazy(() => import('../screens/task/TaskList.tsx'));

const PromoProductList = lazy(() => import('../screens/promoProduct/PromoProductList.tsx'));
const CreatePromoProduct = lazy(() => import('../screens/promoProduct/CreatePromoProduct.tsx'));
const EditPromoProduct = lazy(() => import('../screens/promoProduct/EditPromoProduct.tsx'));
const PromoProductProgress = lazy(() => import('../screens/promoProduct/PromoProductProgress.tsx'));

const UserManagement = lazy(() => import('../screens/userManagement/UserManagement.tsx'));
const SpendingInsights = lazy(() => import('../screens/Insights/SpendingInsights.tsx'));

// Login for public routes
const Login = lazy(() => import('../screens/LogIn/Login'));

// Private Routes
export const privateRoutes: IRoute[] = [
    { path: 'dashboard', element: <Dashboard /> },

    // Store
    { path: 'store/list', element: <StoreList /> },
    { path: 'store/approvals', element: <StoreApprovals /> },
    { path: 'store/deleted', element: <DeletedStores /> },

    // Category
    { path: 'category/list', element: <CategoryList /> },
    { path: 'category/add', element: <AddCategory /> },
    { path: 'category/edit/:id', element: <EditCategory /> },

    // Product
    { path: 'product/list', element: <ProductList /> },
    { path: 'product/issues', element: <ProductsWithIssues /> },
    { path: 'product/add', element: <AddProduct /> },
    { path: 'product/edit/:id', element: <EditProduct /> },
    { path: 'product/approvals', element: <ProductApprovals /> },

    // Ad Campaigns
    { path: 'campaign/list', element: <CampaignList /> },
    { path: 'campaign/create', element: <CreateCampaign /> },
    { path: 'campaign/approvals', element: <CampaignApprovals /> },

    // Coupons
    { path: 'coupon/list', element: <CouponList /> },
    { path: 'coupon/create', element: <CreateCoupon /> },
    { path: 'coupon/edit/:id', element: <CreateCoupon /> },

    // Tasks (admin)
    { path: 'task/list', element: <TaskList /> },
    { path: 'task/create', element: <CreateTask /> },

    // Promotional Products (admin)
    { path: 'promo-product/list', element: <PromoProductList /> },
    { path: 'promo-product/create', element: <CreatePromoProduct /> },
    { path: 'promo-product/edit/:id', element: <EditPromoProduct /> },
    { path: 'promo-product/:id/progress', element: <PromoProductProgress /> },

    // User Management
    { path: 'user/management', element: <UserManagement /> },

    // Find app — customer analytics (admin)
    { path: 'insights/spending', element: <SpendingInsights /> },
];

// Public Routes
export const publicRoutes: IRoute[] = [
    { path: 'login', element: <Login /> },
];