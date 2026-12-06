import { Link } from 'react-router-dom';
import { useStore } from '../lib/store.jsx';
import { IDS, MACHINE, derive } from '../lib/logic';
import { qrUrl } from '../lib/config';
import { mmss, Qr } from '../components/ui.jsx';

export default function Machine() {
  const { S, now } = useStore();
  return (
    <div className="wide view">
      <h2 style={{ margin: '0 0 10px' }}>DryBella machine display <span className="mu" style={{ fontSize: 13 }}>({MACHINE})</span></h2>
      <div className="mach">
        {IDS.map((i) => {
          const v = derive(S[i], now());
          const b = v.c.fault ? 'r' : v.c.conn === 'offline' && !v.s ? 'y' : v.sp === 'Completed' ? 'a' : v.s ? 'p' : 'g';
          return (
            <div className="unit" key={i}>
              <h3>{i}</h3>
              <Link className="qr" to={'/compartment/' + i}><Qr text={qrUrl(i)} size={92} /></Link>
              <div className="t">{mmss(v.rem)}</div>
              <span className={'chip ' + b}>{v.ph === 'Completed' ? 'Awaiting Collection' : v.ph}</span>
              <div style={{ marginTop: 8, fontSize: 12, color: '#c4b5fd' }}>🔒 {v.lock}{v.c.conn === 'offline' ? ' · offline' : ''}</div>
            </div>
          );
        })}
      </div>
      <p className="mu">QR codes encode <code>{qrUrl('A1')}</code> (and A2, A3). Tap a QR to open it.</p>
    </div>
  );
}
