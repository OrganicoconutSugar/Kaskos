import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plus, Download, Trash2 } from '../components/ui/Illustration';
import { toast } from 'sonner';
import { api, useApi, useAction } from '../lib/api';
import { today, dayjs, dateLabel, money } from '../lib/format';
import {
  PageHeading,
  Card,
  Button,
  Modal,
  Field,
  MoneyInput,
  Select,
  Tabs,
  QueryState,
  Empty,
} from '../components/ui';
import { TransactionRows } from './Dashboard';

export function TransactionForm({ transaction, onClose }) {
  const categories = useApi('/categories'),
    wallets = useApi('/wallets'),
    action = useAction();
  const [form, setForm] = useState(
    transaction
      ? { ...transaction, date: transaction.date.slice(0, 10) }
      : { type: 'EXPENSE', amount: 0, date: today(), note: '', categoryId: '', walletId: '' },
  );
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const cats = (categories.data || []).filter(
    (c) => c.type === form.type && (!c.archivedAt || c.id === transaction?.categoryId),
  );
  const ws = (wallets.data || []).filter((w) => !w.archivedAt || w.id === transaction?.walletId);
  const submit = async (e) => {
    e.preventDefault();
    const body = {
      type: form.type,
      amount: form.amount,
      date: form.date,
      note: form.note,
      categoryId: form.categoryId || cats[0]?.id,
      walletId: form.walletId || ws.find((w) => w.isDefault)?.id || ws[0]?.id,
    };
    if (transaction?.billShareId) {
      delete body.type;
      delete body.amount;
      delete body.date;
    }
    try {
      const result = await action.mutateAsync({
        path: transaction ? `/transactions/${transaction.id}` : '/transactions',
        method: transaction ? 'PATCH' : 'POST',
        body,
      });
      toast.success('Transaksi tersimpan');
      result.alerts?.forEach((a) =>
        toast.warning(`Budget ${a.categoryName} mencapai ${a.threshold}%`),
      );
      onClose();
    } catch {}
  };
  return (
    <Modal title={transaction ? 'Ubah Transaksi' : 'Catat Transaksi'} onClose={onClose}>
      <form onSubmit={submit} className="form-stack">
        {transaction?.billShareId ? (
          <p className="info-box">
            Porsi split bill: nominal dan tanggal mengikuti tagihan. Catatan ini hanya untukmu.
          </p>
        ) : (
          <Tabs
            options={[
              { value: 'EXPENSE', label: 'Pengeluaran' },
              { value: 'INCOME', label: 'Pemasukan' },
            ]}
            value={form.type}
            onChange={(v) => {
              set('type', v);
              set('categoryId', '');
            }}
          />
        )}
        <MoneyInput
          value={form.amount}
          onChange={(v) => set('amount', v)}
          disabled={Boolean(transaction?.billShareId)}
          required
        />
        <div className="form-grid">
          <Select
            label="Kategori"
            value={form.categoryId || cats[0]?.id || ''}
            onChange={(e) => set('categoryId', e.target.value)}
          >
            {cats.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.archivedAt ? ' (Diarsipkan)' : ''}
              </option>
            ))}
          </Select>
          <Select
            label="Dompet"
            value={form.walletId || ws.find((w) => w.isDefault)?.id || ws[0]?.id || ''}
            onChange={(e) => set('walletId', e.target.value)}
          >
            {ws.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
                {w.archivedAt ? ' (Diarsipkan)' : ''}
              </option>
            ))}
          </Select>
        </div>
        <Field
          label="Tanggal"
          type="date"
          value={form.date}
          max={dayjs.utc(today()).add(1, 'day').format('YYYY-MM-DD')}
          onChange={(e) => set('date', e.target.value)}
          disabled={Boolean(transaction?.billShareId)}
          required
        />
        <Field
          label="Catatan"
          value={form.note}
          maxLength={200}
          onChange={(e) => set('note', e.target.value)}
        />
        <Button busy={action.isPending} variant="gradient" className="full">
          Simpan Transaksi
        </Button>
        {transaction && (
          <Button
            type="button"
            variant="danger"
            onClick={async () => {
              const message = transaction.billShareId
                ? 'Hapus catatan transaksi ini? Porsi di tagihan tetap ada.'
                : 'Hapus catatan transaksi ini?';
              if (!confirm(message)) return;
              try {
                await action.mutateAsync({
                  path: `/transactions/${transaction.id}`,
                  method: 'DELETE',
                });
                toast.success('Transaksi dihapus');
                onClose();
              } catch {}
            }}
          >
            <Trash2 size={16} /> Hapus Transaksi
          </Button>
        )}
      </form>
    </Modal>
  );
}

