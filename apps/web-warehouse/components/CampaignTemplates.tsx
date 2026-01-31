import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { campaignService } from '../../services/campaign';
import type { IAdCampaign } from '@adipeli/shared-types/src/adCampaign';
import { Card } from './common/Card';
import SectionHeader from './Header/SectionHeader';
import BannerPreview from './BannerPreview';
import { Button } from './common/Button';
import toast from 'react-hot-toast';

const CampaignTemplates: React.FC = () => {
    const navigate = useNavigate();
    const [campaigns, setCampaigns] = useState<IAdCampaign[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadCampaigns();
    }, []);

    const loadCampaigns = async () => {
        try {
            const data = await campaignService.getAll(); // Assuming getAll returns valid campaigns
            // Filter only those with bannerConfig
            const templates = data.filter((c: IAdCampaign) => c.bannerConfig);
            setCampaigns(templates);
        } catch (error) {
            console.error('Failed to load campaigns', error);
            toast.error('Failed to load templates');
        } finally {
            setLoading(false);
        }
    };

    const handleUseTemplate = (campaign: IAdCampaign) => {
        // Navigate to create page with template data
        navigate('/campaigns/news', { state: { template: campaign.bannerConfig } });
    };

    if (loading) return <div>Loading templates...</div>;

    return (
        <div className="p-6">
            <SectionHeader
                title="Design Templates"
                breadcrumb="Templates"
            />
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
                {campaigns.map((campaign) => (
                    <Card key={campaign._id as string} className="flex flex-col h-full">
                        <div className="flex-grow">
                             <h3 className="text-lg font-semibold mb-2">{campaign.name}</h3>
                             <div className="border rounded overflow-hidden mb-4 transform scale-95 origin-top-left">
                                <BannerPreview config={campaign.bannerConfig} />
                             </div>
                        </div>
                        <div className="mt-4 pt-4 border-t flex justify-end">
                            <Button variant="outline" onClick={() => handleUseTemplate(campaign)}>
                                Use Template
                            </Button>
                        </div>
                    </Card>
                ))}
                {campaigns.length === 0 && (
                    <div className="col-span-full text-center text-gray-500 py-10">
                        No templates found. Create a campaign with a banner design to see it here.
                    </div>
                )}
            </div>
        </div>
    );
};

export default CampaignTemplates;
