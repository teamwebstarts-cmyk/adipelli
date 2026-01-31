import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { campaignService } from '../../services/campaign';
import type { IAdCampaign } from '@adipeli/shared-types/src/adCampaign';
import { useSession } from '../../contexts/SessionContext';
import { Loader } from '../../components/common/Loader';
import { Button } from '../../components/common/Button';
import { 
    ArrowLeft, Edit, Trash2, Calendar, DollarSign, 
    Target, Image as ImageIcon, ExternalLink, Activity, Globe
} from 'lucide-react';
import BannerPreview from '../../components/BannerPreview';
import toast from 'react-hot-toast';
import styles from './CampaignDetails.module.css';

const CampaignDetails: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user } = useSession();
    const [campaign, setCampaign] = useState<IAdCampaign<string> | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (id) {
            loadCampaign(id);
        }
    }, [id]);

    const loadCampaign = async (campaignId: string) => {
        try {
            setLoading(true);
            const data = await campaignService.getById(campaignId);
            setCampaign(data);
        } catch (error) {
            console.error("Failed to load campaign", error);
            toast.error("Failed to load campaign details");
            navigate('/campaigns');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!campaign?._id) return;
        if (!window.confirm('Are you sure you want to delete this campaign?')) return;
        
        try {
            await campaignService.delete(campaign._id);
            toast.success('Campaign deleted successfully');
            navigate('/campaigns');
        } catch (error) {
            toast.error('Failed to delete campaign');
        }
    };

    if (loading) return <Loader centered />;
    if (!campaign) return <div className="p-8 text-center text-gray-500">Campaign not found</div>;

    const isOwner = (typeof campaign.creatorId === 'object' ? (campaign.creatorId as any)._id : campaign.creatorId) === user?._id;
    const status = campaign.status || 'pending_approval';

    // Helper to format date
    const formatDate = (dateString?: Date | string) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    return (
        <div className={styles.container}>
            {/* Header Navigation */}
            <div className={styles.header}>
                <div className={styles.backButton} onClick={() => navigate('/campaigns')}>
                    <ArrowLeft size={16} /> Back to Campaigns
                </div>
                
                <div className={styles.titleSection}>
                    <div className={styles.titleContent}>
                        <h1>{campaign.name}</h1>
                        <span className={`${styles.statusBadge} ${styles[`status_${status}`]}`}>
                            {status.replace('_', ' ')}
                        </span>
                    </div>

                    {isOwner && (
                        <div className={styles.actions}>
                            <Button 
                                variant="outline" 
                                icon={<Edit size={16} />} 
                                onClick={() => navigate(`/campaigns/${campaign._id}/edit`)}
                            >
                                Edit Campaign
                            </Button>
                            <Button 
                                variant="ghost" 
                                className="text-red-600 hover:bg-red-50"
                                icon={<Trash2 size={16} />} 
                                onClick={handleDelete}
                            >
                                Delete
                            </Button>
                        </div>
                    )}
                </div>
            </div>

            {/* Dashboard Grid */}
            <div className={styles.grid}>
                {/* Left Column: Overview & Targeting */}
                <div className="flex flex-col gap-6">
                    {/* Financial Overview */}
                    <div className={styles.card}>
                        <div className={styles.cardHeader}>
                            <div className={styles.iconBox}><Activity size={20} /></div>
                            <h3 className={styles.cardTitle}>Overview</h3>
                        </div>
                        <div className={styles.fieldGrid}>
                            <div className={styles.field}>
                                <span className={styles.label}>Start Date</span>
                                <span className={styles.value}>{formatDate(campaign.startAt)}</span>
                            </div>
                            <div className={styles.field}>
                                <span className={styles.label}>End Date</span>
                                <span className={styles.value}>{formatDate(campaign.endAt)}</span>
                            </div>
                        </div>
                    </div>

                    {/* Targeting Details */}
                    <div className={styles.card}>
                        <div className={styles.cardHeader}>
                            <div className={styles.iconBox}><Target size={20} /></div>
                            <h3 className={styles.cardTitle}>Targeting Configuration</h3>
                        </div>
                        <div className="flex flex-col gap-4">
                            <div className={styles.field}>
                                <span className={styles.label}>Target Audience</span>
                                <div className={styles.chips}>
                                    {(campaign.target?.audience as unknown as string[])?.map((aud, i) => (
                                        <span key={i} className={styles.chip}>{aud}</span>
                                    )) || <span className={styles.value}>All Audiences</span>}
                                </div>
                            </div>
                            <div className={styles.field}>
                                <span className={styles.label}>Categories</span>
                                <div className={styles.chips}>
                                    {campaign.target?.categories?.map((cat, i) => (
                                        <span key={i} className={styles.chip}>{cat}</span>
                                    )) || <span className={styles.value}>All Categories</span>}
                                </div>
                            </div>
                            <div className={styles.field}>
                                <span className={styles.label}>Target Regions</span>
                                <div className={styles.chips}>
                                    {campaign.target?.regions?.map((reg, i) => (
                                        <span key={i} className={styles.chip}>{reg}</span>
                                    )) || <span className={styles.value}>All Regions</span>}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column: Creative */}
                <div className="flex flex-col gap-6">
                    <div className={styles.card}>
                        <div className={styles.cardHeader}>
                            <div className={styles.iconBox}><ImageIcon size={20} /></div>
                            <h3 className={styles.cardTitle}>Banner Preview</h3>
                        </div>
                        
                        <div className={styles.field}>
                            <span className={styles.label}>Destination</span>
                            {campaign.conversionUrl ? (
                                <a 
                                    href={campaign.conversionUrl} 
                                    target="_blank" 
                                    rel="noreferrer" 
                                    className={`${styles.visitButton}`}
                                >
                                    Visit Target Page <ExternalLink size={14} />
                                </a>
                            ) : (
                                <span className={styles.value}>No destination URL set</span>
                            )}
                        </div>

                        <div className="mt-6">
                            {campaign.bannerConfig ? (
                                <div className={styles.previewContainer}>
                                    <BannerPreview config={campaign.bannerConfig} />
                                </div>
                            ) : (
                                <div className="p-8 bg-gray-50 rounded-lg text-center text-gray-500 text-sm">
                                    No banner configuration available
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CampaignDetails;
