import { useState } from 'react';
import { SlidersHorizontal, Sparkles, ArrowRight } from '../components/ui/Illustration';
import { EmojiIcon } from '../components/ui/Illustration';
import { toast } from 'sonner';
import { useApi, useAction } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { money, dayjs } from '../lib/format';
import {
  Card,
  Button,
  PageHeading,
  Progress,
  Modal,
  MoneyInput,
  QueryState,
} from '../components/ui';

export default function Budget() {
  const query = useApi('/budgets/summary'),
    action = useAction(),
    { user } = useAuth();
  const [editing, setEditing] = useState(null);
  const editableItems = (query.data?.items || []).filter((c) => !c.archived);

  const auto = () => {
    if (!user.monthlyAllowance) {
      toast.error('Isi uang bulanan di Pengaturan terlebih dahulu.');
      return;
    }
    const weights = {
      Makan: 40,
      'Kos & Listrik': 15,
      Transport: 10,
      Kuliah: 10,
      'Pulsa & Data': 5,
      Laundry: 5,
      Nongkrong: 10,
      Lainnya: 5,
    };
    setEditing(
      editing.map((c) =>
        weights[c.name] !== undefined
          ? {
              ...c,
              budget: Math.floor((user.monthlyAllowance * weights[c.name]) / 100),
            }
          : c,
      ),
    );
  };

  return (
    <>
      <PageHeading
        eyebrow="KASIH TUJUAN KE SETIAP RUPIAH"
        description="Sedikit rencana hari ini, lebih tenang sampai akhir bulan."
        action={
          <Button
            variant="dark"
            onClick={() => setEditing(editableItems.map((c) => ({ ...c })))}
            disabled={!editableItems.length}
          >
            <SlidersHorizontal size={17} /> Atur Semua Budget
          </Button>
        }
      >
        Budget bulanan
      </PageHeading>
      <QueryState query={query}>
        {(d) => (
          <>
            <Card tone="lime" className="budget-overview">
              <div>
                <span>
                  Periode {dayjs.utc(d.period.start).format('D MMM')} –{' '}
                  {dayjs.utc(d.period.end).format('D MMM YYYY')}
                </span>
                <h2>{money(d.totalBudget)}</h2>
                <p>Total rencana pengeluaranmu</p>
              </div>
              <div>
                <small>Sudah terpakai</small>
                <strong>{money(d.totalSpent)}</strong>
              </div>
              <div>
                <small>Sisa budget</small>
                <strong>{money(d.totalBudget - d.totalSpent)}</strong>
              </div>
              <span className="chip">{d.period.daysToPayday} hari sampai kiriman</span>
            </Card>
            <div className="budget-grid">
              {d.items.map((c) =>
                c.archived ? (
                  <div key={c.categoryId} className="card budget-category archived">
                    <div className="budget-category-top">
                      <span>
                        <EmojiIcon value={c.icon} size={38} />
                      </span>
                      <span className="chip">Diarsipkan</span>
                    </div>
                    <h2>{c.name}</h2>
                    <p>
                      <strong>{money(c.spent)}</strong> <span>terpakai periode ini</span>
                    </p>
                    <small>
                      Kategori diarsipkan · pulihkan di Pengaturan untuk mengatur budget
                    </small>
                  </div>
                ) : (
                  <button
                    key={c.categoryId}
                    className="card budget-category"
                    onClick={() => setEditing([{ ...c }])}
                  >
                    <div className="budget-category-top">
                      <span>
                        <EmojiIcon value={c.icon} size={38} />
                      </span>
                      <ArrowRight size={18} />
                    </div>
                    <h2>{c.name}</h2>
                    <p>
                      <strong>{money(c.spent)}</strong> <span>/ {money(c.budget)}</span>
                    </p>
                    <Progress value={c.pct} />
                    <small>
                      {c.budget === 0
                        ? 'Budget belum diatur'
                        : `${
                            c.spent > c.budget
                              ? `Lebih ${money(c.spent - c.budget)}`
                              : `Sisa ${money(c.budget - c.spent)}`
                          } · ${Math.round(c.pct)}%`}
                    </small>
                  </button>
                ),
              )}
            </div>
          </>
        )}
      </QueryState>
      {editing && (
        <Modal title="Atur Budget" onClose={() => setEditing(null)}>
          <form
            className="form-stack"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await action.mutateAsync({
                  path: '/budgets',
                  method: 'PUT',
                  body: {
                    items: editing.map((c) => ({
                      categoryId: c.categoryId,
                      budgetAmount: c.budget,
                    })),
                  },
                });
                toast.success('Budget tersimpan');
                setEditing(null);
              } catch {}
            }}
          >
            {editing.length > 1 && (
              <Button type="button" variant="subtle" onClick={auto}>
                <Sparkles size={17} /> Bagi otomatis dari {money(user.monthlyAllowance)}
              </Button>
            )}
            {editing.map((c, i) => (
              <MoneyInput
                key={c.categoryId}
                label={c.name}
                value={c.budget}
                onChange={(v) =>
                  setEditing((items) => items.map((x, j) => (i === j ? { ...x, budget: v } : x)))
                }
              />
            ))}
            <Button variant="gradient" busy={action.isPending}>
              Simpan Budget
            </Button>
          </form>
        </Modal>
      )}
    </>
  );
}
