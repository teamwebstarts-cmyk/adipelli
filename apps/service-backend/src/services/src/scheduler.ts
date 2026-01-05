import cron from 'node-cron';
import { Models } from '../../models/src';
import logger from '../../utils/src/logger';

export const startScheduler = (models: Models) => {
    logger.info('[Scheduler] Initializing campaign scheduler...');

    // Run every hour at minute 0
    cron.schedule('0 * * * *', async () => {
        logger.info('[Scheduler] Running hourly campaign status check...');
        try {
            const now = new Date();

            // 1. Activate campaigns: approved -> running
            // status is approved AND startAt <= now
            const toActivate = await models.adCampaign.find({
                status: 'approved',
                startAt: { $lte: now }
            });

            if (toActivate.length > 0) {
                logger.info(`[Scheduler] Found ${toActivate.length} campaigns to activate.`);
                for (const campaign of toActivate) {
                    campaign.status = 'running';
                    await campaign.save();
                    logger.info(`[Scheduler] Activated campaign: ${campaign._id} (${campaign.name})`);
                }
            }

            // 2. End campaigns: running -> ended
            // status is running AND endAt <= now
            const toEnd = await models.adCampaign.find({
                status: 'running',
                endAt: { $lte: now }
            });

            if (toEnd.length > 0) {
                logger.info(`[Scheduler] Found ${toEnd.length} campaigns to end.`);
                for (const campaign of toEnd) {
                    campaign.status = 'ended';
                    await campaign.save();
                    logger.info(`[Scheduler] Ended campaign: ${campaign._id} (${campaign.name})`);
                }
            }

        } catch (error) {
            logger.error('[Scheduler] Error running campaign status check:', error);
        }
    });

    logger.info('[Scheduler] Campaign scheduler started.');
};
