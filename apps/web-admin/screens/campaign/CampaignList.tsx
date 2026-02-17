import React, { useEffect, useState } from 'react';
import { Search, Eye } from 'lucide-react';
import { formatDate } from '../../utils/date';
import { campaignService } from '../../services/campaign';
import type { IAdCampaign } from '@adipeli/shared-types/src/adCampaign';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Table, type Column } from '../../components/common/Table';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import toast from 'react-hot-toast';
import CampaignDetailModal from './CampaignDetailModal';

const CampaignList: React.FC = () => {
    const [campaigns, setCampaigns] = useState<IAdCampaign[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'ACTIVE' | 'HISTORY'>('ALL');
    const [searchTerm, setSearchTerm] = useState('');

    // Modal
    const [selectedCampaign, setSelectedCampaign] = useState<IAdCampaign | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);

    const fetchCampaigns = async () => {
        try {
            setLoading(true);
            const data = await campaignService.getAll();
            setCampaigns(data);
        } catch (error) {
            toast.error('Failed to load campaigns');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCampaigns();
    }, []);

    const filteredCampaigns = campaigns.filter(c => {
        const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase());
        let matchesFilter = true;
        const status = c.status as string | undefined;
        if (filter === 'PENDING') matchesFilter = status === 'pending_approval';
        else if (filter === 'ACTIVE') matchesFilter = status === 'running' || status === 'approved';
        else if (filter === 'HISTORY') matchesFilter = ['ended', 'rejected'].includes(status || '');

        return matchesSearch && matchesFilter;
    });

    const columns: Column<IAdCampaign>[] = [
        { header: 'Campaign Name', accessorKey: 'name', cell: (row) => <span style={{ fontWeight: 500 }}>{row.name}</span> },
        { header: 'Creator', cell: (row) => {
            const creator = (row as any).creatorId;
            return (creator?.name || creator || 'Unknown');
        }},
        { header: 'Budget', accessorKey: 'budget', cell: (row) => `$${row.budget?.toLocaleString()}` },
        {
            header: 'Status',
            cell: (row) => {
                const status = row.status as string | undefined;
                return (
                    <span style={{
                        padding: '2px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: 600, textTransform: 'uppercase',
                        background: status === 'pending_approval' ? '#fef9c3' : status === 'approved' ? '#dcfce7' : '#f3f4f6',
                        color: status === 'pending_approval' ? '#854d0e' : status === 'approved' ? '#166534' : '#374151'
                    }}>
                        {status?.replace('_', ' ')}
                    </span>
                );
            }
        },

// ... existing imports ...

// ... inside columns definition ...
        {
            header: 'Start Date',
            cell: (row) => formatDate(row.startAt)
        },
        {
            header: 'Actions',
            align: 'right',
            cell: (row) => (
                <Button
                    size="sm"
                    variant="ghost"
                    icon={<Eye size={16} />}
                    onClick={() => { setSelectedCampaign(row); setIsModalOpen(true); }}
                />
            )
        }
    ];

    const tabs = [
        { id: 'ALL', label: 'All Campaigns' },
        { id: 'PENDING', label: 'Pending Approval' },
        { id: 'ACTIVE', label: 'Active / Approved' },
        { id: 'HISTORY', label: 'History' },
    ];

    return (
        <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
            <SectionHeader title="Ad Campaigns" breadcrumb="Campaign List" />

            <Card noPadding>
                <div style={{ padding: '16px', borderBottom: '1px solid #f3f4f6' }}>
                    <div style={{ display: 'flex', gap: '24px', marginBottom: '16px', borderBottom: '1px solid #e5e7eb' }}>
                        {tabs.map(tab => (
                            <div
                                key={tab.id}
                                onClick={() => setFilter(tab.id as any)}
                                style={{
                                    paddingBottom: '12px', cursor: 'pointer', fontWeight: 500, fontSize: '14px',
                                    color: filter === tab.id ? '#4f46e5' : '#6b7280',
                                    borderBottom: filter === tab.id ? '2px solid #4f46e5' : '2px solid transparent',
                                    marginBottom: '-1px'
                                }}
                            >
                                {tab.label}
                            </div>
                        ))}
                    </div>

                    <div style={{ maxWidth: '300px' }}>
                        <Input
                            placeholder="Search campaigns..."
                            icon={<Search size={16} />}
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            fullWidth
                            style={{ marginBottom: 0 }}
                        />
                    </div>
                </div>

                {selectedIds.length > 0 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 20px', background: '#eff6ff', borderBottom: '1px solid #dbeafe', fontSize: 14 }}>
                        <span style={{ fontWeight: 500, color: '#1e40af' }}>{selectedIds.length} selected</span>
                        <Button variant="ghost" size="sm" onClick={() => setSelectedIds([])}>Clear selection</Button>
                    </div>
                )}
                <Table
                    data={filteredCampaigns}
                    columns={columns}
                    isLoading={loading}
                    onRowClick={(row) => { setSelectedCampaign(row); setIsModalOpen(true); }}
                    selectable
                    selectedIds={selectedIds}
                    onSelectionChange={setSelectedIds}
                    getRowId={(row) => String((row as any)._id ?? (row as any).id ?? '')}
                />
            </Card>

            {selectedCampaign && (
                <CampaignDetailModal
                    campaign={selectedCampaign}
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    onStatusChange={fetchCampaigns}
                />
            )}
        </div>
    );
};

export default CampaignList;
