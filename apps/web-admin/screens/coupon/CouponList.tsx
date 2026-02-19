import React, { useEffect, useState } from 'react';
import { formatDate } from '../../utils/date';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, Edit, Trash2, QrCode, Users } from 'lucide-react';
import { couponService } from '../../services/coupon';
import { couponRedemptionService } from '../../services/couponRedemption';
import type { ICoupon } from '@adipeli/shared-types/src/coupon';
import type { ICouponRedemption } from '@adipeli/shared-types/src/couponRedemption';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Table, type Column } from '../../components/common/Table';
import { Modal } from '../../components/common/Modal';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Loader } from '../../components/Loader/Loader';
import toast from 'react-hot-toast';

const CouponList: React.FC = () => {
    const navigate = useNavigate();
    const [coupons, setCoupons] = useState<ICoupon[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE' | 'EXPIRED'>('ALL');
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);

    const fetchCoupons = async () => {
        try {
            setLoading(true);
            const data = await couponService.getAll();
            setCoupons(data);
        } catch (error) {
            toast.error('Failed to load coupons');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCoupons();
    }, []);

    const handleDelete = async (id: string) => {
        if (!window.confirm('Are you sure you want to delete this coupon?')) {
            return;
        }
        try {
            await couponService.delete(id);
            toast.success('Coupon deleted successfully');
            fetchCoupons();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to delete coupon');
        }
    };

    const handleBulkDelete = async () => {
        if (selectedIds.length === 0) return;
        try {
            await Promise.all(selectedIds.map(id => couponService.delete(id)));
            await fetchCoupons();
            setSelectedIds([]);
            setShowBulkDeleteConfirm(false);
            toast.success(`${selectedIds.length} coupon(s) deleted successfully`);
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to delete some coupons');
        }
    };


    const filteredCoupons = coupons.filter(c => {
        const matchesSearch =
            c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            c.code.toLowerCase().includes(searchTerm.toLowerCase());
        let matchesFilter = true;
        if (filter === 'ACTIVE') matchesFilter = c.status === 'active';
        else if (filter === 'INACTIVE') matchesFilter = c.status === 'inactive';
        else if (filter === 'EXPIRED') matchesFilter = c.status === 'expired';

        return matchesSearch && matchesFilter;
    });

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'active': return { bg: '#dcfce7', color: '#166534' };
            case 'inactive': return { bg: '#f3f4f6', color: '#374151' };
            case 'expired': return { bg: '#fee2e2', color: '#991b1b' };
            case 'used': return { bg: '#fef3c7', color: '#92400e' };
            default: return { bg: '#f3f4f6', color: '#374151' };
        }
    };

    const formatDiscount = (coupon: ICoupon) => {
        if (coupon.type === 'percentage') {
            return `${coupon.value}% OFF`;
        } else if (coupon.type === 'fixed') {
            return `$${coupon.value} OFF`;
        } else {
            return 'FREE SHIPPING';
        }
    };

    const [qrCodeModal, setQrCodeModal] = useState<{ isOpen: boolean; qrCode: string | null; code: string }>({
        isOpen: false,
        qrCode: null,
        code: ''
    });

    const [redemptionModal, setRedemptionModal] = useState<{
        isOpen: boolean;
        couponName: string;
        redemptions: ICouponRedemption[];
        loading: boolean;
    }>({
        isOpen: false,
        couponName: '',
        redemptions: [],
        loading: false
    });

    const handleViewRedemptions = async (coupon: ICoupon) => {
        setRedemptionModal({
            isOpen: true,
            couponName: coupon.name,
            redemptions: [],
            loading: true
        });

        try {
            const redemptions = await couponRedemptionService.getRedemptionHistory(coupon._id as string);
            setRedemptionModal(prev => ({
                ...prev,
                redemptions,
                loading: false
            }));
        } catch (error) {
            toast.error('Failed to load redemption history');
            setRedemptionModal(prev => ({ ...prev, loading: false }));
        }
    };

    const columns: Column<ICoupon>[] = [
        {
            header: 'Code',
            accessorKey: 'code',
            cell: (row) => (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontWeight: 600, fontFamily: 'monospace', fontSize: '14px' }}>
                        {row.code}
                    </span>
                    {row.qrCode && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                setQrCodeModal({ isOpen: true, qrCode: row.qrCode || null, code: row.code });
                            }}
                            style={{
                                background: 'none',
                                border: 'none',
                                cursor: 'pointer',
                                padding: '4px',
                                display: 'flex',
                                alignItems: 'center',
                                color: '#4f46e5'
                            }}
                            title="View QR Code"
                        >
                            <QrCode size={16} />
                        </button>
                    )}
                </div>
            )
        },
        {
            header: 'Name',
            accessorKey: 'name',
            cell: (row) => <span style={{ fontWeight: 500 }}>{row.name}</span>
        },
        {
            header: 'Discount',
            cell: (row) => formatDiscount(row)
        },
        {
            header: 'Status',
            cell: (row) => {
                const colors = getStatusColor(row.status || 'inactive');
                return (
                    <span style={{
                        padding: '4px 10px',
                        borderRadius: '4px',
                        fontSize: '12px',
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        background: colors.bg,
                        color: colors.color
                    }}>
                        {row.status}
                    </span>
                );
            }
        },
        {
            header: 'Usage',
            cell: (row) => {
                const used = row.usedCount || 0;
                const limit = row.usageLimit || '∞';
                return `${used} / ${limit}`;
            }
        },
        {
            header: 'Valid Until',
            cell: (row) => formatDate(row.endDate)
        },
        {
            header: 'Actions',
            align: 'right',
            cell: (row) => (
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                    <Button
                        size="sm"
                        variant="ghost"
                        icon={<Users size={14} />}
                        onClick={(e) => {
                            e.stopPropagation();
                            handleViewRedemptions(row);
                        }}
                        title="View Redemptions"
                    />
                    <Button
                        size="sm"
                        variant="ghost"
                        icon={<Edit size={14} />}
                        onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/coupon/edit/${row._id}`);
                        }}
                    />
                    <Button
                        size="sm"
                        variant="ghost"
                        icon={<Trash2 size={14} />}
                        onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(row._id);
                        }}
                    />
                </div>
            )
        }
    ];

    const tabs = [
        { id: 'ALL', label: 'All Coupons' },
        { id: 'ACTIVE', label: 'Active' },
        { id: 'INACTIVE', label: 'Inactive' },
        { id: 'EXPIRED', label: 'Expired' },
    ];

    return (
        <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
            <SectionHeader title="Coupon Management" breadcrumb="Coupon List" />

            <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'flex-end' }}>
                <Button
                    variant="primary"
                    icon={<Plus size={18} />}
                    onClick={() => navigate('/coupon/create')}
                >
                    Create Coupon
                </Button>
            </div>

            <Card noPadding>
                <div style={{ padding: '16px', borderBottom: '1px solid #f3f4f6' }}>
                    <div style={{ display: 'flex', gap: '24px', marginBottom: '16px', borderBottom: '1px solid #e5e7eb' }}>
                        {tabs.map(tab => (
                            <div
                                key={tab.id}
                                onClick={() => setFilter(tab.id as any)}
                                style={{
                                    paddingBottom: '12px',
                                    cursor: 'pointer',
                                    fontWeight: 500,
                                    fontSize: '14px',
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
                            placeholder="Search by name or code..."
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
                        <Button variant="outline" size="sm" style={{ color: '#dc2626', borderColor: '#fecaca' }} icon={<Trash2 size={14} />} onClick={() => setShowBulkDeleteConfirm(true)}>Delete selected</Button>
                    </div>
                )}
                <Table
                    data={filteredCoupons}
                    columns={columns}
                    isLoading={loading}
                    selectable
                    selectedIds={selectedIds}
                    onSelectionChange={setSelectedIds}
                    getRowId={(row) => String(row._id ?? (row as any).id ?? '')}
                />
            </Card>

            {/* QR Code Modal */}
            {qrCodeModal.isOpen && qrCodeModal.qrCode && (
                <div
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'rgba(0, 0, 0, 0.5)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 10000
                    }}
                    onClick={() => setQrCodeModal({ isOpen: false, qrCode: null, code: '' })}
                >
                    <div
                        style={{
                            background: 'white',
                            padding: '24px',
                            borderRadius: '8px',
                            maxWidth: '400px',
                            textAlign: 'center'
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 style={{ margin: '0 0 16px 0', fontSize: '18px' }}>QR Code</h3>
                        <p style={{ margin: '0 0 16px 0', color: '#6b7280', fontSize: '14px' }}>
                            Code: <strong>{qrCodeModal.code}</strong>
                        </p>
                        <img
                            src={qrCodeModal.qrCode}
                            alt="QR Code"
                            style={{
                                width: '300px',
                                height: '300px',
                                border: '2px solid #e2e8f0',
                                borderRadius: '8px',
                                padding: '8px',
                                background: 'white',
                                marginBottom: '16px'
                            }}
                        />
                        <Button
                            variant="primary"
                            onClick={() => setQrCodeModal({ isOpen: false, qrCode: null, code: '' })}
                        >
                            Close
                        </Button>
                    </div>
                </div>
            )}

            {/* Redemption History Modal */}
            {redemptionModal.isOpen && (
                <div
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'rgba(0, 0, 0, 0.5)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 10000,
                        padding: '20px'
                    }}
                    onClick={() => setRedemptionModal({ isOpen: false, couponName: '', redemptions: [], loading: false })}
                >
                    <div
                        style={{
                            background: 'white',
                            padding: '24px',
                            borderRadius: '8px',
                            maxWidth: '800px',
                            width: '100%',
                            maxHeight: '80vh',
                            overflow: 'auto'
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: 600 }}>
                            Redemption History
                        </h3>
                        <p style={{ margin: '0 0 24px 0', color: '#6b7280', fontSize: '14px' }}>
                            {redemptionModal.couponName}
                        </p>

                        {redemptionModal.loading ? (
                            <div style={{ padding: '40px' }}>
                                <Loader message="Loading history..." inline centered />
                            </div>
                        ) : redemptionModal.redemptions.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
                                No redemptions yet
                            </div>
                        ) : (
                            <div style={{ overflowX: 'auto' }}>
                                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                    <thead>
                                        <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                                            <th style={{ padding: '12px 8px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Customer</th>
                                            <th style={{ padding: '12px 8px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Status</th>
                                            <th style={{ padding: '12px 8px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Scratched</th>
                                            <th style={{ padding: '12px 8px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Redeemed</th>
                                            <th style={{ padding: '12px 8px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Store</th>
                                            <th style={{ padding: '12px 8px', textAlign: 'right', fontSize: '12px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Discount</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {redemptionModal.redemptions.map((r: any, idx) => (
                                            <tr key={idx} style={{ borderBottom: '1px solid #f3f4f6' }}>
                                                <td style={{ padding: '12px 8px', fontSize: '14px' }}>
                                                    <div>
                                                        <div style={{ fontWeight: 500 }}>{r.userId?.name || 'Unknown'}</div>
                                                        <div style={{ fontSize: '12px', color: '#9ca3af' }}>{r.userId?.email || ''}</div>
                                                    </div>
                                                </td>
                                                <td style={{ padding: '12px 8px' }}>
                                                    <span style={{
                                                        padding: '2px 8px',
                                                        borderRadius: '4px',
                                                        fontSize: '11px',
                                                        fontWeight: 600,
                                                        textTransform: 'uppercase',
                                                        background: r.status === 'redeemed' ? '#dcfce7' : '#fef3c7',
                                                        color: r.status === 'redeemed' ? '#166534' : '#92400e'
                                                    }}>
                                                        {r.status}
                                                    </span>
                                                </td>
                                                <td style={{ padding: '12px 8px', fontSize: '13px', color: '#6b7280' }}>
                                                    {formatDate(r.scratchedAt)}
                                                </td>
                                                <td style={{ padding: '12px 8px', fontSize: '13px', color: '#6b7280' }}>
                                                    {formatDate(r.redeemedAt)}
                                                </td>
                                                <td style={{ padding: '12px 8px', fontSize: '13px' }}>
                                                    {r.storeId?.name || '-'}
                                                </td>
                                                <td style={{ padding: '12px 8px', fontSize: '14px', fontWeight: 500, textAlign: 'right' }}>
                                                    {r.discountApplied ? `$${r.discountApplied}` : '-'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end' }}>
                            <Button
                                variant="primary"
                                onClick={() => setRedemptionModal({ isOpen: false, couponName: '', redemptions: [], loading: false })}
                            >
                                Close
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            <Modal
                isOpen={showBulkDeleteConfirm}
                onClose={() => setShowBulkDeleteConfirm(false)}
                title="Delete selected coupons"
                size="sm"
            >
                <div style={{ padding: '0 0 10px 0' }}>
                    <p style={{ fontSize: '14px', color: '#4b5563', marginBottom: '20px' }}>Are you sure you want to delete {selectedIds.length} coupon(s)? This action cannot be undone.</p>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                        <Button variant="ghost" onClick={() => setShowBulkDeleteConfirm(false)}>Cancel</Button>
                        <Button variant="primary" style={{ background: '#ef4444', borderColor: '#ef4444' }} onClick={handleBulkDelete}>Delete all</Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default CouponList;
