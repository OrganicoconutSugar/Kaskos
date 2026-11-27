import { QueryClient, useQuery, useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';

export const queryClient = new QueryClient({
  defaultOptions: {
    // Let the service worker serve cached GETs, and reject offline writes immediately.
    queries: { staleTime: 30000, retry: 1, refetchOnWindowFocus: true, networkMode: 'always' },
    mutations: { networkMode: 'always' },
  },
});

export function getActiveUserId() {
  try {
    return (
      globalThis.localStorage?.getItem('kaskos-user-id') ||
      globalThis.sessionStorage?.getItem('kaskos-user-id') ||
      null
    );
  } catch {
    return null;
  }
}

export function setActiveUser(user) {
  if (!user?.id) return;
  try {
    globalThis.localStorage?.setItem('kaskos-user-id', user.id);
    globalThis.sessionStorage?.setItem('kaskos-user-id', user.id);
    globalThis.sessionStorage?.setItem('kaskos-offline-user', JSON.stringify(user));
  } catch {}
}

export async function api(path, options = {}) {
  const method = options.method || 'GET';
  if (path === '/auth/me' && !navigator.onLine) {
    const saved = globalThis.sessionStorage?.getItem('kaskos-offline-user');
    if (saved) return { data: JSON.parse(saved) };
  }
  if (method !== 'GET' && !navigator.onLine) throw new Error('Butuh koneksi untuk menyimpan');
  const activeUserId = getActiveUserId();
  const isForm = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const hasJsonBody = !isForm && options.body !== undefined;
  const response = await fetch(`/api${path}`, {
    credentials: 'include',
    ...options,
    headers: isForm
      ? { ...options.headers }
      : {
          ...(hasJsonBody ? { 'Content-Type': 'application/json' } : {}),
          ...(activeUserId ? { 'X-Kaskos-User': activeUserId } : {}),
          ...options.headers,
        },
    body: isForm ? options.body : hasJsonBody ? JSON.stringify(options.body) : undefined,
  });
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error('Server belum terhubung. Coba lagi sebentar.');
  }
  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/auth/'))
      globalThis.window?.dispatchEvent(new Event('session-expired'));
    const error = new Error(result.error?.message || 'Permintaan gagal.');
    error.status = response.status;
    error.details = result.error?.details;
    throw error;
  }
  if (path === '/auth/me' && result.data) setActiveUser(result.data);
  return result;
}

export const useApi = (path, options = {}) =>
  useQuery({ queryKey: [path], queryFn: () => api(path).then((r) => r.data), ...options });

export function useAction({ invalidate = true } = {}) {
  return useMutation({
    mutationFn: ({ path, method = 'POST', body }) =>
      api(path, { method, body }).then((r) => r.data),
    onSuccess: () => {
      if (invalidate) queryClient.invalidateQueries();
    },
    onError: (error) =>
      toast.error(error.details?.map((d) => d.message).join(' ') || error.message),
  });
}

export async function clearPrivateCache() {
  queryClient.clear();
  try {
    globalThis.localStorage?.removeItem('kaskos-user-id');
    globalThis.sessionStorage?.removeItem('kaskos-user-id');
    globalThis.sessionStorage?.removeItem('kaskos-offline-user');
  } catch {}
  if (typeof window !== 'undefined' && 'caches' in window)
    for (const key of await caches.keys())
      if (key.startsWith('kaskos-api')) await caches.delete(key);
  globalThis.navigator?.serviceWorker?.controller?.postMessage({ type: 'CLEAR_PRIVATE_CACHE' });
}
