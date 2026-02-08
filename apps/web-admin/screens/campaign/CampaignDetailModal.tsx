import React, { useState } from 'react';
import BannerPreview from '../../components/BannerPreview/BannerPreview';
import { formatDate } from '../../utils/date';
import { X, ExternalLink, CheckCircle, XCircle } from 'lucide-react';
import type { IAdCampaign } from '@adipeli/shared-types/src/adCampaign';
import { campaignService } from '../../services/campaign';
import toast from 'react-hot-toast';
import { ConfirmationModal } from '../../components/common/ConfirmationModal';

interface CampaignDetailModalProps {
    campaign: IAdCampaign<string> | any;
    isOpen: boolean;
    onClose: () => void;
    onStatusChange?: () => void;
}

const CampaignDetailModal: React.FC<CampaignDetailModalProps> = ({ campaign, isOpen, onClose, onStatusChange }) => {
    const [confirmState, setConfirmState] = useState<{
        isOpen: boolean;
        type: 'approve' | 'reject' | null;
    }>({ isOpen: false, type: null });

    if (!isOpen) return null;

    const creatorName = typeof campaign.creatorId === 'object' ? (campaign.creatorId as any).name : 'Unknown';

    const handleConfirmAction = async () => {
        const { type } = confirmState;
        if (!type) return;

        try {
            if (type === 'approve') {
                await campaignService.approve(campaign._id);
                toast.success('Campaign Approved');
            } else {
                await campaignService.reject(campaign._id);
                toast.success('Campaign Rejected');
            }
            onStatusChange?.();
            onClose();
        } catch (error) {
            toast.error(`Failed to ${type} campaign`);
        } finally {
            setConfirmState({ isOpen: false, type: null });
        }
    };



    const formatCurrency = (amount?: number) => {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount || 0);
    };

    return (
        <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000
        }} onClick={onClose}>
            <div style={{
                background: 'white', borderRadius: '12px', width: '90%', maxWidth: '600px',
                maxHeight: '90vh', overflowY: 'auto', padding: '24px', position: 'relative'
            }} onClick={e => e.stopPropagation()}>

                <button onClick={onClose} style={{
                    position: 'absolute', top: '16px', right: '16px', background: 'none', border: 'none', cursor: 'pointer'
                }}><X size={20} /></button>

                <h2 style={{ fontSize: '20px', marginBottom: '20px', fontWeight: 600 }}>Campaign Details</h2>

                {/* Header Info */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
                    <div>
                        <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Campaign Name</div>
                        <div style={{ fontWeight: 500 }}>{campaign.name}</div>
                    </div>
                    <div>
                        <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Created By</div>
                        <div style={{ fontWeight: 500 }}>{creatorName}</div>
                    </div>
                    <div>
                        <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Status</div>
                        <span style={{
                            padding: '4px 8px', borderRadius: '99px', fontSize: '12px', fontWeight: 600, textTransform: 'uppercase',
                            background: campaign.status === 'pending_approval' ? '#fef9c3' : campaign.status === 'approved' ? '#dcfce7' : '#fee2e2',
                            color: campaign.status === 'pending_approval' ? '#854d0e' : campaign.status === 'approved' ? '#166534' : '#991b1b'
                        }}>
                            {campaign.status?.replace('_', ' ')}
                        </span>
                    </div>
                    <div>
                        <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Budget</div>
                        <div style={{ fontWeight: 500 }}>{formatCurrency(campaign.budget)}</div>
                    </div>
                    <div>
                        <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Dates</div>
                        <div style={{ fontSize: '14px' }}>{formatDate(campaign.startAt)} - {formatDate(campaign.endAt)}</div>
                    </div>
                </div>

                {/* Targeting */}
                <div style={{ marginBottom: '24px' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '12px', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px' }}>Targeting</h3>
                    <div style={{ display: 'grid', gap: '16px' }}>
                        <div>
                            <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Audience</div>
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                {(campaign.target?.audience as unknown as string[])?.map((a, i) => (
                                    <span key={i} style={{ background: '#f3f4f6', padding: '2px 8px', borderRadius: '4px', fontSize: '12px' }}>{a}</span>
                                )) || 'All'}
                            </div>
                        </div>
                        <div>
                            <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Categories</div>
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                {campaign.target?.categories?.map((c: string, i: number) => (
                                    <span key={i} style={{ background: '#f3f4f6', padding: '2px 8px', borderRadius: '4px', fontSize: '12px' }}>{c}</span>
                                )) || 'All'}
                            </div>
                        </div>
                        <div>
                            <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Regions</div>
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                {campaign.target?.regions?.map((r: string, i: number) => (
                                    <span key={i} style={{ background: '#f3f4f6', padding: '2px 8px', borderRadius: '4px', fontSize: '12px' }}>{r}</span>
                                )) || 'All'}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Creative */}
                <div style={{ marginBottom: '24px' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '12px', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px' }}>Creative</h3>
                    <div style={{ marginBottom: '12px' }}>
                        <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Conversion URL</div>
                        {campaign.conversionUrl ? (
                            <a href={campaign.conversionUrl} target="_blank" rel="noreferrer" style={{ color: '#4f46e5', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                {campaign.conversionUrl} <ExternalLink size={12} />
                            </a>
                        ) : 'N/A'}
                    </div>
                    {campaign.bannerConfig && (
                        <div style={{ marginBottom: '16px' }}>
                             <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Banner Details</div>
                             <div style={{ border: '1px solid #e5e7eb', borderRadius: '8px', overflow: 'hidden', width: '100%' }}>
                                <BannerPreview config={campaign.bannerConfig} />
                             </div>
                        </div>
                    )}

                    {campaign.creatives?.[0] && (
                        <div>
                            <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Uploaded Creative</div>
                            <img src={campaign.creatives[0]} alt="Creative" style={{ maxWidth: '100%', maxHeight: '300px', borderRadius: '8px', border: '1px solid #e5e7eb' }} />
                        </div>
                    )}
                </div>

                {/* Actions */}
                {campaign.status === 'pending_approval' && (
                    <div style={{ display: 'flex', gap: '12px', marginTop: '32px', borderTop: '1px solid #e5e7eb', paddingTop: '16px', justifyContent: 'flex-end' }}>
                        <button onClick={() => setConfirmState({ isOpen: true, type: 'reject' })} style={{
                            display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', borderRadius: '6px',
                            border: '1px solid #ef4444', background: 'white', color: '#ef4444', cursor: 'pointer', fontWeight: 500
                        }}>
                            <XCircle size={16} /> Reject
                        </button>
                        <button onClick={() => setConfirmState({ isOpen: true, type: 'approve' })} style={{
                            display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', borderRadius: '6px',
                            background: '#16a34a', color: 'white', border: 'none', cursor: 'pointer', fontWeight: 500
                        }}>
                            <CheckCircle size={16} /> Approve
                        </button>
                    </div>
                )}
            </div>

            <ConfirmationModal
                isOpen={confirmState.isOpen}
                onClose={() => setConfirmState({ isOpen: false, type: null })}
                onConfirm={handleConfirmAction}
                title={confirmState.type === 'approve' ? 'Approve Campaign' : 'Reject Campaign'}
                message={confirmState.type === 'approve'
                    ? 'Are you sure you want to approve this campaign?'
                    : 'Are you sure you want to reject this campaign?'}
                confirmText={confirmState.type === 'approve' ? 'Approve' : 'Reject'}
                variant={confirmState.type === 'approve' ? 'primary' : 'danger'}
            />
        </div>
    );
};

export default CampaignDetailModal;
