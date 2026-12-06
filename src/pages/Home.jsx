import { Link } from 'react-router-dom';
import { useStore } from '../lib/store.jsx';
import { IDS, derive } from '../lib/logic';
import { Um } from '../components/ui.jsx';

export default function Home() {
  const { S, now } = useStore();
  return (
    <div className="wide view">
      <div className="top">
        <div className="logo"><Um s={40} /><div><b style={{ fontSize: 26 }}>DryBella</b><small>IoT smart umbrella drying · Windres Sdn. Bhd.</small></div></div>
      </div>
      <div className="grid3">
        {IDS.map((i) => {
          const v = derive(S[i], now());
          return (
            <div className="card" key={i}>
              <div className="row"><b style={{ fontSize: 18 }}>Compartment {i}</b><span className={'chip ' + (v.c.fault ? 'r' : v.s ? 'p' : 'g')}>{v.ph}</span></div>
              <Link to={'/compartment/' + i}><button className="btn">Open customer dashboard</button></Link>
            </div>
          );
        })}
      </div>
      <div className="grid3">
        <div className="card"><b>Physical machine display</b><p className="mu">Three-compartment display with live QR codes, timers and lock status, synced to the same state.</p><Link to="/machine"><button className="btn soft">Open machine simulator</button></Link></div>
        <div className="card"><b>Demonstration control panel</b><p className="mu">Presenter only: umbrella sensor, faults, network loss, resets.</p><Link to="/demo"><button className="btn soft">Open control panel</button></Link></div>
      </div>
    </div>
  );
}
