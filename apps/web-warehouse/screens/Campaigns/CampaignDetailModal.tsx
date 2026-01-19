import React from 'react';
import { X, ExternalLink } from 'lucide-react';
import type { IAdCampaign } from '@adipeli/shared-types/src/adCampaign';
import styles from './CampaignDetailModal.module.css';

interface CampaignDetailModalProps {
    campaign: IAdCampaign<string>;
    isOpen: boolean;
    onClose: () => void;
}

const CampaignDetailModal: React.FC<CampaignDetailModalProps> = ({ campaign, isOpen, onClose }) => {
    if (!isOpen) return null;

    const formatDate = (dateString?: Date | string) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    const formatCurrency = (amount?: number) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            maximumFractionDigits: 0
        }).format(amount || 0);
    };

    // Prevent propagation to avoid closing when clicking inside modal
    const handleModalClick = (e: React.MouseEvent) => {
        e.stopPropagation();
    };

    const handleImageClick = () => {
        if (campaign.creatives && campaign.creatives.length > 0) {
            window.open(campaign.creatives[0], '_blank');
        }
    };

    return (
        <div className={styles.overlay} onClick={onClose}>
            <div className={styles.modal} onClick={handleModalClick}>
                <div className={styles.header}>
                    <h2>Campaign Details</h2>
                    <button className={styles.closeButton} onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>

                <div className={styles.content}>
                    {/* Header Info: Status & Basic */}
                    <div className={styles.section}>
                        <div className={styles.grid}>
                            <div className={styles.field}>
                                <span className={styles.label}>Campaign Name</span>
                                <span className={styles.value}>{campaign.name}</span>
                            </div>
                            <div className={styles.field}>
                                <span className={styles.label}>Status</span>
                                <div>
                                    <span className={`${styles.badge} ${styles[`status_${campaign.status || 'pending_approval'}`]}`}>
                                        {(campaign.status || 'pending_approval').replace('_', ' ')}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Financials & Dates */}
                    <div className={styles.section}>
                        <h3 className={styles.sectionTitle}>Overview</h3>
                        <div className={styles.grid}>
                            <div className={styles.field}>
                                <span className={styles.label}>Budget</span>
                                <span className={styles.value}>{formatCurrency(campaign.budget)}</span>
                            </div>
                            <div className={styles.field}>
                                <span className={styles.label}>Dates</span>
                                <span className={styles.value}>
                                    {formatDate(campaign.startAt)} - {formatDate(campaign.endAt)}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Targeting */}
                    <div className={styles.section}>
                        <h3 className={styles.sectionTitle}>Targeting</h3>
                        <div className={styles.grid}>
                            <div className={styles.field}>
                                <span className={styles.label}>Target Audience</span>
                                <div className={styles.chips}>
                                    {(campaign.target?.audience as unknown as string[])?.map((aud, idx) => (
                                        <span key={idx} className={styles.chip}>{aud.charAt(0).toUpperCase() + aud.slice(1)}</span>
                                    )) || <span className={styles.value}>All</span>}
                                </div>
                            </div>
                            <div className={styles.field}>
                                <span className={styles.label}>Categories</span>
                                <div className={styles.chips}>
                                    {campaign.target?.categories?.map((cat, idx) => (
                                        <span key={idx} className={styles.chip}>{cat}</span>
                                    )) || <span className={styles.value}>All</span>}
                                </div>
                            </div>
                            <div className={styles.field} style={{ gridColumn: 'span 2' }}>
                                <span className={styles.label}>Regions</span>
                                <div className={styles.chips}>
                                    {campaign.target?.regions?.map((region, idx) => (
                                        <span key={idx} className={styles.chip}>{region}</span>
                                    )) || <span className={styles.value}>All</span>}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Creative & Links */}
                    <div className={styles.section}>
                        <h3 className={styles.sectionTitle}>Creative</h3>
                        <div className={styles.field}>
                            <span className={styles.label}>Conversion URL</span>
                            {(campaign as any).conversionUrl ? (
                                <a
                                    href={(campaign as any).conversionUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={styles.link}
                                >
                                    {(campaign as any).conversionUrl} <ExternalLink size={12} style={{ display: 'inline', marginLeft: 4 }} />
                                </a>
                            ) : (
                                <span className={styles.value}>N/A</span>
                            )}
                        </div>

                        {campaign.creatives && campaign.creatives.length > 0 && (
                            <div className={styles.field}>
                                <span className={styles.label}>Campaign Image (Click to open)</span>
                                <div className={styles.imageContainer} onClick={handleImageClick}>
                                    <img
                                        src={campaign.creatives[0]}
                                        alt="Campaign Creative"
                                        className={styles.campaignImage}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CampaignDetailModal;
