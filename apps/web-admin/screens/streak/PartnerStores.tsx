import React, { useEffect, useState } from 'react';
import { Coffee, MapPin, Calendar } from 'lucide-react';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Table, type Column } from '../../components/common/Table';
import { Loader } from '../../components/Loader/Loader';
import { storeService } from '../../services/store';
import type { IStore } from '@adipeli/shared-types/src/store';
import { formatDate } from '../../utils/date';
import toast from 'react-hot-toast';

const PartnerStores: React.FC = () => {
    const [stores, setStores] = useState<IStore[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchStores = async () => {
        try {
            setLoading(true);
            const allStores = await storeService.find({ isStreakPartner: true });
            setStores(allStores);
        } catch (error) {
            toast.error('Failed to load partner stores');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStores();
    }, []);

    const activeStores = stores.filter((s: any) => s.streakConfig?.isActive);
    const inactiveStores = stores.filter((s: any) => !s.streakConfig?.isActive);

    const columns: Column<IStore>[] = [
        {
            header: 'Store',
            cell: (row: any) => (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                        width: '36px', height: '36px', borderRadius: '8px',
                        background: '#F0FDF4', color: '#166534',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                        <Coffee size={16} />
                    </div>
                    <div>
                        <div style={{ fontWeight: 500, fontSize: '14px' }}>{row.name}</div>
                        {row.location?.address && (
                            <div style={{ fontSize: '12px', color: '#9ca3af', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <MapPin size={10} />
                                {row.location.address}
                            </div>
                        )}
                    </div>
                </div>
            ),
        },
        {
            header: 'Status',
            cell: (row: any) => {
                const isActive = row.streakConfig?.isActive;
                return (
                    <span style={{
                        padding: '3px 10px', borderRadius: '4px', fontSize: '11px',
                        fontWeight: 600, textTransform: 'uppercase',
                        background: isActive ? '#dcfce7' : '#f3f4f6',
                        color: isActive ? '#166534' : '#6b7280',
                    }}>
                        {isActive ? 'Active' : 'Inactive'}
                    </span>
                );
            },
        },
        {
            header: 'Min Purchase',
            cell: (row: any) => (
                <span style={{ fontSize: '14px', fontWeight: 500 }}>
                    ${row.streakConfig?.minPurchaseAmount?.toFixed(2) || '0.00'}
                </span>
            ),
        },
        {
            header: 'Aliases',
            cell: (row: any) => {
                const aliases = row.streakConfig?.aliases || [];
                return (
                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                        {aliases.length > 0 ? aliases.map((a: string, i: number) => (
                            <span key={i} style={{
                                padding: '2px 8px', borderRadius: '4px',
                                fontSize: '11px', background: '#f3f4f6', color: '#374151',
                            }}>
                                {a}
                            </span>
                        )) : (
                            <span style={{ fontSize: '12px', color: '#9ca3af' }}>None</span>
                        )}
                    </div>
                );
            },
        },
        {
            header: 'Enrolled',
            cell: (row: any) => (
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px', color: '#6b7280' }}>
                    <Calendar size={12} />
                    {row.streakConfig?.enrolledAt ? formatDate(row.streakConfig.enrolledAt) : '-'}
                </div>
            ),
        },
    ];

    return (
        <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
            <SectionHeader title="Partner Stores" breadcrumb="Loyalty Program / Partner Stores" />

            {/* Summary Cards */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '16px',
                marginTop: '24px',
                marginBottom: '24px',
            }}>
                <div style={{
                    background: '#fff', borderRadius: '12px', padding: '20px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.08)', border: '1px solid #f3f4f6',
                }}>
                    <div style={{ fontSize: '24px', fontWeight: 700, color: '#111827' }}>{stores.length}</div>
                    <div style={{ fontSize: '13px', color: '#6b7280' }}>Total Partner Stores</div>
                </div>
                <div style={{
                    background: '#fff', borderRadius: '12px', padding: '20px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.08)', border: '1px solid #f3f4f6',
                }}>
                    <div style={{ fontSize: '24px', fontWeight: 700, color: '#16a34a' }}>{activeStores.length}</div>
                    <div style={{ fontSize: '13px', color: '#6b7280' }}>Active</div>
                </div>
                <div style={{
                    background: '#fff', borderRadius: '12px', padding: '20px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.08)', border: '1px solid #f3f4f6',
                }}>
                    <div style={{ fontSize: '24px', fontWeight: 700, color: '#9ca3af' }}>{inactiveStores.length}</div>
                    <div style={{ fontSize: '13px', color: '#6b7280' }}>Inactive</div>
                </div>
            </div>

            <Card noPadding>
                <Table
                    data={stores}
                    columns={columns}
                    isLoading={loading}
                    getRowId={(row) => String(row._id ?? (row as any).id ?? '')}
                />
            </Card>
        </div>
    );
};

export default PartnerStores;
