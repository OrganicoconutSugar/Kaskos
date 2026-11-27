import { useState, useEffect } from 'react';
import { NavLink, Link, Outlet, useNavigate } from 'react-router-dom';
import {
  Home,
  Wallet,
  Target,
  Users,
  BarChart3,
  LayoutGrid,
  Bell,
  Plus,
  X,
  WifiOff,
  CheckCheck,
} from '../ui/Illustration';
import { useAuth } from '../../context/AuthContext';
import { useApi, useAction } from '../../lib/api';
import { IconButton, Empty, Modal, Button } from '../ui';
import { Illustration } from '../ui/Illustration';
import QuickAdd from '../dashboard/QuickAdd';
import { today } from '../../lib/format';
export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="KasKos beranda">
      <span className="logo-mark">
        <Illustration name="wallet" size={43} />
      </span>
      <span>
        Kas<span className="logo-highlight">Kos</span>
      </span>
    </Link>
  );
}
const links = [
  ['/', 'Beranda', Home],
  ['/transaksi', 'Transaksi', Wallet],
  ['/budget', 'Budget', Target],
  ['/grup', 'Grup', Users],
  ['/laporan', 'Laporan', BarChart3],
];
function Notifications() {
  const [open, setOpen] = useState(false);
  const query = useApi('/notifications?unread=1', {
    refetchInterval: 60000,
    refetchIntervalInBackground: false,
  });
  const action = useAction();
  const navigate = useNavigate();
  return (
    <>
      <div className="notification-icon">
        <IconButton icon={Bell} label="Notifikasi" onClick={() => setOpen(true)} />
        {query.data?.unreadCount > 0 && <i />}
      </div>
      {open && (
        <Modal title="Notifikasi" onClose={() => setOpen(false)}>
          <Button
            variant="subtle"
            disabled={!query.data?.unreadCount || action.isPending}
            onClick={() => action.mutate({ path: '/notifications/read-all' })}
          >
            <CheckCheck size={17} /> Tandai semua dibaca
          </Button>
          {query.data?.items.length ? (
            query.data.items.map((n) => (
              <button
                key={n.id}
                className="notification-row"
                onClick={() => {
                  action.mutate({ path: `/notifications/${n.id}/read`, method: 'PATCH' });
                  setOpen(false);
                  navigate(
                    n.data?.billId
                      ? `/tagihan/${n.data.billId}`
                      : n.data?.groupId
                        ? `/grup/${n.data.groupId}`
                        : '/budget',
                  );
                }}
              >
                <strong>{n.title}</strong>
                <span>{n.body}</span>
              </button>
            ))
          ) : (
            <Empty
              emoji="🔔"
              title="Semua sudah terbaca"
              description="Kabar budget dan patunganmu akan muncul di sini."
            />
          )}
        </Modal>
      )}
    </>
  );
}
export default function AppShell() {
  const { user } = useAuth();
  const [quickDate, setQuickDate] = useState(today());
  const [quick, setQuick] = useState(false),
    [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return (
    <>
      <a className="skip-link" href="#main">
        Lewati ke konten
      </a>
      {!online && (
        <div className="offline-banner" role="status">
          <WifiOff size={16} /> Kamu sedang offline. Data terakhir tetap tersedia.
        </div>
      )}
      <div className="app-shell">
        <header className="topbar">
          <Logo />
          <nav className="desktop-nav" aria-label="Navigasi utama">
            {links.map(([to, label, Icon]) => (
              <NavLink
                end={to === '/'}
                key={to}
                to={to}
                className="nav-icon"
                aria-label={label}
                title={label}
              >
                <Icon size={22} />
              </NavLink>
            ))}
          </nav>
          <div className="topbar-actions">
            <Link
              to="/pengaturan"
              className="avatar"
              style={{ background: user.avatarColor }}
              aria-label="Profil dan pengaturan"
            >
              {user.name.slice(0, 1)}
            </Link>
            <Link to="/pengaturan" className="icon-button settings-icon" aria-label="Pengaturan">
              <LayoutGrid size={21} />
            </Link>
            <Notifications />
          </div>
        </header>
        <main id="main">
          <Outlet
            context={{
              setQuickDate,
              openQuick: (date = quickDate) => {
                setQuickDate(date);
                setQuick(true);
              },
            }}
          />
        </main>
        <footer className="app-footer">
          <span>Uang teratur, hidup lebih tenang.</span>
          <span>
            Dibuat untuk hari-hari anak kos <Illustration name="leaf" size={16} />
          </span>
        </footer>
      </div>
      <nav className="bottom-nav" aria-label="Navigasi seluler">
        {[links[0], links[1], links[2], null, links[3], links[4]].map((l) => {
          if (!l)
            return (
              <button
                key="add"
                className="nav-add"
                aria-label="Catat Cepat"
                onClick={() => {
                  setQuickDate(today());
                  setQuick(true);
                }}
              >
                <Plus size={27} />
              </button>
            );
          const Icon = l[2];
          return (
            <NavLink end={l[0] === '/'} key={l[0]} to={l[0]}>
              <Icon size={21} />
              <span>{l[1]}</span>
            </NavLink>
          );
        })}
      </nav>
      {quick && (
        <Modal title="Catat Cepat" onClose={() => setQuick(false)}>
          <QuickAdd date={quickDate} onSaved={() => setQuick(false)} />
        </Modal>
      )}
    </>
  );
}
