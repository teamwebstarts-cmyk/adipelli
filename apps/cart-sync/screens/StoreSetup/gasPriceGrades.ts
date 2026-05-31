export const GAS_FUEL_GRADES = [
  {
    label: "Regular",
    color: "#166534",
    bg: "#DCFCE7",
    cashField: "gasStationPriceRegularCash" as const,
    creditField: "gasStationPriceRegularCredit" as const,
  },
  {
    label: "Midgrade",
    color: "#D97706",
    bg: "#FEF3C7",
    cashField: "gasStationPriceMidgradeCash" as const,
    creditField: "gasStationPriceMidgradeCredit" as const,
  },
  {
    label: "Diesel",
    color: "#1D4ED8",
    bg: "#DBEAFE",
    cashField: "gasStationPriceDieselCash" as const,
    creditField: "gasStationPriceDieselCredit" as const,
  },
] as const;

export type GasPriceField =
  | (typeof GAS_FUEL_GRADES)[number]["cashField"]
  | (typeof GAS_FUEL_GRADES)[number]["creditField"];
