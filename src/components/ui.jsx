import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { ST } from '../lib/logic';

export const Um = ({ s = 22, sw = 2 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 12a10.06 10.06 0 0 0-20 0Z" /><path d="M12 12v8a2 2 0 0 0 4 0" /><path d="M12 2v1" />
  </svg>
);

export const mmss = (n) => (n == null ? '--:--' : String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'));

export const Chip = ({ c, children, style }) => <span className={'chip ' + c} style={style}>{children}</span>;

export const Head = ({ chip }) => (
  <div className="top">
    <div className="logo"><Um s={34} /><div><b>DryBella</b><small>Dry. Compact. Ready to go.</small></div></div>
    {chip}
  </div>
);

export const Warn = ({ c = 'a', icon = '!', children }) => (
  <div className={'warn ' + c}><b>{icon}</b><span>{children}</span></div>
);

export const Ring = ({ label, v, color }) => (
  <div className="ringw">
    <svg width="220" height="220">
      <circle cx="110" cy="110" r="90" fill="none" stroke="var(--lav)" strokeWidth="14" />
      <circle cx="110" cy="110" r="90" fill="none" stroke={color || 'var(--pr)'} strokeWidth="14" strokeLinecap="round"
        strokeDasharray="565.5" strokeDashoffset={565.5 * (1 - v.pct / 100)} style={{ transition: 'stroke-dashoffset .4s' }} />
    </svg>
    <div className="in"><div style={{ color: 'var(--pr)' }}><Um s={34} /></div><div className="big">{mmss(v.rem)}</div>{label}</div>
  </div>
);

export const Prog = ({ v, cls = '' }) => (
  <>
    <div className="row" style={{ marginTop: 6 }}><b>Drying Progress</b><b style={{ color: 'var(--pr)' }}>{v.pct}%</b></div>
    <div className={'bar ' + cls}><i style={{ width: v.pct + '%' }} /></div>
  </>
);

export function Steps({ v }) {
  const i = v.sp === 'Completed' ? 4 : ST.indexOf(v.sp);
  const er = v.c.fault && v.s;
  return (
    <div className="steps">
      {ST.map((n, k) => {
        let cl = '', ic = k + 1;
        if (k < i) { cl = 'done'; ic = '✓'; } else if (k === i) { cl = er ? 'err' : 'act'; ic = er ? '✕' : '●'; }
        return <div key={n} className={'st ' + cl}><div className="dot">{ic}</div>{er && k === i ? 'Interrupted' : n}</div>;
      })}
    </div>
  );
}

export const Tiles = ({ v, c1, c2 }) => (
  <div className="tiles">
    <div className={'tile ' + c1}>Safety Lock Indicator<b>{v.lock}</b></div>
    <div className={'tile ' + c2}>Operation Status<b>{v.c.fault ? 'Stopped' : v.sp === 'Completed' ? 'Completed' : v.sp}</b></div>
  </div>
);

/** QR code image generated in the browser (no external service). */
export function Qr({ text, size = 92 }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let ok = true;
    QRCode.toDataURL(text, { width: size * 3, margin: 1 }).then((u) => ok && setSrc(u)).catch(() => {});
    return () => { ok = false; };
  }, [text, size]);
  return src ? <img src={src} width={size} height={size} alt={'QR code ' + text} /> : <span style={{ display: 'inline-block', width: size, height: size }} />;
}
