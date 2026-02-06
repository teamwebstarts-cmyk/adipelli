import { connectDB } from '../database/src';
import { UserRole } from '@adipeli/shared-types/src/user';

const seedAdmin = async () => {
    try {
        console.log('Connecting to database...');
        const models = await connectDB();
        const User = models.user;

        // Check if any admin users exist
        const existingAdmin = await User.findOne({ 
            role: { $in: [UserRole.ADMIN, UserRole.OWNER] } 
        });

        if (existingAdmin) {
            console.log('Admin user(s) already exist in the database.');
            console.log('Please use the signup page to create new admin users.');
        } else {
            console.log('No admin users found in the database.');
            console.log('Please use the admin signup page to create the first admin user.');
        }

        process.exit(0);
    } catch (error) {
        console.error('Error checking admin users:', error);
        process.exit(1);
    }
};

seedAdmin();
