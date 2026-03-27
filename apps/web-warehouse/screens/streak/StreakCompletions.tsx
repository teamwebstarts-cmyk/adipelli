import React, { useEffect, useState, useCallback } from 'react';
import { Coffee, CheckCircle, RefreshCw, Award, TrendingUp, Clock } from 'lucide-react';
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Loader } from '../../components/common/Loader';
import { Modal } from '../../components/common/Modal';
import { streakService, type StreakCompletion, type OwnerActivity } from '../../services/streak';
import toast from 'react-hot-toast';

const StreakCompletions: React.FC = () => {
    const [completions, setCompletions] = useState<StreakCompletion[]>([]);
    const [activity, setActivity] = useState<OwnerActivity | null>(null);
    const [loading, setLoading] = useState(true);
    const [confirmModal, setConfirmModal] = useState<{ open: boolean; record: StreakCompletion | null }>({ open: false, record: null });
    const [confirming, setConfirming] = useState(false);

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const [completionsData, activityData] = await Promise.all([
                streakService.getOwnerCompletions(),
                streakService.getOwnerActivity(),
            ]);
            setCompletions(completionsData);
            setActivity(activityData);
        } catch (error) {
            toast.error('Failed to load streak data');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleConfirmReward = async () => {
        if (!confirmModal.record) return;
        try {
            setConfirming(true);
            const result = await streakService.confirmReward(confirmModal.record._id);
            if (result.success) {
                toast.success('Reward confirmed! Customer has been notified.');
                setConfirmModal({ open: false, record: null });
                fetchData();
            } else {
                toast.error(result.message || 'Failed to confirm reward');
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to confirm reward');
        } finally {
            setConfirming(false);
        }
    };

    if (loading) {
        return <Loader message="Loading streak completions..." centered />;
    }

    const pendingCompletions = completions.filter(c => c.status === 'completed');
    const redeemedCompletions = completions.filter(c => c.status === 'redeemed');

    return (
        <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
            <SectionHeader title="Streak Completions" breadcrumb="Loyalty / Completions">
                <button
                    onClick={fetchData}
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

            {/* Activity Stats */}
            {activity && (
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: '16px',
                    marginTop: '20px',
                    marginBottom: '24px',
                }}>
                    <div style={{
                        background: '#fff', borderRadius: '12px', padding: '18px',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.06)', border: '1px solid #f3f4f6',
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                            <Clock size={16} color="#3B82F6" />
                            <span style={{ fontSize: '12px', color: '#6b7280' }}>Scans Today</span>
                        </div>
                        <div style={{ fontSize: '24px', fontWeight: 700, color: '#111827' }}>
                            {activity.stats.scansToday}
                        </div>
                    </div>
                    <div style={{
                        background: '#fff', borderRadius: '12px', padding: '18px',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.06)', border: '1px solid #f3f4f6',
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                            <TrendingUp size={16} color="#22C55E" />
                            <span style={{ fontSize: '12px', color: '#6b7280' }}>Active Streaks</span>
                        </div>
                        <div style={{ fontSize: '24px', fontWeight: 700, color: '#111827' }}>
                            {activity.stats.activeStreaks}
                        </div>
                    </div>
                    <div style={{
                        background: '#fff', borderRadius: '12px', padding: '18px',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.06)', border: '1px solid #f3f4f6',
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                            <Award size={16} color="#F97316" />
                            <span style={{ fontSize: '12px', color: '#6b7280' }}>Total Redeemed</span>
                        </div>
                        <div style={{ fontSize: '24px', fontWeight: 700, color: '#111827' }}>
                            {activity.stats.completedRewards}
                        </div>
                    </div>
                </div>
            )}

            {/* Pending Completions — Main Action Area */}
            <Card title={`Pending Rewards (${pendingCompletions.length})`}>
                {pendingCompletions.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '40px 20px', color: '#9ca3af' }}>
                        <Coffee size={40} style={{ marginBottom: '12px', opacity: 0.4 }} />
                        <p style={{ fontSize: '15px', fontWeight: 500, color: '#6b7280' }}>No pending rewards</p>
                        <p style={{ fontSize: '13px' }}>When customers complete their 7-day streak, they'll appear here.</p>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {pendingCompletions.map((record) => (
                            <div key={record._id} style={{
                                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                padding: '16px', borderRadius: '10px',
                                border: '1px solid #dcfce7', background: '#f0fdf4',
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                    <div style={{
                                        width: '44px', height: '44px', borderRadius: '50%',
                                        background: '#166534', color: '#fff',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        fontSize: '16px', fontWeight: 700,
                                    }}>
                                        {(record.userId?.name || '?')[0].toUpperCase()}
                                    </div>
                                    <div>
                                        <div style={{ fontWeight: 600, fontSize: '15px', color: '#111827' }}>
                                            {record.userId?.name || 'Unknown Customer'}
                                        </div>
                                        <div style={{ fontSize: '13px', color: '#6b7280' }}>
                                            {record.userId?.email}
                                            {record.userId?.phone ? ` · ${record.userId.phone}` : ''}
                                        </div>
                                        <div style={{ fontSize: '12px', color: '#16a34a', marginTop: '2px' }}>
                                            Completed 7-day streak at {record.storeId?.name}
                                        </div>
                                    </div>
                                </div>
                                <Button
                                    variant="primary"
                                    size="sm"
                                    icon={<CheckCircle size={14} />}
                                    style={{ background: '#166534', borderColor: '#166534' }}
                                    onClick={() => setConfirmModal({ open: true, record })}
                                >
                                    Confirm — Coffee Given
                                </Button>
                            </div>
                        ))}
                    </div>
                )}
            </Card>

            {/* Previously Redeemed */}
            {redeemedCompletions.length > 0 && (
                <div style={{ marginTop: '24px' }}>
                    <Card title={`Previously Redeemed (${redeemedCompletions.length})`}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {redeemedCompletions.slice(0, 20).map((record) => (
                                <div key={record._id} style={{
                                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                    padding: '12px 16px', borderRadius: '8px',
                                    border: '1px solid #f3f4f6', background: '#fafafa',
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <div style={{
                                            width: '36px', height: '36px', borderRadius: '50%',
                                            background: '#e5e7eb', color: '#6b7280',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            fontSize: '14px', fontWeight: 600,
                                        }}>
                                            {(record.userId?.name || '?')[0].toUpperCase()}
                                        </div>
                                        <div>
                                            <div style={{ fontWeight: 500, fontSize: '14px', color: '#374151' }}>
                                                {record.userId?.name || 'Unknown'}
                                            </div>
                                            <div style={{ fontSize: '12px', color: '#9ca3af' }}>
                                                {record.storeId?.name} · Cycle #{record.totalCompletedCycles}
                                            </div>
                                        </div>
                                    </div>
                                    <span style={{
                                        padding: '3px 10px', borderRadius: '4px', fontSize: '11px',
                                        fontWeight: 600, textTransform: 'uppercase',
                                        background: '#dcfce7', color: '#166534',
                                    }}>
                                        Redeemed
                                    </span>
                                </div>
                            ))}
                        </div>
                    </Card>
                </div>
            )}

            {/* Confirmation Modal */}
            <Modal
                isOpen={confirmModal.open}
                onClose={() => !confirming && setConfirmModal({ open: false, record: null })}
                title="Confirm Free Coffee"
                size="sm"
            >
                {confirmModal.record && (
                    <div style={{ padding: '0 0 10px 0' }}>
                        <div style={{
                            textAlign: 'center', padding: '20px 0',
                        }}>
                            <Coffee size={40} color="#166534" style={{ marginBottom: '12px' }} />
                            <p style={{ fontSize: '15px', fontWeight: 600, color: '#111827', margin: '0 0 8px 0' }}>
                                Give free coffee to {confirmModal.record.userId?.name}?
                            </p>
                            <p style={{ fontSize: '13px', color: '#6b7280', margin: 0 }}>
                                This confirms the reward for completing their 7-day streak at {confirmModal.record.storeId?.name}.
                                The customer will be notified and their streak will reset.
                            </p>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '16px' }}>
                            <Button
                                variant="ghost"
                                onClick={() => setConfirmModal({ open: false, record: null })}
                                disabled={confirming}
                            >
                                Cancel
                            </Button>
                            <Button
                                variant="primary"
                                icon={<CheckCircle size={14} />}
                                style={{ background: '#166534', borderColor: '#166534' }}
                                onClick={handleConfirmReward}
                                disabled={confirming}
                            >
                                {confirming ? 'Confirming...' : 'Confirm — Coffee Given'}
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default StreakCompletions;
