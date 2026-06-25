import type { RouteStep } from './routeNavigationData';

/** First readable line — Google often sends multi-line paragraphs. */
export function shortNavInstruction(raw: string | null | undefined, maxLen = 72): string {
  if (!raw?.trim()) return 'Follow the route';
  const first = raw.split(/\n+/)[0]?.trim() ?? raw.trim();
  const cleaned = first.replace(/\s+/g, ' ');
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1).trim()}…`;
}

/** Short label from maneuver when instruction is too long or missing. */
export function maneuverLabel(maneuver: string | null | undefined): string {
  if (!maneuver) return 'Continue';
  const m = maneuver.toUpperCase();
  if (m === 'DEPART') return 'Head out';
  if (m === 'ARRIVE') return 'Arrive';
  if (m.startsWith('TURN_LEFT') || m === 'UTURN_LEFT') return 'Turn left';
  if (m.startsWith('TURN_RIGHT') || m === 'UTURN_RIGHT') return 'Turn right';
  if (m.includes('ROUNDABOUT')) return 'Take roundabout';
  if (m.startsWith('FORK_LEFT') || m === 'KEEP_LEFT') return 'Keep left';
  if (m.startsWith('FORK_RIGHT') || m === 'KEEP_RIGHT') return 'Keep right';
  if (m === 'MERGE') return 'Merge';
  if (m === 'STRAIGHT' || m === 'CONTINUE' || m === 'NAME_CHANGE') return 'Continue';
  return 'Continue';
}

export function displayStepInstruction(step: RouteStep | null | undefined): string {
  if (!step) return 'Follow the route';
  const short = shortNavInstruction(step.instruction, 64);
  if (short.length > 48 && step.maneuver) {
    const road = step.roadName?.trim();
    const base = maneuverLabel(step.maneuver);
    return road ? `${base} on ${road}` : base;
  }
  return short;
}

export function mergeStepPolylines(steps: RouteStep[]): { latitude: number; longitude: number }[] {
  const out: { latitude: number; longitude: number }[] = [];
  for (const step of steps) {
    for (const pt of step.polyline ?? []) {
      const last = out[out.length - 1];
      if (
        last &&
        last.latitude === pt.latitude &&
        last.longitude === pt.longitude
      ) {
        continue;
      }
      out.push(pt);
    }
  }
  return out;
}

if (__DEV__) {
  console.assert(
    shortNavInstruction('Head northeast\nPass by foo') === 'Head northeast',
    '[shortNavInstruction] first line',
  );
  console.assert(maneuverLabel('TURN_RIGHT') === 'Turn right', '[maneuverLabel]');
}
