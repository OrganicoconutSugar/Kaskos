import { Suspense, lazy, Component } from 'react';
import { Routes, Route, Navigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import AppShell from './components/layout/AppShell';
import Auth from './pages/Auth';
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Transactions = lazy(() => import('./pages/Transactions'));
const Budget = lazy(() => import('./pages/Budget'));
const Settings = lazy(() => import('./pages/Settings'));
import { Loading, Empty, Button } from './components/ui';
const Reports = lazy(() => import('./pages/Reports'));
const Groups = lazy(() => import('./pages/Groups'));
const GroupDetail = lazy(() => import('./pages/Groups').then((m) => ({ default: m.GroupDetail })));
const JoinGroup = lazy(() => import('./pages/Groups').then((m) => ({ default: m.JoinGroup })));
const BillWizard = lazy(() => import('./pages/BillWizard'));
const BillDetail = lazy(() =>
  import('./pages/BillWizard').then((m) => ({ default: m.BillDetail })),
);
function RequireAuth() {
  const { user, loading, error } = useAuth(),
    location = useLocation();
  if (loading) return <Loading />;
  if (!user) {
    if (error && error.status !== 401)
      return (
        <Empty
          emoji="🌧️"
          title="Server belum tersambung"
          description={error.message}
          action={<Button onClick={() => window.location.reload()}>Coba lagi</Button>}
        />
      );
    return (
      <Navigate
        to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`}
        state={{ from: location.pathname + location.search }}
        replace
      />
    );
  }
  return <AppShell />;
}
export class ErrorBoundary extends Component {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <div className="fatal-error">
        <Empty
          emoji="🌧️"
          title="Ada yang tersendat"
          description="Catatanmu tetap tersimpan. Muat ulang untuk melanjutkan."
          action={<Button onClick={() => window.location.reload()}>Muat Ulang</Button>}
        />
      </div>
    ) : (
      this.props.children
    );
  }
}
export default function App() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/login" element={<Auth key="login" />} />
        <Route path="/register" element={<Auth key="register" register />} />
        <Route element={<RequireAuth />}>
          <Route index element={<Dashboard />} />
          <Route path="/transaksi" element={<Transactions />} />
          <Route path="/budget" element={<Budget />} />
          <Route path="/pengaturan" element={<Settings />} />
          <Route path="/laporan" element={<Reports />} />
          <Route path="/grup" element={<Groups />} />
          <Route path="/grup/:id" element={<GroupDetail />} />
          <Route path="/grup/:id/tagihan/baru" element={<BillWizard />} />
          <Route path="/tagihan/:id" element={<BillDetail />} />
          <Route path="/tagihan/:id/ubah" element={<BillWizard edit />} />
          <Route path="/gabung/:code" element={<JoinGroup />} />
        </Route>
        <Route
          path="*"
          element={
            <Empty
              emoji="🧭"
              title="Sepertinya salah jalan"
              description="Halaman ini belum ada. Yuk, kembali ke beranda."
              action={
                <Link className="button gradient" to="/">
                  Kembali ke Beranda
                </Link>
              }
            />
          }
        />
      </Routes>
    </Suspense>
  );
}
