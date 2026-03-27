import {
    LayoutDashboard,
    Store,
    List,
    CheckCircle,
    Box,
    Layers,
    PlusCircle,
    Ticket,
    Trash2,
    Users,
    AlertCircle,
    TrendingUp,
    Coffee
} from 'lucide-react';

export interface SidebarItem {
    title: string;
    to?: string;
    isHeader?: boolean;
    icon?: React.ElementType;
}

export const sidebarConfig: SidebarItem[] = [
    { title: 'MAIN MENU', isHeader: true },
    { title: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },

    { title: 'STORE MANAGEMENT', isHeader: true },
    { title: 'Store List', to: '/store/list', icon: Store },
    { title: 'Approval Requests', to: '/store/approvals', icon: CheckCircle },
    { title: 'Deleted Stores', to: '/store/deleted', icon: Trash2 },

    { title: 'CATEGORY MANAGEMENT', isHeader: true },
    { title: 'Add Category', to: '/category/add', icon: Layers },
    { title: 'Category List', to: '/category/list', icon: List },

    { title: 'PRODUCT MANAGEMENT', isHeader: true },
    { title: 'Add Product', to: '/product/add', icon: Box },
    { title: 'Product List', to: '/product/list', icon: List },
    { title: 'Products with Issues', to: '/product/issues', icon: AlertCircle },
    { title: 'Approval Requests', to: '/product/approvals', icon: CheckCircle },

    { title: 'AD MANAGEMENT', isHeader: true },
    { title: 'Create Ad', to: '/campaign/create', icon: PlusCircle },
    { title: 'Ad List', to: '/campaign/list', icon: List },
    { title: 'Approval Requests', to: '/campaign/approvals', icon: CheckCircle },

    { title: 'COUPON MANAGEMENT', isHeader: true },
    { title: 'Create Coupon', to: '/coupon/create', icon: Ticket },
    { title: 'Coupon List', to: '/coupon/list', icon: List },

    { title: 'LOYALTY PROGRAM', isHeader: true },
    { title: 'Streak Analytics', to: '/streak/analytics', icon: TrendingUp },
    { title: 'Partner Stores', to: '/streak/partner-stores', icon: Coffee },
    { title: 'Flagged Receipts', to: '/streak/flagged', icon: AlertCircle },

    { title: 'USER MANAGEMENT', isHeader: true },
    { title: 'User Management', to: '/user/management', icon: Users },
];
