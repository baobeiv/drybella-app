// Public settings. Nothing secret lives in the frontend.
export const SIM_MODE = (import.meta.env.VITE_SIMULATION_MODE ?? 'true') !== 'false';

const trim = (s) => (s || '').trim().replace(/\/+$/, '');

/** Address used inside the QR codes: manual override > VITE_PUBLIC_URL > the site's own address. */
export function qrBase() {
  let manual = '';
  try { manual = localStorage.getItem('db-qb') || ''; } catch (e) { /* ignore */ }
  return trim(manual) || trim(import.meta.env.VITE_PUBLIC_URL) || window.location.origin;
}
export const qrUrl = (id) => qrBase() + '/compartment/' + id;
export function saveQrBase(v) {
  try { localStorage.setItem('db-qb', trim(v)); } catch (e) { /* ignore */ }
}
