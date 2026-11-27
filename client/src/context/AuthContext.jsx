import { createContext, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api, clearPrivateCache, queryClient, setActiveUser, useApi } from '../lib/api';

const Context = createContext();

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const query = useApi('/auth/me', { retry: false });

  useEffect(() => {
    const expired = async () => {
      await clearPrivateCache();
      queryClient.setQueryData(['/auth/me'], null);
      navigate('/login');
    };
    const onStorage = async (e) => {
      if (e.key !== 'kaskos-user-id') return;
      if (!e.newValue) {
        queryClient.clear();
        sessionStorage.removeItem('kaskos-user-id');
        sessionStorage.removeItem('kaskos-offline-user');
        queryClient.setQueryData(['/auth/me'], null);
        navigate('/login');
      } else if (e.newValue !== e.oldValue) {
        queryClient.clear();
        sessionStorage.setItem('kaskos-user-id', e.newValue);
        sessionStorage.removeItem('kaskos-offline-user');
        queryClient.invalidateQueries({ queryKey: ['/auth/me'] });
      }
    };
    window.addEventListener('session-expired', expired);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('session-expired', expired);
      window.removeEventListener('storage', onStorage);
    };
  }, [navigate]);

  const login = async (path, body) => {
    await clearPrivateCache();
    const result = await api(`/auth/${path}`, { method: 'POST', body });
    setActiveUser(result.data);
    queryClient.setQueryData(['/auth/me'], result.data);
    return result.data;
  };

  const logout = async ({ skipServer = false } = {}) => {
    if (!skipServer) {
      if (navigator.onLine) {
        try {
          await api('/auth/logout', { method: 'POST' });
        } catch {
          toast.warning('Sesi lokal dibersihkan. Server tidak terjangkau saat keluar.');
        }
      } else {
        toast.info('Keluar dari perangkat ini. Sesi server akan berakhir saat online.');
      }
    }
    await clearPrivateCache();
    queryClient.setQueryData(['/auth/me'], null);
    navigate('/login');
  };

  return (
    <Context.Provider
      value={{ user: query.data, loading: query.isLoading, error: query.error, login, logout }}
    >
      {children}
    </Context.Provider>
  );
}

export const useAuth = () => useContext(Context);
