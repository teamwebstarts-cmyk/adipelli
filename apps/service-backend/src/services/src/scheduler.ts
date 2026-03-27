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

    // ===== Coffee Streak Cron Jobs =====

    // Run at 1:00 AM daily — break stale streaks (missed a day)
    cron.schedule('0 1 * * *', async () => {
        logger.info('[Scheduler] Running daily streak expiry check...');
        try {
            // Find active streaks where lastScanDate is older than yesterday
            // We use a conservative approach: any active streak not scanned in 2 days is broken
            const twoDaysAgo = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);

            const staleStreaks = await models.streakRecord.find({
                status: 'active',
                currentStreak: { $gt: 0 },
                lastScanDate: { $lt: twoDaysAgo, $ne: null },
            });

            if (staleStreaks.length > 0) {
                logger.info(`[Scheduler] Found ${staleStreaks.length} broken streaks to reset.`);
                for (const record of staleStreaks) {
                    record.status = 'broken';
                    record.currentStreak = 0;
                    record.streakStartDate = null;
                    await record.save();
                    logger.info(`[Scheduler] Broke streak for user ${record.userId} at store ${record.storeId}`);
                }
            }
        } catch (error) {
            logger.error('[Scheduler] Error running streak expiry check:', error);
        }
    });

    // Run at 2:00 AM daily — expire 90-day old unclaimed rewards (safety net)
    cron.schedule('0 2 * * *', async () => {
        logger.info('[Scheduler] Running streak reward safety-net expiry check...');
        try {
            const ninetyDaysAgo = new Date(Date.now() - 90 * 86400000);

            const expiredRewards = await models.streakRecord.find({
                status: 'completed',
                rewardIssuedAt: { $lt: ninetyDaysAgo, $ne: null },
            });

            if (expiredRewards.length > 0) {
                logger.info(`[Scheduler] Found ${expiredRewards.length} expired reward streaks (90-day safety net).`);
                for (const record of expiredRewards) {
                    record.status = 'expired';
                    await record.save();
                    logger.info(`[Scheduler] Expired 90-day reward for user ${record.userId}`);
                }
            }
        } catch (error) {
            logger.error('[Scheduler] Error running reward expiry check:', error);
        }
    });

    logger.info('[Scheduler] Streak cron jobs registered.');
};
