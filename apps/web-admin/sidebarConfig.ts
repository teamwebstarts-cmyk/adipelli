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
    ClipboardList,
    LineChart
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

    { title: 'TASK MANAGEMENT', isHeader: true },
    { title: 'Create Task', to: '/task/create', icon: ClipboardList },
    { title: 'Task List', to: '/task/list', icon: List },

    { title: 'PROMOTION MANAGEMENT', isHeader: true },
    { title: 'Create Promo', to: '/promo-product/create', icon: PlusCircle },
    { title: 'Promo List', to: '/promo-product/list', icon: List },

    { title: 'USER MANAGEMENT', isHeader: true },
    { title: 'User Management', to: '/user/management', icon: Users },

    { title: 'FIND CUSTOMERS', isHeader: true },
    { title: 'Spending Insights', to: '/insights/spending', icon: LineChart },
];
