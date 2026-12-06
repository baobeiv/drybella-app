import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useStore } from './lib/store.jsx';
import { SIM_MODE } from './lib/config';
import { Toasts } from './lib/toast.jsx';
import Home from './pages/Home.jsx';
import Customer from './pages/Customer.jsx';
import Machine from './pages/Machine.jsx';
import Demo from './pages/Demo.jsx';
import QrSheet from './pages/QrSheet.jsx';

const SYNC = { local: 'local-only sync', online: 'cloud sync on', connecting: 'connecting…', offline: 'cloud offline', error: 'cloud error' };

export default function App() {
  const { status } = useStore();
  const { pathname } = useLocation();
  const isCustomer = /^\/compartment(?:\/|$)/i.test(pathname);
  return (
    <>
      {!isCustomer && <div className="sim">
        <span>{SIM_MODE ? 'SIMULATION MODE · hardware not connected' : 'LIVE'} · {SYNC[status]}</span>
        <span>
          <Link to="/">Hub</Link> · <Link to="/machine">Machine</Link> · <Link to="/demo">Demo</Link> · <Link to="/qr">QR</Link>
        </span>
      </div>}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/compartment/:id" element={<Customer />} />
        <Route path="/machine" element={<Machine />} />
        <Route path="/demo" element={<Demo />} />
        <Route path="/qr" element={<QrSheet />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toasts />
    </>
  );
}
