// State store with two interchangeable backends:
//   cloud (Firebase Realtime Database, shared across devices)  or  local (this browser only).
// All actions are expressed as "patches" (path -> value) so both backends behave identically.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { IDS, TYPES, TS, derive, normAll } from './logic';
import { cloud } from './firebase';
import { toast } from './toast.jsx';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

const KEY = 'drybella-sim-v1';
const loadLocal = () => {
  try { const r = localStorage.getItem(KEY); if (r) return normAll(JSON.parse(r)); } catch (e) { /* ignore */ }
  return normAll({});
};
const localToken = () => {
  try {
    let t = sessionStorage.getItem('db-tok');
    if (!t) { t = 'u' + Math.random().toString(36).slice(2, 10); sessionStorage.setItem('db-tok', t); }
    return t;
  } catch (e) { return 'u' + Math.random().toString(36).slice(2, 10); }
};
const clean = (v, ts) => {
  if (v === undefined) return null;
  if (v && v.__ts) return ts();
  if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = clean(v[k], ts); return o; }
  return v;
};
const setPath = (obj, path, val) => {
  const ks = path.split('/'); let o = obj;
  ks.slice(0, -1).forEach((k) => { if (o[k] == null || typeof o[k] !== 'object') o[k] = {}; o = o[k]; });
  if (val === null) delete o[ks[ks.length - 1]]; else o[ks[ks.length - 1]] = val;
};

export function StoreProvider({ children }) {
  const [S, setS] = useState(() => (cloud ? normAll({}) : loadLocal()));
  const [, setTick] = useState(0);
  const [uid, setUid] = useState(cloud ? null : localToken());
  const [isAdmin, setAdmin] = useState(!cloud);
  const [status, setStatus] = useState(cloud ? 'connecting' : 'local');
  const offset = useRef(0);
  const Sref = useRef(S); Sref.current = S;
  const now = useCallback(() => Date.now() + offset.current, []);

  useEffect(() => { const t = setInterval(() => setTick((x) => x + 1), 250); return () => clearInterval(t); }, []);

  // local mode: sync between tabs of the same browser
  useEffect(() => {
    if (cloud) return;
    const f = (e) => { if (e.key === KEY) setS(loadLocal()); };
    window.addEventListener('storage', f);
    return () => window.removeEventListener('storage', f);
  }, []);

  // cloud mode: anonymous sign-in (no account for the user) + live listeners
  useEffect(() => {
    if (!cloud) return;
    const { auth, db, fb } = cloud;
    const unsubs = [];
    fb.signInAnonymously(auth).catch((e) => { console.error('Anonymous sign-in failed', e); setStatus('error'); });
    unsubs.push(fb.onAuthStateChanged(auth, (user) => {
      if (!user) return;
      setUid(user.uid);
      unsubs.push(fb.onValue(fb.ref(db, 'admins/' + user.uid), (s) => setAdmin(s.val() === true), () => setAdmin(false)));
    }));
    unsubs.push(fb.onValue(fb.ref(db, '.info/serverTimeOffset'), (s) => { offset.current = s.val() || 0; }));
    unsubs.push(fb.onValue(fb.ref(db, '.info/connected'), (s) => setStatus(s.val() ? 'online' : 'offline')));
    unsubs.push(fb.onValue(fb.ref(db, 'compartments'), (s) => setS(normAll(s.val())), (e) => { console.error(e); setStatus('error'); }));
    return () => unsubs.forEach((u) => u && u());
  }, []);

  const apply = useCallback((patch) => {
    if (cloud) {
      const { db, fb } = cloud;
      const out = {};
      for (const k in patch) out[k] = clean(patch[k], fb.serverTimestamp);
      fb.update(fb.ref(db, 'compartments'), out).catch((e) => {
        console.error(e);
        toast('Action not allowed', 'The database refused this change.');
      });
    } else {
      const next = JSON.parse(JSON.stringify(Sref.current));
      for (const k in patch) setPath(next, k, clean(patch[k], () => Date.now()));
      const n = normAll(next);
      try { localStorage.setItem(KEY, JSON.stringify(n)); } catch (e) { /* ignore */ }
      setS(n);
    }
  }, []);

  const act = useMemo(() => {
    const comp = (id) => Sref.current[id];
    const fresh = { umb: false, conn: 'online' };
    return {
      start(id, type) {
        const c = comp(id);
        if (!uid || c.sess || !c.umb || c.fault || c.conn !== 'online') return false;
        apply({ [id + '/sess']: { tok: uid, type, dur: TYPES[type][2], t0: TS } });
        return true;
      },
      collect(id) {
        if (comp(id).umb) return false;
        apply({ [id + '/sess']: null });
        return true;
      },
      setUmb(id, on) {
        const c = comp(id), v = derive(c, now());
        const p = { [id + '/umb']: on };
        if (!on && c.sess && v.sp !== 'Completed' && !c.fault) { p[id + '/fault'] = 'E01'; p[id + '/sess/fz'] = v.el; }
        apply(p);
      },
      // ---- demo-panel actions (admin only in the database rules) ----
      setFault(id, code) {
        const c = comp(id), v = derive(c, now());
        const p = { [id + '/fault']: code };
        if (c.sess && c.sess.fz == null) p[id + '/sess/fz'] = v.el;
        apply(p);
      },
      restore(id) {
        const c = comp(id);
        const p = { [id + '/fault']: null };
        if (c.sess && c.sess.fz != null) { p[id + '/sess/t0'] = Math.round(now() - c.sess.fz * 1000); p[id + '/sess/fz'] = null; }
        apply(p);
      },
      setOffline(id, off) {
        if (off) {
          const v = derive(comp(id), now());
          apply({ [id + '/conn']: 'offline', [id + '/lc']: { rem: v.rem, pct: v.pct, sp: v.sp, lock: v.lock } });
        } else apply({ [id + '/conn']: 'online', [id + '/lc']: null });
      },
      skip(id) {
        const s = comp(id).sess;
        if (s && s.fz == null) apply({ [id + '/sess/t0']: s.t0 - 10000 });
      },
      resetOne(id) { apply({ [id]: fresh }); },
      resetAll() { const p = {}; IDS.forEach((i) => (p[i] = fresh)); apply(p); },
    };
  }, [uid, apply, now]);

  const value = { S, now, uid, isAdmin, status, act, cloud: !!cloud };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
