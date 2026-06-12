#!/usr/bin/env ts-node
/* eslint-disable no-console */
/**
 * Standalone sanity test for the receipt date normaliser.
 *
 * Run with:
 *   pnpm --filter service-backend exec ts-node scripts/test-receipt-date.ts
 *
 * This exists so we can quickly verify the date logic without wiring up
 * Jest. Will be superseded by a proper Jest suite once the backend has
 * @types/jest installed.
 */
import { normalizeReceiptDate } from "../src/services/src/receiptDate";

interface Case {
  name: string;
  input: unknown;
  today?: string;
  expected: string | null;
}

const cases: Case[] = [
  {
    name: "ISO date, valid",
    input: "2026-06-12",
    expected: "2026-06-12",
  },
  {
    name: "ISO date with slashes",
    input: "2026/06/12",
    expected: "2026-06-12",
  },
  {
    name: "ISO month/day swap matches today (vision misread)",
    input: "2026-01-04",
    today: "2026-04-01",
    expected: "2026-04-01",
  },
  {
    name: "Short DD/MM unambiguous (25/06/26)",
    input: "25/06/26",
    expected: "2026-06-25",
  },
  {
    name: "Short MM/DD unambiguous (06/25/26)",
    input: "06/25/26",
    expected: "2026-06-25",
  },
  {
    name: "Short ambiguous with today hint (prefers matching today)",
    input: "01/04/26",
    today: "2026-04-01",
    expected: "2026-04-01",
  },
  {
    name: "Short ambiguous without today (US MM/DD/YY fallback)",
    input: "01/04/26",
    expected: "2026-01-04",
  },
  {
    name: "Empty string",
    input: "",
    expected: null,
  },
  {
    name: "Non-string input (number)",
    input: 20260612,
    expected: null,
  },
  {
    name: "Nonsense text",
    input: "not a date",
    expected: null,
  },
  {
    name: "Impossible month (13)",
    input: "2026-13-01",
    expected: null,
  },
];

let passed = 0;
let failed = 0;
for (const c of cases) {
  const got = normalizeReceiptDate(c.input, c.today);
  if (got === c.expected) {
    passed += 1;
    console.log(`PASS  ${c.name}  →  ${got}`);
  } else {
    failed += 1;
    console.log(
      `FAIL  ${c.name}\n      input=${JSON.stringify(c.input)}, today=${c.today}\n      expected=${c.expected}\n      got     =${got}`
    );
  }
}

console.log(`\n${passed} passed, ${failed} failed.`);
process.exit(failed > 0 ? 1 : 0);
