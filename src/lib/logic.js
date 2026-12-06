// Shared machine logic. The same functions work for local simulation and Firebase data.
export const IDS = ['A1', 'A2', 'A3'];
export const MACHINE = 'DB-001';
export const TYPES = { long: ['Regular Umbrella', 'Long', 40], fold: ['Foldable Umbrella', 'Compact', 60] };
export const FAULTS = {
  E01: 'Umbrella Detection Failure',
  E02: 'Heater Malfunction',
  E03: 'Blower Malfunction',
  E04: 'Motor Obstruction Detected',
  E05: 'Safety Lock Malfunction',
  E06: 'Overheating Detected',
  E07: 'System Failure Detected',
};
export const ST = ['Adjusting', 'Drying', 'Compacting', 'Completed'];

/** Placeholder replaced by the database server's clock when written. */
export const TS = { __ts: true };

export const normC = (x) => {
  x = x || {};
  return { umb: !!x.umb, sess: x.sess || null, fault: x.fault || null, conn: x.conn || 'online', lc: x.lc || null };
};
export const normAll = (o) => {
  const r = {};
  IDS.forEach((i) => (r[i] = normC(o && o[i])));
  return r;
};

/**
 * Derive everything shown on screen from stored fields + the current (server-corrected) time.
 * The timer is never stored as a counter, so refreshing or reopening never restarts it.
 * user=true => show last confirmed values when the machine link is offline.
 */
export function derive(c, now, user) {
  const s = c.sess;
  let el = 0, dur = 0;
  if (s) {
    dur = s.dur;
    el = s.fz != null ? s.fz : Math.min(dur, Math.max(0, (now - s.t0) / 1000));
  }
  const sp = !s ? 'Available' : el >= dur ? 'Completed' : el < 5 ? 'Adjusting' : el >= dur - 5 ? 'Compacting' : 'Drying';
  const ph = c.fault ? 'Error' : !s && c.conn === 'offline' ? 'Offline' : sp;
  let v = {
    c, s, el, dur, sp, ph,
    rem: s ? Math.max(0, Math.ceil(dur - el)) : null,
    pct: s && dur ? Math.min(100, Math.floor((el / dur) * 100)) : 0,
    lock: !s ? 'Idle' : sp === 'Completed' ? 'Unlocked' : c.fault === 'E05' ? 'Malfunction' : c.fault ? 'Check Required' : 'Locked',
  };
  if (user && c.conn === 'offline' && c.lc) v = { ...v, ...c.lc };
  return v;
}
