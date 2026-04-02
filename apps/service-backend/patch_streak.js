/**
 * patch_streak.js
 * ─────────────────────────────────────────────────────────
 * Finds all ACTIVE streak records for the test customer
 * (+91 9009785315) and patches them to day 6 with
 * lastScanDate = yesterday  →  one more scan completes
 * the streak and generates the real barcode.
 *
 * Run:  node patch_streak.js
 *
 * Pass --day7 flag to jump straight to "completed" + barcode:
 *        node patch_streak.js --day7
 * ─────────────────────────────────────────────────────────
 */

const mongoose = require('mongoose');

const MONGO_URI = 'mongodb://localhost:27017/adipelli';
const TEST_PHONE = '+91 9009785315'; // as stored in DB (with space)

// ── tiny reward-code generator (mirrors the backend) ──────
const REWARD_CHARS = 'ABCDEFGHJKMNPQRSTVWXYZ23456789';
function generateRewardCode() {
  const crypto = require('crypto');
  const bytes = crypto.randomBytes(12);
  return Array.from(bytes).map(b => REWARD_CHARS[b % REWARD_CHARS.length]).join('');
}

// ── "yesterday" in YYYY-MM-DD ─────────────────────────────
function yesterday() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
}

// ── "today" in YYYY-MM-DD ─────────────────────────────────
function today() {
  return new Date().toISOString().split('T')[0];
}

// ── minimal schemas (just what we need) ───────────────────
const UserSchema = new mongoose.Schema({ phone: String, name: String }, { strict: false });
const StreakSchema = new mongoose.Schema({
  userId:               { type: mongoose.Schema.Types.ObjectId },
  storeId:              { type: mongoose.Schema.Types.ObjectId },
  status:               String,
  currentStreak:        Number,
  longestStreak:        Number,
  lastScanDate:         String,
  rewardCode:           String,
  rewardIssuedAt:       Date,
  totalCompletedCycles: Number,
  streakStartDate:      Date,
}, { strict: false });

const jumpToDay7 = process.argv.includes('--day7');

(async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅  Connected to MongoDB\n');

    const User        = mongoose.model('User',        UserSchema,   'users');
    const StreakRecord = mongoose.model('StreakRecord', StreakSchema, 'streakrecords');

    // ── 1. Find the test user ─────────────────────────────
    // Try both phone formats
    const user = await User.findOne({
      phone: { $in: ['+91 9009785315', '+919009785315', '9009785315'] },
    }).lean();

    if (!user) {
      console.error('❌  User not found. Phone formats tried: +91 9009785315 / +919009785315 / 9009785315');
      console.log('\nAll users in DB with a phone number:');
      const allUsers = await User.find({ phone: { $exists: true } }).select('phone name').lean();
      allUsers.forEach(u => console.log(`  - ${u.name || '(no name)'}  →  "${u.phone}"`));
      process.exit(1);
    }

    console.log(`👤  Found user: ${user.name || '(no name)'}  |  _id: ${user._id}  |  phone: "${user.phone}"\n`);

    // ── 2. Find ALL active streak records for this user ───
    const records = await StreakRecord.find({
      userId: user._id,
      status: { $in: ['active', 'completed'] },
    }).lean();

    if (records.length === 0) {
      console.log('⚠️   No active/completed streak records found for this user.');
      console.log('\nAll streak records for this user:');
      const all = await StreakRecord.find({ userId: user._id }).lean();
      if (all.length === 0) {
        console.log('  (none at all — user has never scanned)');
      } else {
        all.forEach(r => {
          console.log(`  storeId: ${r.storeId}  |  status: ${r.status}  |  day: ${r.currentStreak}  |  lastScan: ${r.lastScanDate}`);
        });
      }
      process.exit(0);
    }

    // ── 3. Print current state ────────────────────────────
    console.log(`📋  Found ${records.length} active/completed record(s):\n`);
    records.forEach((r, i) => {
      console.log(`  [${i + 1}] storeId: ${r.storeId}`);
      console.log(`       status:       ${r.status}`);
      console.log(`       currentStreak: ${r.currentStreak}`);
      console.log(`       lastScanDate:  ${r.lastScanDate}`);
      console.log(`       rewardCode:    ${r.rewardCode || '(none)'}`);
      console.log('');
    });

    // ── 4. Patch each record ──────────────────────────────
    for (const record of records) {
      let patch;

      if (jumpToDay7) {
        // Jump straight to completed with real barcode
        const code = generateRewardCode();
        patch = {
          currentStreak:        7,
          longestStreak:        Math.max(record.longestStreak || 0, 7),
          lastScanDate:         today(),
          status:               'completed',
          rewardCode:           code,
          rewardIssuedAt:       new Date(),
          totalCompletedCycles: (record.totalCompletedCycles || 0) + 1,
        };
        console.log(`🎯  [--day7] Patching storeId ${record.storeId}  →  COMPLETED`);
        console.log(`    Reward code: ${code}`);
      } else {
        // Set to day 6, yesterday  →  one more scan triggers completion
        patch = {
          currentStreak: 6,
          longestStreak: Math.max(record.longestStreak || 0, 6),
          lastScanDate:  yesterday(),
          status:        'active',
          $unset:        { rewardCode: 1 },
        };
        console.log(`⚡  Patching storeId ${record.storeId}  →  day 6 (lastScanDate = ${yesterday()})`);
        console.log(`    Scan once more today to trigger day 7 completion + barcode.`);
      }

      await StreakRecord.findByIdAndUpdate(record._id, { $set: patch });
    }

    console.log('\n✅  Done. Records updated.\n');

    if (!jumpToDay7) {
      console.log('ℹ️   Next steps:');
      console.log('  1. Open the find app on the test customer account');
      console.log('  2. Go to Coffee Streak → scan any receipt at the Nirbhay store');
      console.log('  3. Day 7 completion triggers → barcode appears on screen');
      console.log('  4. Open the cart-sync (store) app → Scan Reward → scan the barcode');
    } else {
      console.log('ℹ️   Next steps:');
      console.log('  1. Open the find app on the test customer account');
      console.log('  2. Go to Coffee Streak → barcode should be visible immediately');
      console.log('  3. Open the cart-sync (store) app → Scan Reward → scan the barcode');
    }

    process.exit(0);
  } catch (err) {
    console.error('❌  Error:', err.message || err);
    process.exit(1);
  }
})();
