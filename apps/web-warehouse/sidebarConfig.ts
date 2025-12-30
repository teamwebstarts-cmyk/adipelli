import { LayoutDashboard } from 'lucide-react';

export interface SidebarItem {
    title: string;
    to?: string;
    icon?: any;
    isHeader?: boolean;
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
];
