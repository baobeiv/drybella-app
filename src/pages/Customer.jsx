import { useEffect, useRef, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { useStore } from '../lib/store.jsx';
import { FAULTS, IDS, TYPES, derive } from '../lib/logic';
import { SIM_MODE } from '../lib/config';
import { notify, toast } from '../lib/toast.jsx';
import { Chip, Head, Prog, Ring, Steps, Tiles, Um, Warn } from '../components/ui.jsx';

export default function Customer() {
  const { id: raw } = useParams();
  const id = (raw || '').toUpperCase();
  const valid = IDS.includes(id);
  const { S, now, uid, status, act } = useStore();
  const [sel, setSel] = useState('long');
  const [nOn, setNOn] = useState(false);
  const nRef = useRef(false); nRef.current = nOn;
  const prev = useRef({ id: '', key: null });

  const c = valid ? S[id] : null;
  const v = valid ? derive(c, now(), true) : null;
  const m = !!(valid && v.s && uid && v.s.tok === uid);
  const key = !valid ? null : c.fault ? 'E' : c.conn === 'offline' ? 'O' : v.sp;

  useEffect(() => {
    if (!valid) return;
    const p = prev.current;
    prev.current = { id, key: m ? key : null };
    if (!m || p.id !== id || p.key == null || p.key === key) return;
    if (key === 'E') notify('Operation interrupted', (FAULTS[c.fault] || 'Fault') + ' on ' + id + '. Please contact the operator.', nRef.current);
    else if (key === 'O') notify('Connection lost', 'Data for ' + id + ' is unconfirmed.', nRef.current);
    else if (key === 'Completed') notify('Drying completed', 'Your umbrella is ready for collection!', nRef.current);
  }, [key, m, valid, id]); // eslint-disable-line

  if (!valid) return <Navigate to="/" replace />;

  const net = status === 'offline' || status === 'error' || status === 'connecting';
  const enableN = () => {
    if (!('Notification' in window)) { toast('In-app alerts on', 'This browser has no system notifications.'); setNOn(true); return; }
    Notification.requestPermission().then((p) => {
      setNOn(true);
      toast(p === 'granted' ? 'Notifications enabled' : 'In-app alerts on',
        p === 'granted' ? 'You will be alerted when drying completes.' : 'System notifications are blocked, so alerts show inside this page.');
    });
  };
  const start = () => { if (act.start(id, sel)) notify('Drying session started', id + ' · ' + TYPES[sel][0], nRef.current); };
  const collect = () => {
    if (!act.collect(id)) toast('Umbrella still detected', 'Remove your umbrella from ' + id + ' first.');
    else toast('Thank you!', id + ' is available again.');
  };
  const simBox = (btn) => (SIM_MODE ? <div className="simbox"><span>Simulation: umbrella sensor</span>{btn}</div> : null);
  const netWarn = net ? <Warn c="y">{status === 'connecting' ? 'Connecting to the machine…' : 'Connection lost. Machine data is unconfirmed.'}</Warn> : null;

  let body;
  if (c.fault && (m || !v.s)) {
    const s = !!v.s, t = FAULTS[c.fault];
    body = (
      <div className="view">
        <Head chip={<Chip c="p">{id} Compartment</Chip>} />
        <div className="hero"><Chip c="r">! Error</Chip><h1>{s ? 'Operation Stopped' : 'Compartment Unavailable'}</h1></div>
        <div className="warn r" style={{ marginTop: 10 }}><b>⚠</b><span><b>{t}</b><br />{s ? 'Drying has stopped. Please contact the operator.' : 'This compartment cannot be used. Please contact the operator.'}</span></div>
        {s && <div className="card"><Ring label="Timer Stopped" v={v} color="var(--rd)" /><Prog v={v} cls="rd" /><Steps v={v} /></div>}
        <Tiles v={v} c1="r" c2="r" />
        <Warn>Do not force the safety cover open. Wait for assistance.</Warn>
        <button className="btn red" onClick={() => toast('Operator notified (simulated)', 'Reference ' + id + '-' + c.fault + '. Please wait for assistance.')}>🎧 Contact Operator</button>
      </div>
    );
  } else if (v.s && !m) {
    body = (
      <div className="view">
        <Head />
        <div className="hero" style={{ textAlign: 'center' }}>
          <div style={{ color: 'var(--pr)' }}><Um s={64} sw={1.5} /></div>
          <Chip c="p">● In Use</Chip><h1>Machine is Working</h1>
          <p style={{ maxWidth: 'none' }}>Compartment {id} is currently being used by another user.</p>
        </div>
        <Warn>Please wait until the compartment becomes available or scan another compartment's QR code.</Warn>
        <button className="btn" onClick={() => toast('Availability checked', id + ' is still in use.')}>⟳ Check Availability</button>
        <div className="card"><b style={{ color: 'var(--pr2)' }}>Compartment Status</b>
          {IDS.map((i) => {
            const w = derive(S[i], now());
            const b = w.c.fault ? ['r', 'Error'] : w.s ? ['p', 'In Use'] : w.c.conn === 'offline' ? ['y', 'Offline'] : ['g', 'Available'];
            return <div className="row" key={i}><b>{i}{i === id ? ' (this one)' : ''}</b><Chip c={b[0]}>{b[1]}</Chip></div>;
          })}
        </div>
      </div>
    );
  } else if (m && v.sp === 'Completed') {
    body = (
      <div className="view">
        <Head chip={<Chip c="g">✔ Done</Chip>} />
        <div className="hero"><Chip c="g">DRYING SESSION</Chip><h1>Drying Completed</h1></div>
        <div className="warn g" style={{ marginTop: 10 }}><b>🔔</b><span><b>Completion Notification</b><br />Your umbrella is ready for collection!</span></div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div className="check"><svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10" /></svg></div>
          <b style={{ fontSize: 20 }}>Ready to go!</b>
          <div className="mu" style={{ fontSize: 12 }}>Drying and compacting completed successfully.</div>
          <div className="chip p" style={{ margin: '8px 0', fontSize: 16 }}>⏱ 00:00</div>
          <Prog v={v} /><Steps v={v} />
        </div>
        <Tiles v={v} c1="g" c2="g" />
        <Warn c="g">Safety cover unlocked. Please gently remove your umbrella.</Warn>
        <button className="btn" onClick={collect}><Um s={18} /> Umbrella Collected</button>
        {simBox(<button className="btn soft sm" disabled={!c.umb} onClick={() => act.setUmb(id, false)}>Remove umbrella</button>)}
      </div>
    );
  } else if (m) {
    const off = c.conn === 'offline' || net;
    body = (
      <div className="view">
        <Head chip={<Chip c="p">{id} Compartment</Chip>} />
        <div className="card">
          <div className="row" style={{ paddingTop: 0 }}><b>Compartment {id}</b><Chip c={off ? 'y' : 'p'}>● {off ? 'Offline' : 'In Use'}</Chip></div>
          {off && <Warn c="y">Connection lost. Data below is unconfirmed; the machine may still be running. Do not remove your umbrella.</Warn>}
          <div style={{ textAlign: 'center', marginTop: 8 }}><b style={{ fontSize: 18 }}>Drying in Progress</b><div className="mu" style={{ fontSize: 12 }}>Your umbrella is being dried and compacted.</div></div>
          <Ring label="Remaining Time" v={v} /><Prog v={v} /><Steps v={v} />
        </div>
        <Tiles v={v} c1={off ? 'y' : 'g'} c2="p" />
        <div className="card">
          <div className="row"><span className="mu">Umbrella Type</span><b>{TYPES[v.s.type][0]}</b></div>
          <div className="row"><span className="mu">Compartment ID</span><b>{id}</b></div>
        </div>
        <Warn>Do not remove your umbrella while the machine is operating.</Warn>
      </div>
    );
  } else {
    const off = c.conn === 'offline';
    const ok = c.umb && !off && !c.fault && !net && !!uid;
    body = (
      <div className="view">
        <Head chip={<Chip c="p">{id}</Chip>} />
        <div className="hero">
          <Chip c={off ? 'y' : 'g'}>● {off ? 'Offline' : 'Available'}</Chip>
          <h1>Welcome to {id}</h1>
          <p>Ready to dry your umbrella? Select your umbrella type to get started.</p>
          <div className="art" style={{ color: 'var(--pr)' }}><Um s={64} sw={1.5} /></div>
        </div>
        {off && <Warn c="y">Connection lost. Machine data is unconfirmed, so drying cannot start.</Warn>}
        {netWarn}
        <div className="card">
          <b style={{ color: 'var(--pr2)' }}>Select Umbrella Type</b>
          <div className="opts" style={{ marginTop: 10 }}>
            {Object.entries(TYPES).map(([k, t]) => (
              <button key={k} className={'opt ' + (sel === k ? 'on' : '')} onClick={() => setSel(k)}>
                <Um s={34} /><b>{t[0]}</b><small className="mu">({t[1]})</small><span className="chip p">⏱ {t[2]} seconds</span>
              </button>
            ))}
          </div>
          <div className="row"><span className="mu">Estimated drying duration</span><b>{TYPES[sel][2]} seconds</b></div>
          <div className="row"><span className="mu">Umbrella sensor</span><Chip c={c.umb ? 'g' : 'a'}>{c.umb ? 'Umbrella detected' : 'No umbrella detected'}</Chip></div>
          <button className="btn" disabled={!ok} onClick={start}>▶ Start Drying</button>
          <button className="btn soft" onClick={enableN}>🔔 {nOn ? 'Notifications enabled' : 'Enable Completion Notifications'}</button>
          {!c.umb && <div className="mu" style={{ fontSize: 12, marginTop: 8 }}>Insert your umbrella to enable Start Drying.</div>}
        </div>
        {simBox(<button className="btn soft sm" onClick={() => act.setUmb(id, !c.umb)}>{c.umb ? 'Remove umbrella' : 'Insert umbrella'}</button>)}
        <div className="card">
          <b style={{ color: 'var(--pr2)' }}>User Instructions</b>
          <ul className="ins">
            {['Close your umbrella without fastening the strap.', 'Insert the umbrella vertically with the handle outside.', 'Select the umbrella type and start drying.', 'Wait for the completion alert and safety cover to unlock.', 'Gently remove your umbrella.'].map((t, i) => (
              <li key={i}><i>{i + 1}</i>{t}</li>
            ))}
          </ul>
        </div>
        <Warn>Do not force the safety cover open during operation.</Warn>
      </div>
    );
  }
  return <div className="wrap">{body}</div>;
}
