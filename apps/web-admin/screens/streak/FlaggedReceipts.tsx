import React, { useEffect, useState } from 'react';
import { CheckCircle, XCircle, Eye, RefreshCw } from 'lucide-react';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Table, type Column } from '../../components/common/Table';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { Loader } from '../../components/Loader/Loader';
import { streakService, type FlaggedReceipt } from '../../services/streak';
import { formatDate } from '../../utils/date';
import toast from 'react-hot-toast';

const FlaggedReceipts: React.FC = () => {
    const [receipts, setReceipts] = useState<FlaggedReceipt[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<string>('all');
    const [selectedReceipt, setSelectedReceipt] = useState<FlaggedReceipt | null>(null);
    const [reviewModalOpen, setReviewModalOpen] = useState(false);
    const [rejectionReason, setRejectionReason] = useState('');
    const [actionLoading, setActionLoading] = useState(false);

    const fetchReceipts = async () => {
        try {
            setLoading(true);
            const data = await streakService.getFlaggedReceipts(filter);
            setReceipts(data);
        } catch (error) {
            toast.error('Failed to load flagged receipts');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReceipts();
    }, [filter]);

    const handleReview = async (approved: boolean) => {
        if (!selectedReceipt) return;
        try {
            setActionLoading(true);
            await streakService.reviewReceipt(
                selectedReceipt._id,
                approved,
                approved ? undefined : rejectionReason
            );
            toast.success(approved ? 'Receipt approved' : 'Receipt rejected');
            setReviewModalOpen(false);
            setSelectedReceipt(null);
            setRejectionReason('');
            fetchReceipts();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to review receipt');
        } finally {
            setActionLoading(false);
        }
    };

    const getStatusBadge = (status: string) => {
        const styles: Record<string, { bg: string; color: string }> = {
            pending_review: { bg: '#fef3c7', color: '#92400e' },
            valid: { bg: '#dcfce7', color: '#166534' },
            rejected: { bg: '#fee2e2', color: '#991b1b' },
        };
        const s = styles[status] || styles.pending_review;
        return (
            <span style={{
                padding: '3px 10px', borderRadius: '4px', fontSize: '11px',
                fontWeight: 600, textTransform: 'uppercase', background: s.bg, color: s.color,
            }}>
                {status.replace('_', ' ')}
            </span>
        );
    };

    const columns: Column<FlaggedReceipt>[] = [
        {
            header: 'Customer',
            cell: (row) => (
                <div>
                    <div style={{ fontWeight: 500, fontSize: '14px' }}>{row.userId?.name || 'Unknown'}</div>
                    <div style={{ fontSize: '12px', color: '#9ca3af' }}>{row.userId?.email || ''}</div>
                </div>
            ),
        },
        {
            header: 'Store',
            cell: (row) => (
                <span style={{ fontSize: '14px' }}>{row.storeId?.name || 'Unknown'}</span>
            ),
        },
        {
            header: 'Receipt Date',
            cell: (row) => (
                <span style={{ fontSize: '13px', color: '#6b7280' }}>
                    {row.receiptData?.receiptDate || '-'}
                </span>
            ),
        },
        {
            header: 'Amount',
            cell: (row) => (
                <span style={{ fontSize: '14px', fontWeight: 500 }}>
                    ${row.receiptData?.totalAmount?.toFixed(2) || '0.00'}
                </span>
            ),
        },
        {
            header: 'Confidence',
            cell: (row) => {
                const conf = row.txnIdConfidence;
                const color = conf === 'high' ? '#22C55E' : conf === 'medium' ? '#F97316' : '#EF4444';
                return (
                    <span style={{ fontSize: '12px', fontWeight: 600, color }}>
                        {conf?.toUpperCase() || 'N/A'}
                    </span>
                );
            },
        },
        {
            header: 'Status',
            cell: (row) => getStatusBadge(row.validationStatus),
        },
        {
            header: 'Scanned',
            cell: (row) => (
                <span style={{ fontSize: '12px', color: '#9ca3af' }}>
                    {formatDate(row.createdAt)}
                </span>
            ),
        },
        {
            header: 'Actions',
            align: 'right',
            cell: (row) => (
                <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                    <Button
                        size="sm"
                        variant="ghost"
                        icon={<Eye size={14} />}
                        onClick={(e) => {
                            e.stopPropagation();
                            setSelectedReceipt(row);
                            setReviewModalOpen(true);
                        }}
                        title="Review"
                    />
                    {row.validationStatus === 'pending_review' && (
                        <>
                            <Button
                                size="sm"
                                variant="ghost"
                                icon={<CheckCircle size={14} />}
                                style={{ color: '#16a34a' }}
                                onClick={async (e) => {
                                    e.stopPropagation();
                                    setSelectedReceipt(row);
                                    await handleQuickApprove(row);
                                }}
                                title="Approve"
                            />
                            <Button
                                size="sm"
                                variant="ghost"
                                icon={<XCircle size={14} />}
                                style={{ color: '#dc2626' }}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedReceipt(row);
                                    setReviewModalOpen(true);
                                }}
                                title="Reject"
                            />
                        </>
                    )}
                </div>
            ),
        },
    ];

    const handleQuickApprove = async (receipt: FlaggedReceipt) => {
        try {
            await streakService.reviewReceipt(receipt._id, true);
            toast.success('Receipt approved');
            fetchReceipts();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to approve');
        }
    };

    const tabs = [
        { id: 'all', label: 'All Flagged' },
        { id: 'pending_review', label: 'Pending Review' },
        { id: 'valid', label: 'Approved' },
        { id: 'rejected', label: 'Rejected' },
    ];

    return (
        <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
            <SectionHeader title="Flagged Receipts" breadcrumb="Loyalty Program / Flagged Receipts">
                <button
                    onClick={fetchReceipts}
                    style={{
                        display: 'flex', alignItems: 'center', gap: '6px',
                        padding: '8px 16px', borderRadius: '8px',
                        border: '1px solid #e5e7eb', background: '#fff',
                        cursor: 'pointer', fontSize: '13px', fontWeight: 500, color: '#374151',
                    }}
                >
                    <RefreshCw size={14} />
                    Refresh
                </button>
            </SectionHeader>

            <Card noPadding style={{ marginTop: '24px' }}>
                <div style={{ padding: '16px', borderBottom: '1px solid #f3f4f6' }}>
                    <div style={{ display: 'flex', gap: '24px', borderBottom: '1px solid #e5e7eb' }}>
                        {tabs.map(tab => (
                            <div
                                key={tab.id}
                                onClick={() => setFilter(tab.id)}
                                style={{
                                    paddingBottom: '12px', cursor: 'pointer',
                                    fontWeight: 500, fontSize: '14px',
                                    color: filter === tab.id ? '#4f46e5' : '#6b7280',
                                    borderBottom: filter === tab.id ? '2px solid #4f46e5' : '2px solid transparent',
                                    marginBottom: '-1px',
                                }}
                            >
                                {tab.label}
                            </div>
                        ))}
                    </div>
                </div>

                <Table
                    data={receipts}
                    columns={columns}
                    isLoading={loading}
                    getRowId={(row) => row._id}
                />
            </Card>

            {/* Review Modal */}
            <Modal
                isOpen={reviewModalOpen}
                onClose={() => { setReviewModalOpen(false); setSelectedReceipt(null); setRejectionReason(''); }}
                title="Review Receipt"
                size="md"
            >
                {selectedReceipt && (
                    <div style={{ padding: '0 0 10px 0' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                            <div>
                                <div style={{ fontSize: '12px', color: '#9ca3af', marginBottom: '4px' }}>Customer</div>
                                <div style={{ fontSize: '14px', fontWeight: 500 }}>{selectedReceipt.userId?.name || 'Unknown'}</div>
                                <div style={{ fontSize: '12px', color: '#6b7280' }}>{selectedReceipt.userId?.email}</div>
                            </div>
                            <div>
                                <div style={{ fontSize: '12px', color: '#9ca3af', marginBottom: '4px' }}>Store</div>
                                <div style={{ fontSize: '14px', fontWeight: 500 }}>{selectedReceipt.storeId?.name || 'Unknown'}</div>
                            </div>
                            <div>
                                <div style={{ fontSize: '12px', color: '#9ca3af', marginBottom: '4px' }}>Receipt Date</div>
                                <div style={{ fontSize: '14px' }}>{selectedReceipt.receiptData?.receiptDate || '-'}</div>
                            </div>
                            <div>
                                <div style={{ fontSize: '12px', color: '#9ca3af', marginBottom: '4px' }}>Total Amount</div>
                                <div style={{ fontSize: '14px', fontWeight: 500 }}>${selectedReceipt.receiptData?.totalAmount?.toFixed(2) || '0.00'}</div>
                            </div>
                            <div>
                                <div style={{ fontSize: '12px', color: '#9ca3af', marginBottom: '4px' }}>Transaction ID</div>
                                <div style={{ fontSize: '13px', fontFamily: 'monospace' }}>{selectedReceipt.normalizedTxnId || 'N/A'}</div>
                            </div>
                            <div>
                                <div style={{ fontSize: '12px', color: '#9ca3af', marginBottom: '4px' }}>Confidence</div>
                                <div style={{ fontSize: '14px', fontWeight: 600 }}>{selectedReceipt.txnIdConfidence?.toUpperCase()}</div>
                            </div>
                        </div>

                        {selectedReceipt.receiptData?.items && selectedReceipt.receiptData.items.length > 0 && (
                            <div style={{ marginBottom: '20px' }}>
                                <div style={{ fontSize: '12px', color: '#9ca3af', marginBottom: '8px' }}>Items</div>
                                <div style={{ background: '#f9fafb', borderRadius: '8px', padding: '12px' }}>
                                    {selectedReceipt.receiptData.items.map((item: any, i: number) => (
                                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: '13px' }}>
                                            <span>{item.name || item.description}</span>
                                            <span style={{ fontWeight: 500 }}>${item.price?.toFixed(2)}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {selectedReceipt.imageUrl && (
                            <div style={{ marginBottom: '20px' }}>
                                <div style={{ fontSize: '12px', color: '#9ca3af', marginBottom: '8px' }}>Receipt Image</div>
                                <img
                                    src={selectedReceipt.imageUrl}
                                    alt="Receipt"
                                    style={{ maxWidth: '100%', maxHeight: '300px', borderRadius: '8px', border: '1px solid #e5e7eb' }}
                                />
                            </div>
                        )}

                        {selectedReceipt.validationStatus === 'pending_review' && (
                            <>
                                <div style={{ marginBottom: '16px' }}>
                                    <label style={{ fontSize: '13px', fontWeight: 500, color: '#374151', display: 'block', marginBottom: '6px' }}>
                                        Rejection Reason (optional)
                                    </label>
                                    <textarea
                                        value={rejectionReason}
                                        onChange={(e) => setRejectionReason(e.target.value)}
                                        placeholder="Enter reason if rejecting..."
                                        style={{
                                            width: '100%', padding: '10px', borderRadius: '8px',
                                            border: '1px solid #e5e7eb', fontSize: '13px',
                                            minHeight: '60px', resize: 'vertical', boxSizing: 'border-box',
                                        }}
                                    />
                                </div>

                                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                                    <Button
                                        variant="ghost"
                                        onClick={() => { setReviewModalOpen(false); setSelectedReceipt(null); }}
                                        disabled={actionLoading}
                                    >
                                        Cancel
                                    </Button>
                                    <Button
                                        variant="outline"
                                        style={{ color: '#dc2626', borderColor: '#fecaca' }}
                                        icon={<XCircle size={14} />}
                                        onClick={() => handleReview(false)}
                                        disabled={actionLoading}
                                    >
                                        Reject
                                    </Button>
                                    <Button
                                        variant="primary"
                                        style={{ background: '#16a34a', borderColor: '#16a34a' }}
                                        icon={<CheckCircle size={14} />}
                                        onClick={() => handleReview(true)}
                                        disabled={actionLoading}
                                    >
                                        Approve
                                    </Button>
                                </div>
                            </>
                        )}

                        {selectedReceipt.validationStatus !== 'pending_review' && (
                            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                                <Button variant="primary" onClick={() => { setReviewModalOpen(false); setSelectedReceipt(null); }}>
                                    Close
                                </Button>
                            </div>
                        )}
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default FlaggedReceipts;
