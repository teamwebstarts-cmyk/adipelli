export type FuelGradeKey = 'regular' | 'midgrade' | 'diesel';

export type FuelGradePrices = {
  regularCash?: number;
  regularCredit?: number;
  midgradeCash?: number;
  midgradeCredit?: number;
  dieselCash?: number;
  dieselCredit?: number;
};

export type ShopDetailFuelData = {
  unitLabel: 'gal' | 'L';
  prices: FuelGradePrices;
  /** Cash prices shown on the collapsed grade tiles. */
  displayCash: Partial<Record<FuelGradeKey, number>>;
};

function normalizeCategory(cat: string): string {
  return String(cat).toLowerCase().replace(/_/g, ' ').trim();
}

/** Gas / fuel / dispenser stores — same breadth as home list cards. */
export function isStoreFuelStation(raw: Record<string, unknown> | null | undefined): boolean {
  if (!raw) return false;
  const storeType = String(raw.storeType ?? '').toLowerCase();
  if (storeType === 'gas_station' || storeType === 'dispenser') return true;
  const cats =
    (raw.categories as string[] | undefined) ||
    (raw.category ? [String(raw.category)] : []);
  return cats.some((c) => {
    const n = normalizeCategory(c);
    return (
      n === 'gas station' ||
      n === 'gas' ||
      n === 'fuel' ||
      n === 'petrol' ||
      n.includes('gas station')
    );
  });
}

function toPrice(v: unknown): number | undefined {
  if (v == null) return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

export function mapFuelPricesFromStore(
  raw: Record<string, unknown> | null | undefined,
): ShopDetailFuelData | null {
  if (!raw || !isStoreFuelStation(raw)) return null;

  const effective = raw.effectiveGasStationPrices as Record<string, unknown> | undefined;
  const fallback = toPrice(raw.effectiveGasStationPrice ?? raw.gasStationPrice);

  const prices: FuelGradePrices = {
    regularCash: toPrice(effective?.regularCash) ?? fallback,
    regularCredit: toPrice(effective?.regularCredit),
    midgradeCash: toPrice(effective?.midgradeCash),
    midgradeCredit: toPrice(effective?.midgradeCredit),
    dieselCash: toPrice(effective?.dieselCash),
    dieselCredit: toPrice(effective?.dieselCredit),
  };

  return {
    unitLabel: raw.gasStationPriceUnit === 'GALLON' ? 'gal' : 'L',
    prices,
    displayCash: {
      regular: prices.regularCash,
      midgrade: prices.midgradeCash,
      diesel: prices.dieselCash,
    },
  };
}

export function formatFuelDisplayPrice(amount: number | undefined | null): string {
  if (amount == null || !Number.isFinite(Number(amount))) return '—';
  return `$${Number(amount).toFixed(2)}`;
}

export function formatFuelInputPrice(amount: number | undefined | null): string {
  if (amount == null || !Number.isFinite(Number(amount))) return '';
  return Number(amount).toFixed(2);
}

/** Restrict to dollar.cents (digits + one decimal, max 2 frac). */
export function restrictFuelPriceInput(text: string): string {
  const noDollar = text.replace(/^\$/, '').trim();
  if (noDollar === '' || noDollar === '.') return noDollar;
  const match = noDollar.match(/^\d*\.?\d{0,2}/);
  return match ? match[0] : '';
}

export function fuelUnitCaption(unitLabel: 'gal' | 'L'): string {
  return unitLabel === 'gal' ? 'Cash and per gallon' : 'Cash and per liter';
}

export function parseFuelPriceInput(s: string): number | undefined {
  const n = parseFloat((s ?? '').trim());
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

// ponytail: dev-only sanity — gas detection + price map; upgrade path is a unit test file.
if (__DEV__) {
  const mock = {
    storeType: 'gas_station',
    gasStationPriceUnit: 'GALLON',
    effectiveGasStationPrices: { regularCash: 3.19, dieselCash: 4.05 },
  };
  console.assert(
    isStoreFuelStation(mock) &&
      mapFuelPricesFromStore(mock)?.displayCash.regular === 3.19 &&
      mapFuelPricesFromStore(mock)?.displayCash.diesel === 4.05,
    'storeDetailFuelHelpers: gas map failed',
  );
}
