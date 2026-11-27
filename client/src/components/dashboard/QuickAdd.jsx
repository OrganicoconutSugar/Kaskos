import { useState, useEffect, useId } from 'react';
import { ArrowRight, ChevronDown } from '../ui/Illustration';
import { EmojiIcon } from '../ui/Illustration';
import { toast } from 'sonner';
import { useApi, useAction } from '../../lib/api';
import { today, money, dateLabel } from '../../lib/format';
import { Button, Field, Select, Loading, ErrorState } from '../ui';
export default function QuickAdd({ date = today(), topCategories, onSaved }) {
  const amountId = useId();
  const categories = useApi('/categories'),
    wallets = useApi('/wallets'),
    action = useAction();
  const [type, setType] = useState('EXPENSE'),
    [amount, setAmount] = useState(0),
    [categoryId, setCategory] = useState(''),
    [walletId, setWallet] = useState(''),
    [note, setNote] = useState(''),
    [all, setAll] = useState(false);
  const list = (categories.data || []).filter((c) => !c.archivedAt && c.type === type);
  const activeWallets = (wallets.data || []).filter((w) => !w.archivedAt);
  const top = type === 'EXPENSE' && topCategories?.length ? topCategories : list.slice(0, 5);
  useEffect(() => {
    if (!list.find((c) => c.id === categoryId)) setCategory(list[0]?.id || '');
  }, [categories.data, type]);
  useEffect(() => {
    if (!activeWallets.find((w) => w.id === walletId))
      setWallet(activeWallets.find((w) => w.isDefault)?.id || activeWallets[0]?.id || '');
  }, [wallets.data]);
  if (categories.isLoading || wallets.isLoading) return <Loading />;
  if (categories.error || wallets.error)
    return (
      <ErrorState
        error={categories.error || wallets.error}
        retry={() => {
          categories.refetch();
          wallets.refetch();
        }}
      />
    );
  const submit = async (e) => {
    e.preventDefault();
    if (!amount) return toast.error('Isi nominal terlebih dahulu.');
    try {
      const result = await action.mutateAsync({
        path: '/transactions',
        body: { type, amount, categoryId, walletId, date, note },
      });
      toast.success('Tercatat ✓');
      for (const a of result.alerts)
        toast.warning(`Budget ${a.categoryName} mencapai ${a.threshold}%`);
      setAmount(0);
      setNote('');
      onSaved?.();
    } catch {}
  };
  return (
    <form className="quick-add" onSubmit={submit}>
      <div className="quick-caption">
        <span className="mini-label">SEDIKIT DICATAT, BANYAK MANFAAT</span>
        <h3>
          {type === 'EXPENSE'
            ? date === today()
              ? 'Habis berapa hari ini?'
              : `Habis berapa (${dateLabel(date)})?`
            : 'Ada uang masuk?'}
        </h3>
        <p>Pilih kategori, lalu isi nominalnya.</p>
      </div>
      <div className="category-orbit">
        <div className="orbit-line" />
        {top.map((c, i) => (
          <button
            type="button"
            key={c.id}
            className={`orbit-category orbit-${i} ${categoryId === c.id ? 'selected' : ''}`}
            title={c.name}
            aria-label={`Kategori ${c.name}`}
            aria-pressed={categoryId === c.id}
            onClick={() => setCategory(c.id)}
          >
            <EmojiIcon value={c.icon} size={36} />
          </button>
        ))}
        <div className="orbit-center">
          <span>{list.find((c) => c.id === categoryId)?.name || 'Nominal'}</span>
          <div className="orbit-amount">
            <label htmlFor={amountId}>Rp</label>
            <input
              id={amountId}
              aria-label="Nominal catat cepat"
              inputMode="numeric"
              placeholder="0"
              value={amount ? amount.toLocaleString('id-ID') : ''}
              onChange={(e) =>
                setAmount(Math.min(999999999, Number(e.target.value.replace(/\D/g, ''))))
              }
            />
          </div>
          <small>
            {type === 'EXPENSE' ? 'pengeluaran' : 'pemasukan'} · {dateLabel(date)}
          </small>
        </div>
      </div>
      <button className="text-button more-category" type="button" onClick={() => setAll(!all)}>
        Kategori lainnya <ChevronDown size={14} />
      </button>
      {all && (
        <Select label="Kategori" value={categoryId} onChange={(e) => setCategory(e.target.value)}>
          {list.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      )}
      <Select label="Dari dompet" value={walletId} onChange={(e) => setWallet(e.target.value)}>
        {wallets.data
          .filter((w) => !w.archivedAt)
          .map((w) => (
            <option key={w.id} value={w.id}>
              {w.name} · {money(w.balance)}
            </option>
          ))}
      </Select>
      <Field
        label="Catatan (opsional)"
        placeholder="Buat apa, nih?"
        maxLength="200"
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <label className="toggle-row">
        <span>Catat sebagai pemasukan</span>
        <input
          type="checkbox"
          checked={type === 'INCOME'}
          onChange={(e) => setType(e.target.checked ? 'INCOME' : 'EXPENSE')}
        />
      </label>
      <Button busy={action.isPending} variant="gradient" className="full">
        Simpan {type === 'EXPENSE' ? 'Pengeluaran' : 'Pemasukan'} <ArrowRight size={18} />
      </Button>
    </form>
  );
}
