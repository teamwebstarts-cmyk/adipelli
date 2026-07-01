import { receiptHasCoffeeOrTea } from "../../services/src/receiptAIService";

if (!receiptHasCoffeeOrTea(true, [])) {
  console.error("receiptHasCoffeeOrTea self-check FAILED: explicit true");
  process.exit(1);
}
if (!receiptHasCoffeeOrTea(false, [{ name: "GRANDE ICED TEA" }])) {
  console.error("receiptHasCoffeeOrTea self-check FAILED: tea item");
  process.exit(1);
}
if (receiptHasCoffeeOrTea(false, [{ name: "BOTTLED WATER" }])) {
  console.error("receiptHasCoffeeOrTea self-check FAILED: non-drink");
  process.exit(1);
}
console.log("receiptHasCoffeeOrTea self-check OK");
