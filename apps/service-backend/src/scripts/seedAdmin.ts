import { connectDB } from '../database/src';
import { AuthType, UserRole } from '@adipeli/shared-types/src/user';
import Crypt from '../utils/src/crypt';

const crypt = new Crypt();

/**
 * Seed or repair an admin user so that local password auth works.
 *
 * Reads credentials from environment variables:
 *   ADMIN_EMAIL    (default: admin@adipelli.com)
 *   ADMIN_PASSWORD (default: Admin123)
 *   ADMIN_NAME     (default: "Admin")
 *
 * Behavior:
 *   1. If a user with ADMIN_EMAIL exists:
 *        - If authType !== 'local' OR local.password is missing, fix it:
 *          set authType='local', hash ADMIN_PASSWORD, store under local.password,
 *          set emailVerified=true.
 *   2. If no user exists, create one with role=admin, authType=local, hashed password.
 *
 * Usage:
 *   ADMIN_EMAIL=dadooljackson@gmail.com ADMIN_PASSWORD='Admin123' \
 *     pnpm --filter service-backend exec ts-node src/scripts/seedAdmin.ts
 */
const seedAdmin = async () => {
    try {
        const adminEmail = (process.env.ADMIN_EMAIL || 'admin@adipelli.com').toLowerCase().trim();
        const adminPassword = process.env.ADMIN_PASSWORD || 'Admin123';
        const adminName = process.env.ADMIN_NAME || 'Admin';

        if (!adminEmail.includes('@')) {
            console.error('ADMIN_EMAIL must be a valid email address');
            process.exit(1);
        }

        if (!adminPassword || adminPassword.length < 6) {
            console.error('ADMIN_PASSWORD must be at least 6 characters');
            process.exit(1);
        }

        console.log('Connecting to database...');
        const models = await connectDB();
        const User: any = models.user;

        const existing: any = await User.findOne({ email: adminEmail }).select('+local +authType +role');

        if (existing) {
            console.log(`Found existing user for ${adminEmail} (role=${existing.role}, authType=${existing.authType})`);

            const needsRepair =
                existing.authType !== AuthType.local ||
                !existing.local ||
                !existing.local.password;

            if (!needsRepair) {
                console.log('User already has local auth with a password set. No changes made.');
                console.log('If you want to reset the password, delete the user or update local.password manually.');
                process.exit(0);
            }

            existing.authType = AuthType.local;
            existing.emailVerified = true;
            existing.role = existing.role || UserRole.ADMIN;
            if (!existing.name) existing.name = adminName;
            existing.local = { password: await crypt.encrypt(adminPassword) };
            await existing.save();

            console.log(`Repaired admin user: authType=local, role=${existing.role}, password set.`);
            process.exit(0);
        }

        // No user exists — create one
        const userCode = `adm${Date.now().toString().slice(-7)}`;
        const created: any = await User.create({
            email: adminEmail,
            name: adminName,
            role: UserRole.ADMIN,
            authType: AuthType.local,
            emailVerified: true,
            userCode,
            local: { password: await crypt.encrypt(adminPassword) },
        });

        console.log('Created admin user:');
        console.log(`  email:    ${adminEmail}`);
        console.log(`  password: ${adminPassword}`);
        console.log(`  role:     ${created.role}`);
        console.log(`  userCode: ${created.userCode}`);
        process.exit(0);
    } catch (error: any) {
        console.error('Error seeding admin user:', error?.message || error);
        process.exit(1);
    }
};

seedAdmin();
