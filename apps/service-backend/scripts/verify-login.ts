import { connectDB } from "../src/database/src";
import Crypt from "../src/utils/src/crypt";
import mongoose from "mongoose";

async function main() {
  const models = await connectDB();
  const U = models.user;
  const crypt = new Crypt();
  const emails = ["fyngo.tester1@bhopal.test", "fyngo.tester2@bhopal.test"];
  for (const email of emails) {
    const u: any = await U.findOne({ email }).select("+local");
    if (!u) {
      console.log(`❌ ${email} — user not found`);
      continue;
    }
    console.log(`${email}: local=`, u.local);
    if (!u.local?.password) {
      console.log(`  ❌ No password set!`);
      continue;
    }
    const ok = await crypt.compare("FyngoTest!2026", u.local.password);
    console.log(`  ${ok ? "✅" : "❌"} login works: ${ok}`);
  }
  await mongoose.disconnect();
}
main().catch(err => { console.error(err); process.exit(1); });
