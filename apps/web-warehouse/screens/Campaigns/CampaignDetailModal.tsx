
import React from 'react';
import type { IAdCampaign } from '@adipeli/shared-types/src/adCampaign';
import { X, Calendar, Target, Globe, Layout, MousePointer, Activity, ExternalLink } from 'lucide-react';

import BannerPreview from '../../components/BannerPreview';
import styles from './CampaignDetailModal.module.css';

interface CampaignDetailModalProps {
    campaign: IAdCampaign<string>;
    onClose: () => void;
}

const CampaignDetailModal: React.FC<CampaignDetailModalProps> = ({ campaign, onClose }) => {
    // Construct a config for display: use existing bannerConfig, or fallback to legacy creative image
    const displayConfig = campaign.bannerConfig || (campaign.creatives?.[0] ? {
        backgroundImage: campaign.creatives[0],
        title: campaign.name,
        description: "",
        alignment: 'center' as const
    } : null);

    return (
        <div className={styles.overlay}>
            <div className={styles.modal}>
                <div className={styles.header}>
                    <h2>Campaign Details</h2>
                    <button onClick={onClose} className={styles.closeButton}>
                        <X size={24} />
                    </button>
                </div>
                
                <div className={styles.content}>
                    {/* Banner Section - Top Visual */}
                    <div className={styles.bannerSection}>
                        {displayConfig ? (
                            <div className={styles.previewContainer}>
                                <BannerPreview config={displayConfig} variant="compact" />
                            </div>
                        ) : (
                            <div className={styles.noBanner}>No banner configured</div>
                        )}
                    </div>

                    <div className={styles.gridContainer}>
                        {/* Info Column */}
                        <div className={styles.column}>
                             <div className={styles.card}>
                                <div className={styles.cardHeader}>
                                    <Activity size={18} className="text-gray-400" />
                                    <h3>Campaign Overview</h3>
                                </div>
                                <div className={styles.fieldGroup}>
                                    <div className={styles.row}>
                                        <strong>Name</strong> <span>{campaign.name}</span>
                                    </div>
                                    <div className={styles.row}>
                                        <strong>Status</strong> 
                                        <span className={`${styles.statusBadge} ${styles[`status_${campaign.status}`]}`}>
                                            {campaign.status?.replace('_', ' ')}
                                        </span>
                                    </div>
                                    <div className={styles.row}>
                                        <strong>Destination</strong> 
                                        {campaign.conversionUrl ? (
                                            <a href={campaign.conversionUrl} target="_blank" rel="noreferrer" className={styles.visitButton}>
                                                Visit Link <ExternalLink size={12} />
                                            </a>
                                        ) : <span>-</span>}
                                    </div>
                                </div>
                             </div>

                             <div className={styles.card}>
                                <div className={styles.cardHeader}>
                                    <Activity size={18} className="text-gray-400" />
                                    <h3>Performance</h3>
                                </div>
                                <div className={styles.metricsGrid}>
                                    <div className={styles.metricItem}>
                                        <label>Impressions</label>
                                        <span>{campaign.metrics?.impressions || 0}</span>
                                    </div>
                                    <div className={styles.metricItem}>
                                        <label>Clicks</label>
                                        <span>{campaign.metrics?.clicks || 0}</span>
                                    </div>
                                    <div className={styles.metricItem}>
                                        <label>Conversions</label>
                                        <span>{campaign.metrics?.conversions || 0}</span>
                                    </div>
                                </div>
                             </div>
                        </div>

                        {/* Target Column */}
                        <div className={styles.column}>
                             <div className={styles.card}>
                                <div className={styles.cardHeader}>
                                    <Target size={18} className="text-gray-400" />
                                    <h3>Targeting</h3>
                                </div>
                                <div className={styles.fieldGroup}>
                                    <div className={styles.field}>
                                        <label>Audience</label>
                                        <div className={styles.tags}>
                                            {(campaign.target?.audience as unknown as string[])?.map(a => (
                                                <span key={a} className={styles.tag}>{a}</span>
                                            ))}
                                        </div>
                                    </div>
                                    <div className={styles.field}>
                                        <label>Categories</label>
                                        <div className={styles.tags}>
                                            {campaign.target?.categories?.map(c => (
                                                <span key={c} className={styles.tag}>{c}</span>
                                            ))}
                                        </div>
                                    </div>
                                    <div className={styles.field}>
                                        <label>Regions</label>
                                        <div className={styles.tags}>
                                            {campaign.target?.regions?.map(r => (
                                                <span key={r} className={styles.tag}>{r}</span>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                             </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CampaignDetailModal;
