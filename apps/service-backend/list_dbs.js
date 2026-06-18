
const mongoose = require('mongoose');

// Connect to MongoDB Admin to list databases
mongoose.connect('mongodb+srv://adipelliUser:AdipelliUser@adipelli-cluster.lgutrfk.mongodb.net/admin')
    .then(async () => {
        console.log('Connected to MongoDB Admin');
        
        // Use the native driver payload to list databases
        const admin = new mongoose.mongo.Admin(mongoose.connection.db);
        const result = await admin.listDatabases();
        
        console.log('\n--- Available Databases ---');
        result.databases.forEach(db => {
            console.log(`- ${db.name} (${db.sizeOnDisk} bytes)`);
        });

        await mongoose.disconnect();
    })
    .catch(err => console.error(err));
