import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Edit, Trash2, Search } from 'lucide-react';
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

    const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');

    useEffect(() => {
        if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
        searchDebounceRef.current = setTimeout(() => {
            setDebouncedSearchTerm(searchTerm);
            setCurrentPage(1);
        }, 300);
        return () => { if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current); };
    }, [searchTerm]);

    const fetchCampaigns = useCallback(async () => {
        try {
            setLoading(true);
            const filters: any = {};
            if (statusFilter !== 'ALL') filters.status = statusFilter;
            if (debouncedSearchTerm.trim()) filters.name = debouncedSearchTerm.trim();
            const data = await campaignService.getAll(filters);
            setCampaigns(data);
        } catch (error) {
            toast.error('Failed to load campaigns');
            console.error(error);
            setCampaigns([]);
        } finally {
            setLoading(false);
        }
    }, [statusFilter, debouncedSearchTerm]);

    useEffect(() => {
        fetchCampaigns();
    }, [fetchCampaigns]);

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

    // Derived State (search and status applied server-side; only sort client-side)
    const processedCampaigns = useMemo(() => {
        let data = [...campaigns];

        if (sortConfig) {
            data = [...data].sort((a, b) => {
                let aValue: any = '';
                let bValue: any = '';

                if (sortConfig.key === 'name') {
                    aValue = a.name.toLowerCase();
                    bValue = b.name.toLowerCase();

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

    // Columns Configuration
    const columns: Column<IAdCampaign>[] = [
        {
            header: 'Campaign Name',
            accessorKey: 'name',
            sortable: true,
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
            header: 'Start Date',
            accessorKey: 'startAt',
            sortable: true,
            cell: (row) => (
                <div style={{ fontSize: '14px', color: '#374151' }}>
                    {row.startAt ? new Date(row.startAt).toLocaleDateString() : '-'}
                </div>
            )
        },
        {
            header: 'End Date',
            accessorKey: 'endAt',
            sortable: true,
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
                        sortColumn={sortConfig?.key}
                        sortDirection={sortConfig?.direction}
                        onSort={handleSort}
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

            {isDetailModalOpen && selectedCampaign && (
                <CampaignDetailModal
                    campaign={selectedCampaign}
                    onClose={() => setIsDetailModalOpen(false)}
                />
            )}
        </div>
    );
};

export default CampaignList;
