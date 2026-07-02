import cron from 'node-cron';
import { Models } from '../../models/src';
import logger from '../../utils/src/logger';
import { getTodayInTimezone, isConsecutiveDay } from './streakService';

const STREAK_REWARD_EXPIRY_DAYS = parseInt(
    process.env.STREAK_REWARD_EXPIRY_DAYS || '90',
    10
);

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

    cron.schedule('0 1 * * *', async () => {
        logger.info('[Scheduler] Running daily Coffee Streak maintenance...');
        try {
            const activeStreaks = await models.streakRecord
                .find({ status: 'active', lastScanDate: { $exists: true, $ne: null } })
                .populate('userId', 'timezone');

            let brokenCount = 0;
            for (const streak of activeStreaks as any[]) {
                const timezone = streak.userId?.timezone;
                const today = getTodayInTimezone(timezone);
                if (
                    streak.lastScanDate &&
                    streak.lastScanDate !== today &&
                    !isConsecutiveDay(streak.lastScanDate, today)
                ) {
                    streak.status = 'broken';
                    streak.currentStreak = 0;
                    await streak.save();
                    brokenCount += 1;
                }
            }

            const expiryCutoff = new Date();
            expiryCutoff.setDate(expiryCutoff.getDate() - STREAK_REWARD_EXPIRY_DAYS);

            const expiredRewards = await models.streakRecord.updateMany(
                {
                    status: 'completed',
                    rewardIssuedAt: { $lte: expiryCutoff },
                },
                {
                    $set: {
                        status: 'expired',
                        currentStreak: 0,
                    },
                    $unset: { rewardCode: 1 },
                }
            );

            logger.info('[Scheduler] Coffee Streak maintenance complete.', {
                brokenCount,
                expiredRewards: expiredRewards.modifiedCount || 0,
            });
        } catch (error) {
            logger.error('[Scheduler] Error running Coffee Streak maintenance:', error);
        }
    });

    logger.info('[Scheduler] Coffee Streak scheduler started.');
};
