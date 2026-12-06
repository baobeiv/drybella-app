import { useState } from 'react';
import { IDS } from '../lib/logic';
import { qrBase, qrUrl, saveQrBase } from '../lib/config';
import { toast } from '../lib/toast.jsx';
import { Qr } from '../components/ui.jsx';

export default function QrSheet() {
  const [, bump] = useState(0);
  const [val, setVal] = useState(() => { try { return localStorage.getItem('db-qb') || ''; } catch (e) { return ''; } });
  const update = () => { saveQrBase(val); toast('QR codes updated', qrBase()); bump((x) => x + 1); };
  return (
    <div className="wide view">
      <h2 style={{ margin: '0 0 4px' }}>Compartment QR codes</h2>
      <div className="card noprint">
        <b>Address used in the QR codes</b>
        <p className="mu">By default this is the address you opened this site from ({window.location.origin}), so QR codes made on the deployed site point to the deployed site. Only fill this in to force a custom domain.</p>
        <div className="btns">
          <input className="qin" value={val} onChange={(e) => setVal(e.target.value)} placeholder="https://drybella.my" />
          <button className="btn sm" onClick={update}>Update QR codes</button>
        </div>
      </div>
      <div className="grid3">
        {IDS.map((i) => (
          <div className="card" style={{ textAlign: 'center' }} key={i}>
            <b style={{ fontSize: 20 }}>DryBella · {i}</b>
            <div className="qr" style={{ margin: '10px 0' }}><Qr text={qrUrl(i)} size={220} /></div>
            <div className="mu" style={{ fontSize: 11, wordBreak: 'break-all' }}>{qrUrl(i)}</div>
            <div style={{ marginTop: 8 }}><span className="chip p">Scan to dry your umbrella</span></div>
          </div>
        ))}
      </div>
      <p className="mu noprint">To save a QR code: right-click or long-press it and choose Save image. To print all three: use your browser's Print and choose Save as PDF.</p>
    </div>
  );
}
