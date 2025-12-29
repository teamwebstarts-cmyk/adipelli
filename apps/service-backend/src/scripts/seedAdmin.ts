import { connectDB } from '../database/src';
import Crypt from '../utils/src/crypt';
import { UserRole, AuthType } from '@adipeli/shared-types/src/user';

const seedAdmin = async () => {
    try {
        console.log('Connecting to database...');
        const models = await connectDB();
        const User = models.user; // Correct property name from Models class

        const email = 'admin@test.com';
        const password = 'admin123';

        const crypt = new Crypt();

        console.log(`Checking for existing admin user: ${email}`);
        const existingUser = await User.findOne({ email });

        if (existingUser) {
            console.log('Admin user already exists.');
        } else {
            console.log('Creating new admin user...');
            const hashedPassword = await crypt.encrypt(password);

            const newAdmin = new User({
                email,
                name: 'System Admin',
                role: UserRole.OWNER,
                authType: AuthType.local,
                local: {
                    password: hashedPassword
                }
            });

            await newAdmin.save();
            console.log('Admin user created successfully.');
        }

        process.exit(0);
    } catch (error) {
        console.error('Error seeding admin user:', error);
        process.exit(1);
    }
};

seedAdmin();
