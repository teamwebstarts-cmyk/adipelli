
const mongoose = require('mongoose');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/adipelli')
    .then(async () => {
        console.log('Connected to MongoDB');
        
        const CartSchema = new mongoose.Schema({
            storeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Store' },
            items: [{ 
                productId: { type: mongoose.Schema.Types.ObjectId },
                qty: Number,
                status: String 
            }]
        });
        const Cart = mongoose.model('Cart', CartSchema);

        const StoreSchema = new mongoose.Schema({
            name: String
        });
        const Store = mongoose.model('Store', StoreSchema);

        // 1. List all Stores
        const stores = await Store.find({}).limit(5);
        console.log('\n--- Stores (First 5) ---');
        stores.forEach(s => console.log(`ID: ${s._id}, Name: ${s.name}`));

        // 2. Count Carts per Store
        console.log('\n--- Carts Distribution ---');
        const carts = await Cart.find({}).select('storeId items');
        
        let noStore = 0;
        const storeCounts = {};
        
        carts.forEach(c => {
            if (!c.storeId) {
                noStore++;
            } else {
                const sid = c.storeId.toString();
                storeCounts[sid] = (storeCounts[sid] || 0) + 1;
            }
        });

        console.log(`Carts without StoreID: ${noStore}`);
        Object.entries(storeCounts).forEach(([sid, count]) => {
            console.log(`Store ${sid}: ${count} carts`);
        });
        
        // 3. Check specific cart items
        if (carts.length > 0) {
             console.log('\n--- Sample Cart ---');
             console.log(JSON.stringify(carts[0], null, 2));
        }

        await mongoose.disconnect();
    })
    .catch(err => console.error(err));
