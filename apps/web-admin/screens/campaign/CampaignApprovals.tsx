import React, { useEffect, useState } from 'react';
import { formatDate } from '../../utils/date';
import { Eye, CheckCircle, XCircle } from 'lucide-react';
import { campaignService } from '../../services/campaign';
import type { IAdCampaign } from '@adipeli/shared-types/src/adCampaign';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Table, type Column } from '../../components/common/Table';
import { Button } from '../../components/common/Button';
import toast from 'react-hot-toast';
import CampaignDetailModal from './CampaignDetailModal';
import { ConfirmationModal } from '../../components/common/ConfirmationModal';

const CampaignApprovals: React.FC = () => {
    const [campaigns, setCampaigns] = useState<IAdCampaign[]>([]);
    const [loading, setLoading] = useState(true);

    const [selectedCampaign, setSelectedCampaign] = useState<IAdCampaign | null>(null);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

    // Confirmation State
    const [confirmState, setConfirmState] = useState<{
        isOpen: boolean;
        type: 'approve' | 'reject' | null;
        campaignId: string | null;
    }>({ isOpen: false, type: null, campaignId: null });

    const fetchCampaigns = async () => {
        try {
            setLoading(true);
            const data = await campaignService.getAll({ status: 'pending_approval' });
            setCampaigns(data);
        } catch (error) {
            toast.error('Failed to load pending campaigns');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCampaigns();
    }, []);

    const initiateAction = (type: 'approve' | 'reject', id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        setConfirmState({ isOpen: true, type, campaignId: id });
    };

    const handleConfirmAction = async () => {
        const { type, campaignId } = confirmState;
        if (!type || !campaignId) return;

        try {
            if (type === 'approve') {
                await campaignService.approve(campaignId);
                toast.success('Campaign Approved');
            } else {
                await campaignService.reject(campaignId);
                toast.success('Campaign Rejected');
            }
            fetchCampaigns();
            setConfirmState({ isOpen: false, type: null, campaignId: null });
        } catch (error) {
            toast.error(`Failed to ${type} campaign`);
        }
    };

    const columns: Column<IAdCampaign>[] = [
        { header: 'Campaign Name', accessorKey: 'name', cell: (row) => <span style={{ fontWeight: 500 }}>{row.name}</span> },
        { header: 'Creator', cell: (row) => {
            const creator = (row as any).creatorId;
            return (creator?.name || creator || 'Unknown');
        }},
        { header: 'Budget', accessorKey: 'budget', cell: (row) => `$${(row.budget ?? 0).toLocaleString()}` },
        { header: 'Start Date', cell: (row) => formatDate(row.startAt) },
        {
            header: 'Actions',
            align: 'right',
            cell: (row) => (
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                    <Button
                        size="sm"
                        variant="ghost"
                        icon={<Eye size={16} />}
                        onClick={(e) => { e.stopPropagation(); setSelectedCampaign(row); setIsDetailModalOpen(true); }}
                        title="View Details"
                    />
                    <Button
                        size="sm"
                        variant="secondary"
                        style={{ color: '#ef4444', borderColor: '#fee2e2', background: '#fef2f2' }}
                        icon={<XCircle size={16} />}
                        onClick={(e) => initiateAction('reject', row._id, e)}
                        title="Reject"
                    />
                    <Button
                        size="sm"
                        variant="primary"
                        style={{ background: '#16a34a', borderColor: '#16a34a' }}
                        icon={<CheckCircle size={16} />}
                        onClick={(e) => initiateAction('approve', row._id, e)}
                        title="Approve"
                    />
                </div>
            )
        }
    ];

    return (
        <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
            <SectionHeader title="Ad Approvals" breadcrumb="Pending Requests" />

            <Card noPadding>
                <div style={{ padding: '16px 24px', borderBottom: '1px solid #f3f4f6' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#374151' }}>Pending Campaigns</h3>
                </div>
                <Table
                    data={campaigns}
                    columns={columns}
                    isLoading={loading}
                    onRowClick={(row) => { setSelectedCampaign(row); setIsDetailModalOpen(true); }}
                />
            </Card>

            {selectedCampaign && (
                <CampaignDetailModal
                    campaign={selectedCampaign}
                    isOpen={isDetailModalOpen}
                    onClose={() => setIsDetailModalOpen(false)}
                    onStatusChange={fetchCampaigns}
                />
            )}

            <ConfirmationModal
                isOpen={confirmState.isOpen}
                onClose={() => setConfirmState({ isOpen: false, type: null, campaignId: null })}
                onConfirm={handleConfirmAction}
                title={confirmState.type === 'approve' ? 'Approve Campaign' : 'Reject Campaign'}
                message={confirmState.type === 'approve'
                    ? 'Are you sure you want to approve this campaign? It will become active immediately.'
                    : 'Are you sure you want to reject this campaign? This action cannot be undone.'}
                confirmText={confirmState.type === 'approve' ? 'Approve' : 'Reject'}
                variant={confirmState.type === 'approve' ? 'primary' : 'danger'}
            />
        </div>
    );
};

export default CampaignApprovals;
