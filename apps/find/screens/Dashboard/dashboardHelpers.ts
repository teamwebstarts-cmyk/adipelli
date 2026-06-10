import type { StationSuggestion } from '../../services/search';

const DASHBOARD_WEEK_DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const;
type OpeningHoursEntry = { day: string; isClosed?: boolean; is24hr?: boolean; open?: string; close?: string };

function getDashboardTodayEntry(openingHours: OpeningHoursEntry[] | undefined): OpeningHoursEntry | undefined {
  if (!Array.isArray(openingHours) || openingHours.length === 0) return undefined;
  const today = DASHBOARD_WEEK_DAYS[new Date().getDay()];
  return openingHours.find((e) => String(e.day).toLowerCase().trim() === today);
}

export function computeOpenNow(openingHours: OpeningHoursEntry[] | undefined): boolean {
  const entry = getDashboardTodayEntry(openingHours);
  if (!entry) return false;
  if (entry.isClosed === true) return false;
  if (entry.is24hr === true) return true;
  const open = entry.open;
  const close = entry.close;
  if (!open || !close) return false;
  const now = new Date();
  const currentMins = now.getHours() * 60 + now.getMinutes();
  const [oh, om] = open.split(':').map(Number);
  const [ch, cm] = close.split(':').map(Number);
  const openMins = (oh || 0) * 60 + (om || 0);
  const closeMins = (ch || 0) * 60 + (cm || 0);
  if (closeMins > openMins) return currentMins >= openMins && currentMins < closeMins;
  return currentMins >= openMins || currentMins < closeMins;
}

export function isGasStationStation(station: StationSuggestion): boolean {
  const cats = station.categories || (station.category ? [station.category] : []);
  const normalized = (c: string) => String(c).toLowerCase().replace(/_/g, ' ').trim();
  return cats.some((c: string) => {
    const n = normalized(c);
    return n === 'gas station' || n === 'gas' || n === 'fuel' || n === 'petrol' || n.includes('gas station');
  });
}

export function getGreeting(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'Good Morning';
  if (h >= 12 && h < 17) return 'Good Afternoon';
  if (h >= 17 && h < 21) return 'Good Evening';
  return 'Good Night';
}

export function getUserFirstName(name?: string | null): string {
  if (!name?.trim()) return 'there';
  return name.trim().split(/\s+/)[0] ?? 'there';
}
