import { useEffect, useState } from 'react';

const subs = new Set();
export const toast = (t, b) => subs.forEach((f) => f({ id: Math.random(), t, b }));

/** In-app toast always; browser notification too when the user enabled them. */
export function notify(t, b, system) {
  toast(t, b);
  try {
    if (system && 'Notification' in window && Notification.permission === 'granted') new Notification('DryBella – ' + t, { body: b });
  } catch (e) { /* ignore */ }
}

export function Toasts() {
  const [list, setList] = useState([]);
  useEffect(() => {
    const f = (x) => {
      setList((a) => [...a, x]);
      setTimeout(() => setList((a) => a.filter((y) => y.id !== x.id)), 4200);
    };
    subs.add(f);
    return () => subs.delete(f);
  }, []);
  return (
    <div id="toasts">
      {list.map((x) => (
        <div className="toast" key={x.id}><b>{x.t}</b>{x.b}</div>
      ))}
    </div>
  );
}
