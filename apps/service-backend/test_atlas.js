const mongoose = require('mongoose');
const uri = "mongodb+srv://adipelliUser:AdipelliUser@adipelli-cluster.lgutrfk.mongodb.net/";

async function run() {
  try {
    console.log("Connecting to Atlas via Mongoose...");
    await mongoose.connect(uri);
    console.log("Connected successfully to Atlas");
    console.log("Collections:", Object.keys(mongoose.connection.collections));
  } catch (err) {
    console.error("Atlas connection error:", err);
  } finally {
    await mongoose.disconnect();
  }
}
run();
