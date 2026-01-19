import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Edit, Trash2, Search, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { campaignService } from '../../services/campaign';
import type { IAdCampaign } from '@adipeli/shared-types/src/adCampaign';
import { AD_CAMPAIGN_STATUSES } from '@adipeli/shared-types/src/adCampaign';
import toast from 'react-hot-toast';
import styles from './CampaignList.module.css';

// Shared Components
import SectionHeader from '../../components/Header/SectionHeader';
import { Card } from '../../components/common/Card';
import { Table, type Column } from '../../components/common/Table';
import { Pagination } from '../../components/common/Pagination';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Select } from '../../components/common/Select';
import CampaignDetailModal from './CampaignDetailModal';
import { useSession } from '../../contexts/SessionContext';
import { Loader } from '../../components/common/Loader';

const CampaignList: React.FC = () => {
    const navigate = useNavigate();
    const { user } = useSession();
    const [campaigns, setCampaigns] = useState<IAdCampaign[]>([]);
    const [loading, setLoading] = useState(true);

    // Modal State
    const [selectedCampaign, setSelectedCampaign] = useState<IAdCampaign<string> | null>(null);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

    // Filter & Pagination States
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('ALL');
    const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' } | null>(null);
    const [pageSize, setPageSize] = useState(10);
    const [currentPage, setCurrentPage] = useState(1);

    const fetchCampaigns = async () => {
        try {
            setLoading(true);
            const data = await campaignService.getAll();
            setCampaigns(data);
        } catch (error) {
            toast.error('Failed to load campaigns');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCampaigns();
    }, []);

    const handleDelete = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation(); // Prevent row click
        if (!window.confirm('Are you sure you want to delete this campaign?')) return;
        try {
            await campaignService.delete(id);
            toast.success('Campaign deletion requested');
            fetchCampaigns();
        } catch (error) {
            toast.error('Failed to delete campaign');
        }
    };

    const handleSort = (key: string) => {
        let direction: 'asc' | 'desc' = 'asc';
        if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key, direction });
    };

    // Derived State
    const processedCampaigns = useMemo(() => {
        let data = campaigns.filter(c => {
            const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
            return matchesSearch && matchesStatus;
        });

        if (sortConfig) {
            data = [...data].sort((a, b) => {
                let aValue: any = '';
                let bValue: any = '';

                if (sortConfig.key === 'name') {
                    aValue = a.name.toLowerCase();
                    bValue = b.name.toLowerCase();
                } else if (sortConfig.key === 'budget') {
                    aValue = a.budget || 0;
                    bValue = b.budget || 0;
                } else if (sortConfig.key === 'startAt') {
                    aValue = new Date(a.startAt || 0).getTime();
                    bValue = new Date(b.startAt || 0).getTime();
                } else if (sortConfig.key === 'endAt') {
                    aValue = new Date(a.endAt || 0).getTime();
                    bValue = new Date(b.endAt || 0).getTime();
                }

                if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
                if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
                return 0;
            });
        } else {
            // Default sort: Newest first
            data = [...data].sort((a, b) => new Date(b.startAt || 0).getTime() - new Date(a.startAt || 0).getTime());
        }

        return data;
    }, [campaigns, searchTerm, statusFilter, sortConfig]);

    const paginatedCampaigns = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return processedCampaigns.slice(start, start + pageSize);
    }, [processedCampaigns, currentPage, pageSize]);

    const handleRowClick = (campaign: IAdCampaign<string>) => {
        setSelectedCampaign(campaign);
        setIsDetailModalOpen(true);
    };

    const SortIcon = ({ columnKey }: { columnKey: string }) => {
        if (sortConfig?.key !== columnKey) return <ArrowUpDown size={14} style={{ marginLeft: 6, opacity: 0.3 }} />;
        return sortConfig.direction === 'asc'
            ? <ArrowUp size={14} style={{ marginLeft: 6, color: '#4f46e5' }} />
            : <ArrowDown size={14} style={{ marginLeft: 6, color: '#4f46e5' }} />;
    };

    // Columns Configuration
    const columns: Column<IAdCampaign>[] = [
        {
            header: (
                <div style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }} onClick={() => handleSort('name')}>
                    Campaign Name <SortIcon columnKey="name" />
                </div>
            ),
            accessorKey: 'name',
            cell: (row) => (
                <div style={{ fontWeight: 500, color: '#111827' }}>{row.name}</div>
            )
        },
        {
            header: 'Status',
            cell: (row) => (
                <span className={`${styles.status} ${styles[row.status || 'pending_approval']}`}>
                    {row.status?.replace('_', ' ') || 'PENDING'}
                </span>
            )
        },
        {
            header: (
                <div style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }} onClick={() => handleSort('budget')}>
                    Budget <SortIcon columnKey="budget" />
                </div>
            ),
            accessorKey: 'budget',
            cell: (row) => `$${row.budget?.toLocaleString()}`
        },
        {
            header: (
                <div style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }} onClick={() => handleSort('startAt')}>
                    Start Date <SortIcon columnKey="startAt" />
                </div>
            ),
            cell: (row) => (
                <div style={{ fontSize: '14px', color: '#374151' }}>
                    {row.startAt ? new Date(row.startAt).toLocaleDateString() : '-'}
                </div>
            )
        },
        {
            header: (
                <div style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }} onClick={() => handleSort('endAt')}>
                    End Date <SortIcon columnKey="endAt" />
                </div>
            ),
            cell: (row) => (
                <div style={{ fontSize: '14px', color: '#374151' }}>
                    {row.endAt ? new Date(row.endAt).toLocaleDateString() : '-'}
                </div>
            )
        },
        {
            header: 'Actions',
            align: 'right',
            cell: (row) => {
                const campaignWithCreator = row as IAdCampaign & { creatorId?: string | { _id: string } };
                const creatorId = typeof campaignWithCreator.creatorId === 'object' && campaignWithCreator.creatorId !== null ? (campaignWithCreator.creatorId as any)._id : campaignWithCreator.creatorId;
                const isOwner = user?._id === creatorId;

                if (!isOwner) return null;

                return (
                    <div className={styles.actions}>
                        <Button
                            size="sm"
                            variant="ghost"
                            className={styles.editBtn}
                            icon={<Edit size={16} />}
                            onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/campaigns/${row._id}`);
                            }}
                        />
                        <Button
                            size="sm"
                            variant="ghost"
                            className={styles.deleteBtn}
                            icon={<Trash2 size={16} />}
                            onClick={(e) => handleDelete(row._id!, e)}
                        />
                    </div>
                );
            }
        }
    ];

    const statusOptions = [
        { value: 'ALL', label: 'All Status' },
        ...AD_CAMPAIGN_STATUSES.map(s => ({ value: s, label: s.replace('_', ' ').toUpperCase() }))
    ];

    return (
        <div className={styles.page}>

            <SectionHeader
                title="Campaigns"
                breadcrumb="Campaign List"
            />

            <Card noPadding>
                <div className={styles.filters}>
                    <div className={styles.filtersContainer}>
                        <div className={styles.leftControls}>
                            <div className={styles.searchWrapper}>
                                <Input
                                    placeholder="Search campaigns..."
                                    icon={<Search size={16} />}
                                    value={searchTerm}
                                    onChange={(e) => {
                                        setSearchTerm(e.target.value);
                                        setCurrentPage(1); // Reset page on search
                                    }}
                                    fullWidth
                                    style={{ marginBottom: 0 }}
                                />
                            </div>
                            <div className={styles.filterItem}>
                                <Select
                                    label=""
                                    name="status"
                                    value={statusFilter}
                                    options={statusOptions}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    fullWidth
                                    style={{ marginBottom: 0 }}
                                />
                            </div>
                        </div>

                        <Button
                            variant="primary"
                            icon={<Plus size={18} />}
                            onClick={() => navigate('/campaigns/new')}
                        >
                            New Campaign
                        </Button>
                    </div>
                </div>

                <div className={styles.desktopView}>
                    <Table
                        data={paginatedCampaigns}
                        columns={columns}
                        isLoading={loading}
                        onRowClick={handleRowClick}
                    />
                </div>

                <div className={styles.mobileView}>
                    {loading ? (
                        <div className="p-8"><Loader centered message="Loading campaigns..." /></div>
                    ) : (
                        <div className={styles.cardGrid}>
                            {paginatedCampaigns.map((campaign) => (
                                <div
                                    key={campaign._id}
                                    className={`${styles.mobileCard} ${styles.clickable}`}
                                    onClick={() => handleRowClick(campaign)}
                                >
                                    <div className={styles.cardHeader}>
                                        <div className={styles.cardTitle}>{campaign.name}</div>
                                        <span className={`${styles.status} ${styles[campaign.status || 'pending_approval']}`}>
                                            {campaign.status?.replace('_', ' ') || 'PENDING'}
                                        </span>
                                    </div>
                                    <div className={styles.cardBody}>
                                        <div className={styles.cardRow}>
                                            <span className={styles.cardLabel}>Budget</span>
                                            <span className={styles.cardValue}>${campaign.budget?.toLocaleString()}</span>
                                        </div>
                                        <div className={styles.cardRow}>
                                            <span className={styles.cardLabel}>Start Date</span>
                                            <span className={styles.cardValue}>{campaign.startAt ? new Date(campaign.startAt).toLocaleDateString() : '-'}</span>
                                        </div>
                                        <div className={styles.cardRow}>
                                            <span className={styles.cardLabel}>End Date</span>
                                            <span className={styles.cardValue}>{campaign.endAt ? new Date(campaign.endAt).toLocaleDateString() : '-'}</span>
                                        </div>

                                        {/* Mobile Actions */}
                                        {(() => {
                                            const campaignWithCreator = campaign as IAdCampaign & { creatorId?: string | { _id: string } };
                                            const creatorId = typeof campaignWithCreator.creatorId === 'object' && campaignWithCreator.creatorId !== null ? (campaignWithCreator.creatorId as any)._id : campaignWithCreator.creatorId;
                                            return creatorId === user?._id;
                                        })() && (
                                            <div className={styles.cardActions}>
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    className={styles.editBtn}
                                                    icon={<Edit size={16} />}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        navigate(`/campaigns/${campaign._id}`);
                                                    }}
                                                >
                                                    Edit
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    className={styles.deleteBtn}
                                                    icon={<Trash2 size={16} />}
                                                    onClick={(e) => handleDelete(campaign._id!, e)}
                                                >
                                                    Delete
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <Pagination
                    currentPage={currentPage}
                    totalPages={Math.ceil(processedCampaigns.length / pageSize)}
                    totalItems={processedCampaigns.length}
                    pageSize={pageSize}
                    onPageSizeChange={setPageSize}
                    onPageChange={setCurrentPage}
                />
            </Card>

            {selectedCampaign && (
                <CampaignDetailModal
                    campaign={selectedCampaign}
                    isOpen={isDetailModalOpen}
                    onClose={() => setIsDetailModalOpen(false)}
                />
            )}
        </div>
    );
};

export default CampaignList;
