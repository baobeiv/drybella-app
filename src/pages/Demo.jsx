import { useStore } from '../lib/store.jsx';
import { IDS, derive } from '../lib/logic';
import { mmss } from '../components/ui.jsx';

const FAULT_BTNS = [['E02', 'Heater'], ['E03', 'Blower'], ['E04', 'Motor obstruction'], ['E05', 'Lock failure'], ['E06', 'Overheating'], ['E07', 'System failure']];

export default function Demo() {
  const { S, now, act, isAdmin, uid, cloud } = useStore();
  const dis = !isAdmin;
  return (
    <div className="wide view">
      <h2 style={{ margin: '0 0 4px' }}>Demonstration control panel</h2>
      <div className="mu">Presenter only. Not part of the customer dashboard.</div>
      {cloud && !isAdmin && (
        <div className="warn a">
          <b>!</b>
          <span>
            Presenter access is not enabled for this device, so these controls are locked. In the Firebase console open Realtime Database, add{' '}
            <code>admins → {uid || '(signing in…)'} → true</code>, then reload this page.
          </span>
        </div>
      )}
      <div className="btns"><button className="btn red sm" disabled={dis} onClick={() => act.resetAll()}>Reset all compartments</button></div>
      <div className="grid3">
        {IDS.map((i) => {
          const v = derive(S[i], now()), c = v.c;
          return (
            <div className="card" key={i}>
              <div className="row" style={{ paddingTop: 0 }}>
                <b style={{ fontSize: 18 }}>{i}</b>
                <span className={'chip ' + (c.fault ? 'r' : v.s ? 'p' : 'g')}>{v.ph}{c.conn === 'offline' ? ' · offline' : ''}</span>
              </div>
              <div className="mu">Timer <b style={{ color: 'var(--tx)' }}>{mmss(v.rem)}</b> · Umbrella {c.umb ? 'present' : 'absent'} · Lock {v.lock}{c.fault ? ' · ' + c.fault : ''}</div>
              <div className="btns">
                <button className="btn soft sm" disabled={dis} onClick={() => act.setUmb(i, !c.umb)}>{c.umb ? 'Remove umbrella' : 'Insert umbrella'}</button>
                <button className="btn soft sm" disabled={dis} onClick={() => act.skip(i)}>Skip +10s</button>
              </div>
              <div className="btns">
                {FAULT_BTNS.map((f) => <button key={f[0]} className="btn soft sm" disabled={dis} onClick={() => act.setFault(i, f[0])}>{f[1]}</button>)}
              </div>
              <div className="btns">
                <button className="btn soft sm" disabled={dis} onClick={() => act.setOffline(i, c.conn !== 'offline')}>{c.conn === 'offline' ? 'Restore network' : 'Disconnect network'}</button>
                <button className="btn soft sm" disabled={dis || !c.fault} onClick={() => act.restore(i)}>Restore after error</button>
                <button className="btn soft sm" disabled={dis} onClick={() => act.resetOne(i)}>Reset {i}</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
