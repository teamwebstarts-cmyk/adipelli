const mongoose = require('mongoose');

const uri = 'mongodb+srv://adipelliUser:AdipelliUser@adipelli-cluster.lgutrfk.mongodb.net/test';

mongoose.connect(uri)
  .then(async () => {
    console.log('Connected to MongoDB Atlas (test database)');
    
    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();
    
    console.log('\n--- Collections document counts ---');
    for (const coll of collections) {
      const count = await db.collection(coll.name).countDocuments({});
      console.log(`- ${coll.name}: ${count} documents`);
    }

    await mongoose.disconnect();
  })
  .catch(err => console.error(err));
