import { afterEach, describe, it, expect, vi } from 'vitest';
import { api, queryClient } from '../../client/src/lib/api.js';
import { onlineManager } from '@tanstack/react-query';
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));
afterEach(() => {
  queryClient.clear();
  onlineManager.setOnline(true);
  vi.unstubAllGlobals();
});
describe('PWA offline', () => {
  it('menolak mutasi sekarang, tidak mengantre sampai online', async () => {
    vi.stubGlobal('navigator', { onLine: false });
    vi.stubGlobal('fetch', vi.fn());
    onlineManager.setOnline(false);
    const mutation = queryClient.getMutationCache().build(queryClient, {
      mutationFn: () => api('/transactions', { method: 'POST', body: { amount: 1000 } }),
    });
    await expect(mutation.execute()).rejects.toThrow('Butuh koneksi untuk menyimpan');
    expect(fetch).not.toHaveBeenCalled();
    expect(mutation.state.isPaused).toBe(false);
  });
  it('membuka profil sesi offline tanpa menunggu jaringan', async () => {
    vi.stubGlobal('navigator', { onLine: false });
    vi.stubGlobal('sessionStorage', {
      getItem: () => JSON.stringify({ id: 'offline-user', name: 'Rina' }),
    });
    vi.stubGlobal('fetch', vi.fn());
    onlineManager.setOnline(false);
    const result = await queryClient.fetchQuery({
      queryKey: ['/auth/me'],
      queryFn: () => api('/auth/me'),
    });
    expect(result.data.name).toBe('Rina');
    expect(fetch).not.toHaveBeenCalled();
  });
  it('memakai user id lintas tab dan DELETE tanpa body dummy', async () => {
    vi.stubGlobal('navigator', { onLine: true });
    vi.stubGlobal('localStorage', {
      getItem: (k) => (k === 'kaskos-user-id' ? 'user-tab-baru' : null),
    });
    vi.stubGlobal('sessionStorage', {
      getItem: (k) => (k === 'kaskos-user-id' ? 'user-tab-lama' : null),
    });
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: { success: true } }),
    });
    vi.stubGlobal('fetch', fetchMock);
    await api('/transactions/tx1', { method: 'DELETE' });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/transactions/tx1',
      expect.objectContaining({
        method: 'DELETE',
        body: undefined,
        headers: expect.objectContaining({ 'X-Kaskos-User': 'user-tab-baru' }),
      }),
    );
    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers['Content-Type']).toBeUndefined();
  });
});