export default function Transactions() {
  const [searchParams] = useSearchParams(),
    location = useLocation(),
    navigate = useNavigate(),
    [page, setPage] = useState(1),
    [edit, setEdit] = useState(() => location.state?.editTransaction || null),
    [filters, setFilters] = useState({
      q: searchParams.get('q') || '',
      type: '',
      categoryId: '',
      walletId: '',
      from: '',
      to: '',
    }),
    [debouncedQ, setDebouncedQ] = useState(filters.q);

  useEffect(() => {
    const q = searchParams.get('q') || '';
    if (q) {
      setFilters((f) => (f.q === q ? f : { ...f, q }));
      setDebouncedQ(q);
      setPage(1);
    }
  }, [searchParams]);

  useEffect(() => {
    if (location.state?.editTransaction) {
      setEdit(location.state.editTransaction);
      navigate(location.pathname + location.search, { replace: true, state: null });
    }
  }, [location.state, location.pathname, location.search, navigate]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(filters.q), 300);
    return () => clearTimeout(timer);
  }, [filters.q]);

  const categories = useApi('/categories'),
    wallets = useApi('/wallets');

  const activeFilters = { ...filters, q: debouncedQ };
  const params = new URLSearchParams(
    Object.entries({ ...activeFilters, page, limit: 20 }).filter(([, v]) => v !== ''),
  );
  const exportParams = new URLSearchParams(
    Object.entries(activeFilters).filter(([, v]) => v !== ''),
  );

  const query = useQuery({
    queryKey: ['/transactions', params.toString()],
    queryFn: () => api(`/transactions?${params}`),
  });
  const update = (k, v) => {
    setFilters((f) => ({ ...f, [k]: v }));
    setPage(1);
  };
  const groups = query.data?.data.reduce((a, t) => {
    const key = t.date.slice(0, 10);
    (a[key] ||= []).push(t);
    return a;
  }, {});
  return (
    <>
      <PageHeading
        eyebrow="SATU CATATAN, SATU LANGKAH"
        description="Biar yang kecil-kecil nggak diam-diam jadi besar."
        action={
          <>
            <a
              className="button subtle"
              href={`/api/transactions/export.csv${exportParams.toString() ? `?${exportParams}` : ''}`}
              onClick={(e) => {
                if (!navigator.onLine) {
                  e.preventDefault();
                  toast.error('Butuh koneksi untuk mengekspor CSV.');
                }
              }}
            >
              <Download size={17} /> Ekspor CSV
            </a>
            <Button variant="dark" onClick={() => setEdit({})}>
              <Plus size={18} /> Tambah Transaksi
            </Button>
          </>
        }
      >
        Transaksimu
      </PageHeading>
      <Card className="filters">
        <Field
          label="Cari catatan"
          placeholder="Cari makan, kiriman…"
          value={filters.q}
          onChange={(e) => update('q', e.target.value)}
        />
        <Select label="Jenis" value={filters.type} onChange={(e) => update('type', e.target.value)}>
          <option value="">Semua jenis</option>
          <option value="EXPENSE">Pengeluaran</option>
          <option value="INCOME">Pemasukan</option>
        </Select>
        <Select
          label="Kategori"
          value={filters.categoryId}
          onChange={(e) => update('categoryId', e.target.value)}
        >
          <option value="">Semua kategori</option>
          {categories.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select
          label="Dompet"
          value={filters.walletId}
          onChange={(e) => update('walletId', e.target.value)}
        >
          <option value="">Semua dompet</option>
          {wallets.data?.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </Select>
        <Field
          label="Dari tanggal"
          type="date"
          value={filters.from}
          onChange={(e) => update('from', e.target.value)}
        />
        <Field
          label="Sampai tanggal"
          type="date"
          value={filters.to}
          onChange={(e) => update('to', e.target.value)}
        />
        <div className="filter-presets">
          <Button
            variant="subtle"
            onClick={() => {
              setFilters((f) => ({
                ...f,
                from: dayjs.utc(today()).subtract(6, 'day').format('YYYY-MM-DD'),
                to: today(),
              }));
              setPage(1);
            }}
          >
            7 hari terakhir
          </Button>
          <Button
            variant="subtle"
            onClick={() => {
              setFilters((f) => ({ ...f, from: today().slice(0, 7) + '-01', to: today() }));
              setPage(1);
            }}
          >
            Bulan ini
          </Button>
          <Button
            variant="subtle"
            onClick={() => {
              setFilters({ q: '', type: '', categoryId: '', walletId: '', from: '', to: '' });
              setDebouncedQ('');
              setPage(1);
            }}
          >
            Reset filter
          </Button>
        </div>
      </Card>
      <QueryState query={query}>
        {(result) => (
          <Card className="transaction-list">
            {result.data.length ? (
              Object.entries(groups).map(([date, rows]) => (
                <section key={date}>
                  <div className="date-group-heading">
                    <h3>{dateLabel(date)}</h3>
                    <span>
                      {money(
                        rows.reduce((n, t) => n + (t.type === 'INCOME' ? 1 : -1) * t.amount, 0),
                      )}
                    </span>
                  </div>
                  <TransactionRows rows={rows} onEdit={setEdit} />
                </section>
              ))
            ) : (
              <Empty
                emoji="🧾"
                title="Belum ada transaksi"
                description="Coba ganti filter atau catat transaksi pertamamu."
                action={<Button onClick={() => setEdit({})}>Catat Transaksi</Button>}
              />
            )}
            <div className="pagination">
              <Button variant="subtle" disabled={page === 1} onClick={() => setPage(page - 1)}>
                Sebelumnya
              </Button>
              <span>
                Halaman {page} · {result.meta.total} transaksi
              </span>
              <Button
                variant="subtle"
                disabled={page * 20 >= result.meta.total}
                onClick={() => setPage(page + 1)}
              >
                Berikutnya
              </Button>
            </div>
          </Card>
        )}
      </QueryState>
      {edit && (
        <TransactionForm transaction={edit.id ? edit : null} onClose={() => setEdit(null)} />
      )}
    </>
  );
}
