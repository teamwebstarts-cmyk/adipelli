/** Opening hours helpers extracted from StationProfile — shared by Store Detail UI. */

export const WEEK_DAYS = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
] as const;

export type WeekDay = (typeof WEEK_DAYS)[number];

export type OpeningHoursEntry = {
  day: string;
  isClosed?: boolean;
  is24hr?: boolean;
  open?: string;
  close?: string;
};

/** Compatible with `openingHoursModalAssets` OpeningHoursDay. */
export type OpeningHoursDay = {
  day: string;
  hours: string;
  isToday?: boolean;
};

export function formatTime24to12(hhmm: string): string {
  if (!hhmm || !/^\d{1,2}:\d{2}$/.test(hhmm)) return '';
  const [h, m] = hhmm.split(':').map(Number);
  const h12 = h % 12 || 12;
  const ampm = h < 12 ? 'AM' : 'PM';
  return `${h12}:${m.toString().padStart(2, '0')} ${ampm}`;
}

export function getCurrentDayName(): WeekDay {
  return WEEK_DAYS[new Date().getDay()];
}

export function getTodayEntry(
  openingHours: OpeningHoursEntry[] | undefined,
): OpeningHoursEntry | undefined {
  if (!Array.isArray(openingHours) || openingHours.length === 0) return undefined;
  const today = getCurrentDayName();
  return openingHours.find((e) => String(e.day).toLowerCase().trim() === today);
}

function hhmmToMinutes(hhmm: string): number {
  if (!hhmm || !/^\d{1,2}:\d{2}$/.test(hhmm)) return 0;
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function computeIsOpenNow(entry: OpeningHoursEntry | undefined): boolean {
  if (!entry) return false;
  if (entry.isClosed === true) return false;
  if (entry.is24hr === true) return true;
  const open = entry.open;
  const close = entry.close;
  if (!open || !close) return false;
  const now = new Date();
  const currentMins = now.getHours() * 60 + now.getMinutes();
  const openMins = hhmmToMinutes(open);
  const closeMins = hhmmToMinutes(close);
  if (closeMins > openMins) {
    return currentMins >= openMins && currentMins < closeMins;
  }
  return currentMins >= openMins || currentMins < closeMins;
}

export function getHoursStatusParts(
  entry: OpeningHoursEntry | undefined,
  isOpenNow: boolean,
): { status: string; detail: string; statusIsOpen: boolean } {
  if (!entry) return { status: '—', detail: '', statusIsOpen: false };
  if (entry.isClosed) return { status: 'Closed', detail: '', statusIsOpen: false };
  if (entry.is24hr) return { status: 'Open', detail: ' · 24 hours', statusIsOpen: true };
  const openStr = entry.open ? formatTime24to12(entry.open) : '';
  const closeStr = entry.close ? formatTime24to12(entry.close) : '';
  if (isOpenNow) {
    return { status: 'Open', detail: closeStr ? ` · Closes ${closeStr}` : '', statusIsOpen: true };
  }
  return { status: 'Closed', detail: openStr ? ` · Opens ${openStr}` : '', statusIsOpen: false };
}

export function getOrderedDaysForDropdown(): WeekDay[] {
  const today = getCurrentDayName();
  const todayIndex = WEEK_DAYS.indexOf(today);
  const ordered: WeekDay[] = [];
  for (let i = 0; i < 7; i += 1) {
    ordered.push(WEEK_DAYS[(todayIndex + i) % 7]);
  }
  return ordered;
}

export function dayLabel(day: string): string {
  return day.charAt(0).toUpperCase() + day.slice(1);
}

export function formatDayHours(entry: OpeningHoursEntry | undefined): string {
  if (!entry) return '—';
  if (entry.isClosed) return 'Closed';
  if (entry.is24hr) return '24 Hours';
  const openStr = entry.open ? formatTime24to12(entry.open) : '';
  const closeStr = entry.close ? formatTime24to12(entry.close) : '';
  if (openStr && closeStr) return `${openStr} - ${closeStr}`;
  return [openStr, closeStr].filter(Boolean).join(' - ') || '—';
}

export function mapOpeningHoursToModalSchedule(
  openingHours: OpeningHoursEntry[] | undefined,
): OpeningHoursDay[] {
  const hoursMap = new Map<string, OpeningHoursEntry>();
  if (Array.isArray(openingHours)) {
    openingHours.forEach((e) => hoursMap.set(String(e.day).toLowerCase().trim(), e));
  }
  const today = getCurrentDayName();
  return getOrderedDaysForDropdown().map((day) => ({
    day: dayLabel(day),
    hours: formatDayHours(hoursMap.get(day)),
    isToday: day === today,
  }));
}
