import { LayoutDashboard, TrendingUp, Megaphone, BarChart3 } from 'lucide-react';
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
        title: 'Demand Intelligence',
        to: '/demand-intelligence',
        icon: TrendingUp,
        roles: [UserRole.WAREHOUSE, UserRole.OWNER]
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
];
