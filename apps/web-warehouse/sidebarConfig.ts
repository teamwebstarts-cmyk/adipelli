import { LayoutDashboard, Megaphone, BarChart3, Store, Users, Coffee } from 'lucide-react';
import { UserRole } from '@adipeli/shared-types/src/user';

export interface SidebarItem {
    title: string;
    to?: string;
    icon?: any;
    isHeader?: boolean;
    roles?: UserRole[];
}

export const sidebarConfig: SidebarItem[] = [
    {
        title: 'Overview',
        isHeader: true
    },
    {
        title: 'Dashboard',
        to: '/dashboard',
        icon: LayoutDashboard
    },
    {
        title: 'Store Insights',
        to: '/dashboard/stores',
        icon: Store
    },
    {
        title: 'Campaigns',
        to: '/campaigns',
        icon: Megaphone
    },
    {
        title: 'Ad Analytics',
        to: '/analytics/ads',
        icon: BarChart3
    },
    {
        title: 'Loyalty',
        isHeader: true,
        roles: [UserRole.OWNER, UserRole.STORE_MANAGER]
    },
    {
        title: 'Streak Completions',
        to: '/streak/completions',
        icon: Coffee,
        roles: [UserRole.OWNER, UserRole.STORE_MANAGER]
    },
    {
        title: 'Settings',
        isHeader: true
    },
    {
        title: 'User Management',
        to: '/user/management',
        icon: Users
    },
];
