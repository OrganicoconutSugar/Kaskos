import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Plus, Trash2, ArrowLeft, ArrowRight, Check, Pencil } from '../components/ui/Illustration';
import { EmojiIcon } from '../components/ui/Illustration';
import { toast } from 'sonner';
import { useApi, useAction } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { calculateShares, allocateByWeights } from '../lib/split';
import { today, dayjs, money, dateLabel } from '../lib/format';
import {
  Card,
  Button,
  IconButton,
  Field,
  MoneyInput,
  Select,
  PageHeading,
  QueryState,
  Loading,
  ErrorState,
  Empty,
} from '../components/ui';
import { ReceiptUpload } from './Groups';

const modes = [
  ['EQUAL', 'Rata', 'Bagi sama besar ke semua peserta', '⚖️'],
  ['ITEMIZED', 'Per Item', 'Masing-masing bayar pesanannya', '🧾'],
  ['PERCENT', 'Persentase', 'Bagi dengan persentase pilihanmu', '💯'],
  ['EXACT', 'Nominal Manual', 'Tentukan porsi setiap orang', '✍️'],
];

const formatPercent = (bps) => String(Number(((bps || 0) / 100).toFixed(2)));

export default function BillWizard({ edit = false }) {
  const { id } = useParams(),
    bill = useApi(`/bills/${id}`, { enabled: edit }),
    groupId = edit ? bill.data?.groupId : id;
  const group = useApi(`/groups/${groupId}`, { enabled: Boolean(groupId) }),
    categories = useApi('/categories'),
    { user } = useAuth();
  if (group.isLoading || (edit && bill.isLoading)) return <Loading />;
  if (group.error || bill.error)
    return (
      <ErrorState
        error={group.error || bill.error}
        retry={() => {
          group.refetch();
          bill.refetch();
        }}
      />
    );
  if (!group.data) return <Loading />;
  return (
    <Wizard
      key={bill.data?.id || groupId}
      group={group.data}
      initial={edit ? bill.data : null}
      user={user}
      categories={categories.data || []}
    />
  );
}

function Wizard({ group, initial, user, categories }) {
  const navigate = useNavigate(),
    action = useAction(),
    [step, setStep] = useState(0);
  const members = group.members.filter((m) => !m.removedAt),
    me = members.find((m) => m.userId === user.id);
  const maxDate = dayjs.utc(today()).add(1, 'day').format('YYYY-MM-DD');

  const activeIds = new Set(members.map((m) => m.id));
  const initialParticipantIds = initial
    ? initial.shares.map((s) => s.memberId).filter((id) => activeIds.has(id))
    : members.map((m) => m.id);
  const effectiveParticipantIds = initialParticipantIds.length
    ? initialParticipantIds
    : members.map((m) => m.id);
  const defaultEqualBps = effectiveParticipantIds.length
    ? allocateByWeights(
        10000,
        effectiveParticipantIds.map(() => 1),
      )
    : [];
  const initialPercents =
    initial &&
    initial.splitMode === 'PERCENT' &&
    initialParticipantIds.length === initial.shares.length
      ? Object.fromEntries(initial.shares.map((s) => [s.memberId, s.bps || 0]))
      : Object.fromEntries(effectiveParticipantIds.map((id, i) => [id, defaultEqualBps[i]]));

  const [form, setForm] = useState(
    initial
      ? {
          title: initial.title,
          date: initial.date.slice(0, 10),
          paidByMemberId: activeIds.has(initial.paidById)
            ? initial.paidById
            : me?.id || members[0]?.id || '',
          categoryName: initial.categoryName,
          note: initial.note,
          receiptUrl: initial.receiptUrl,
          splitMode: initial.splitMode,
          participantIds: effectiveParticipantIds,
          total: initial.total,
          extraAmount: initial.extraAmount,
          items: initial.items.length
            ? initial.items.map((i) => ({
                name: i.name,
                price: i.price,
                qty: i.qty,
                assigneeIds: i.assignees
                  .map((a) => a.memberId)
                  .filter((id) => effectiveParticipantIds.includes(id)),
              }))
            : [{ name: '', price: 0, qty: 1, assigneeIds: [...effectiveParticipantIds] }],
          percents: initialPercents,
          amounts: Object.fromEntries(
            initial.shares
              .filter((s) => activeIds.has(s.memberId))
              .map((s) => [s.memberId, s.amount]),
          ),
        }
      : {
          title: '',
          date: today(),
          paidByMemberId: me?.id || members[0]?.id || '',
          categoryName: 'Makan',
          note: '',
          receiptUrl: null,
          splitMode: 'EQUAL',
          participantIds: effectiveParticipantIds,
          total: 0,
          extraAmount: 0,
          items: [{ name: '', price: 0, qty: 1, assigneeIds: [...effectiveParticipantIds] }],
          percents: initialPercents,
          amounts: {},
        },
  );

  // Keep draft text inputs for decimal percentages and negative discounts so typing never jumps.
  const [percentDrafts, setPercentDrafts] = useState(() =>
    Object.fromEntries(
      Object.entries(initialPercents).map(([id, bps]) => [id, formatPercent(bps)]),
    ),
  );
  const [extraDraft, setExtraDraft] = useState(() =>
    initial?.extraAmount ? String(initial.extraAmount) : '',
  );

  if (!me)
    return (
      <Card>
        <Empty
          emoji="🏡"
          title="Bukan anggota grup"
          description="Kamu tidak lagi tergabung di grup ini."
          action={
            <Link className="button gradient" to="/grup">
              Kembali ke Grup
            </Link>
          }
        />
      </Card>
    );

  const expenseCategories = categories.filter((c) => c.type === 'EXPENSE' && !c.archivedAt);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  let preview, error;
  try {
    preview = calculateShares(form);
  } catch (e) {
    error =
      {
        PERCENT_MISMATCH: 'Total persentase harus 100%.',
        SHARES_MISMATCH: 'Jumlah nominal peserta harus sama dengan total.',
        INVALID_TOTAL: 'Isi total tagihan yang valid.',
        INVALID_ITEM: 'Lengkapi harga, jumlah, dan peserta setiap item.',
        INVALID_PARTICIPANTS: 'Pilih minimal satu peserta.',
        EMPTY_ITEMS: 'Tambahkan minimal satu item.',
      }[e.code] || 'Periksa pembagian tagihan.';
  }

  const participantMembers = members.filter((m) => form.participantIds.includes(m.id));
  const toggleMember = (id) => {
    const ids = form.participantIds.includes(id)
      ? form.participantIds.filter((x) => x !== id)
      : [...form.participantIds, id];
    const weights = ids.length
      ? allocateByWeights(
          10000,
          ids.map(() => 1),
        )
      : [];
    const nextPercents = Object.fromEntries(ids.map((mid, i) => [mid, weights[i]]));
    setPercentDrafts(Object.fromEntries(ids.map((mid, i) => [mid, formatPercent(weights[i])])));
    setForm((prev) => ({
      ...prev,
      participantIds: ids,
      percents: nextPercents,
      items: prev.items.map((item) => ({
        ...item,
        assigneeIds: item.assigneeIds.filter((aid) => ids.includes(aid)),
      })),
    }));
  };

  const updateItem = (i, key, value) =>
    set(
      'items',
      form.items.map((item, j) => (i === j ? { ...item, [key]: value } : item)),
    );

  const selectSplitMode = (mode) => {
    setForm((prev) => ({
      ...prev,
      splitMode: mode,
      items:
        mode === 'ITEMIZED' && !prev.items.length
          ? [{ name: '', price: 0, qty: 1, assigneeIds: [...prev.participantIds] }]
          : prev.items,
    }));
  };

  const next = () => {
    if (step === 0) {
      if (!form.title.trim() || !form.date) return toast.error('Isi judul dan tanggal tagihan.');
      if (form.date > maxDate) return toast.error('Tanggal maksimal besok.');
    }
    if (step === 1 && !form.participantIds.length)
      return toast.error('Pilih minimal satu peserta.');
    if (
      step === 2 &&
      (error || (form.splitMode === 'ITEMIZED' && form.items.some((i) => !i.name.trim())))
    )
      return toast.error(error || 'Isi nama setiap item.');
    setStep(step + 1);
  };

  const itemizedSubtotal = form.items.reduce(
    (sum, item) => sum + (Number(item.price) || 0) * (Number(item.qty) || 0),
    0,
  );
  const previewTotal =
    preview?.total ??
    (form.splitMode === 'ITEMIZED'
      ? Math.max(0, itemizedSubtotal + (form.extraAmount || 0))
      : form.total);

  return (
    <>
      <Link className="back-link" to={`/grup/${group.group.id}`}>
        ← {group.group.name}
      </Link>
      <PageHeading description="Patungan yang jelas dimulai dari pembagian yang pas.">
        {initial ? 'Ubah tagihan' : 'Tambah tagihan'}
      </PageHeading>
      <div className="wizard-steps">
        {['Info', 'Peserta', 'Cara Bagi', 'Tinjau'].map((name, i) => (
          <button
            type="button"
            key={name}
            className={step === i ? 'active' : step > i ? 'done' : ''}
            disabled={i > step}
            onClick={() => setStep(i)}
          >
            <span>{step > i ? <Check size={15} /> : i + 1}</span>
            {name}
          </button>
        ))}
      </div>
      <div className="wizard-layout">
        <Card className="wizard-form">
          <form
            className="form-stack"
            onSubmit={async (e) => {
              e.preventDefault();
              if (step < 3) return next();
              if (!preview) return;
              try {
                const b = await action.mutateAsync({
                  path: initial ? `/bills/${initial.id}` : `/groups/${group.group.id}/bills`,
                  method: initial ? 'PATCH' : 'POST',
                  body: form,
                });
                toast.success('Tagihan tersimpan, porsi pribadi tercatat');
                navigate(`/tagihan/${b.id}`);
              } catch {}
            }}
          >
            {step === 0 && (
              <>
                <h2>Mulai dari ceritanya</h2>
                <Field
                  label="Judul tagihan"
                  placeholder="Makan bakso bareng"
                  value={form.title}
                  maxLength={80}
                  required
                  onChange={(e) => set('title', e.target.value)}
                />
                <div className="form-grid">
                  <Field
                    label="Tanggal"
                    type="date"
                    value={form.date}
                    max={maxDate}
                    required
                    onChange={(e) => set('date', e.target.value)}
                  />
                  <Select
                    label="Siapa yang menalangi?"
                    value={form.paidByMemberId}
                    onChange={(e) => set('paidByMemberId', e.target.value)}
                  >
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.displayName}
                        {m.id === me.id ? ' (kamu)' : ''}
                      </option>
                    ))}
                  </Select>
                </div>
                <Select
                  label="Kategori pengeluaran pribadi"
                  value={form.categoryName}
                  onChange={(e) => set('categoryName', e.target.value)}
                >
                  {form.categoryName &&
                    !expenseCategories.some((c) => c.name === form.categoryName) && (
                      <option value={form.categoryName}>{form.categoryName}</option>
                    )}
                  {expenseCategories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </Select>
                <Field
                  label="Catatan (opsional)"
                  value={form.note}
                  maxLength={200}
                  onChange={(e) => set('note', e.target.value)}
                />
                <ReceiptUpload value={form.receiptUrl} onChange={(v) => set('receiptUrl', v)} />
              </>
            )}
            {step === 1 && (
              <>
                <h2>Siapa saja yang ikut?</h2>
                <p className="muted">
                  Pilih teman yang ikut tagihan ini. Penalang boleh tidak ikut.
                </p>
                {members.map((m) => (
                  <label className="participant-row" key={m.id}>
                    <span className="avatar">{m.displayName[0]}</span>
                    <div>
                      <strong>{m.displayName}</strong>
                      <small>
                        {m.userId ? 'Porsi otomatis masuk catatan pribadi' : 'Tamu, tanpa akun'}
                      </small>
                    </div>
                    <input
                      type="checkbox"
                      checked={form.participantIds.includes(m.id)}
                      onChange={() => toggleMember(m.id)}
                    />
                  </label>
                ))}
              </>
            )}
            {step === 2 && (
              <>
                <h2>Mau dibagi bagaimana?</h2>
                <div className="split-mode-grid">
                  {modes.map(([value, label, description, emoji]) => (
                    <button
                      type="button"
                      className={form.splitMode === value ? 'selected' : ''}
                      key={value}
                      onClick={() => selectSplitMode(value)}
                    >
                      <span>
                        <EmojiIcon value={emoji} size={39} />
                      </span>
                      <strong>{label}</strong>
                      <small>{description}</small>
                    </button>
                  ))}
                </div>
                {form.splitMode !== 'ITEMIZED' && (
                  <MoneyInput
                    label="Total tagihan"
                    value={form.total}
                    onChange={(v) => set('total', v)}
                    required
                  />
                )}
                {form.splitMode === 'PERCENT' && (
                  <>
                    <div className="form-grid">
                      {participantMembers.map((m) => (
                        <Field
                          key={m.id}
                          label={`${m.displayName} (%)`}
                          type="text"
                          inputMode="decimal"
                          placeholder="0"
                          value={percentDrafts[m.id] ?? formatPercent(form.percents[m.id])}
                          onChange={(e) => {
                            const raw = e.target.value.replace(',', '.');
                            if (!/^\d*\.?\d{0,2}$/.test(raw)) return;
                            const num = raw === '' || raw === '.' ? 0 : Number(raw);
                            if (num > 100) return;
                            setPercentDrafts((prev) => ({ ...prev, [m.id]: raw }));
                            set('percents', {
                              ...form.percents,
                              [m.id]: Math.round(num * 100),
                            });
                          }}
                        />
                      ))}
                    </div>
                    <span className="muted">
                      Total:{' '}
                      {Number(
                        (
                          form.participantIds.reduce((s, id) => s + (form.percents[id] || 0), 0) /
                          100
                        ).toFixed(2),
                      )}
                      % dari 100%
                    </span>
                  </>
                )}
                {form.splitMode === 'EXACT' &&
                  participantMembers.map((m) => (
                    <MoneyInput
                      key={m.id}
                      label={m.displayName}
                      value={form.amounts[m.id] || 0}
                      onChange={(v) => set('amounts', { ...form.amounts, [m.id]: v })}
                    />
                  ))}
                {form.splitMode === 'ITEMIZED' && (
                  <>
                    {form.items.map((item, i) => (
                      <div className="item-card" key={i}>
                        <div className="item-heading">
                          <strong>Item {i + 1}</strong>
                          <IconButton
                            icon={Trash2}
                            type="button"
                            label="Hapus item"
                            onClick={() =>
                              set(
                                'items',
                                form.items.filter((_, j) => j !== i),
                              )
                            }
                          />
                        </div>
                        <Field
                          label="Nama item"
                          value={item.name}
                          required
                          maxLength={80}
                          onChange={(e) => updateItem(i, 'name', e.target.value)}
                        />
                        <div className="form-grid">
                          <MoneyInput
                            label="Harga satuan"
                            value={item.price}
                            onChange={(v) => updateItem(i, 'price', v)}
                          />
                          <Field
                            label="Jumlah"
                            type="number"
                            min="1"
                            max="1000"
                            value={item.qty}
                            required
                            onChange={(e) =>
                              updateItem(
                                i,
                                'qty',
                                Math.max(
                                  1,
                                  Math.min(1000, Math.trunc(Number(e.target.value) || 1)),
                                ),
                              )
                            }
                          />
                        </div>
                        <span className="field-label">Dibagi untuk</span>
                        <div className="assignee-pills">
                          {participantMembers.map((m) => (
                            <label key={m.id}>
                              <input
                                type="checkbox"
                                checked={item.assigneeIds.includes(m.id)}
                                onChange={() =>
                                  updateItem(
                                    i,
                                    'assigneeIds',
                                    item.assigneeIds.includes(m.id)
                                      ? item.assigneeIds.filter((id) => id !== m.id)
                                      : [...item.assigneeIds, m.id],
                                  )
                                }
                              />
                              {m.displayName}
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="subtle"
                      onClick={() =>
                        set('items', [
                          ...form.items,
                          { name: '', price: 0, qty: 1, assigneeIds: [...form.participantIds] },
                        ])
                      }
                    >
                      <Plus size={17} /> Tambah Item
                    </Button>
                    <Field
                      label="Biaya tambahan / diskon (Rp)"
                      type="text"
                      inputMode="numeric"
                      placeholder="0 (mis. -5000 untuk diskon)"
                      value={extraDraft}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/\s/g, '');
                        if (!/^-?\d*$/.test(raw)) return;
                        const num = raw === '' || raw === '-' ? 0 : Number(raw);
                        if (Math.abs(num) > 999999999) return;
                        setExtraDraft(raw);
                        set('extraAmount', num);
                      }}
                    />
                    <small className="muted">
                      Pajak, ongkir, atau service. Masukkan angka negatif untuk diskon.
                    </small>
                  </>
                )}
                {error && (
                  <p className="error-banner" role="status">
                    {error}
                  </p>
                )}
              </>
            )}
            {step === 3 && (
              <>
                <span className="review-emoji">
                  <EmojiIcon value="🧾" size={58} />
                </span>
                <h2>{form.title}</h2>
                <p className="muted">
                  {dateLabel(form.date)} · Ditalangi{' '}
                  {members.find((m) => m.id === form.paidByMemberId)?.displayName}
                </p>
                <div className="review-total">{money(preview?.total)}</div>
                {preview?.shares.map((s) => (
                  <div className="review-row" key={s.memberId}>
                    <span>{members.find((m) => m.id === s.memberId)?.displayName}</span>
                    <strong>{money(s.amount)}</strong>
                  </div>
                ))}
                <div className="info-box">
                  Porsi peserta yang punya akun otomatis menjadi pengeluaran pribadinya. Pelunasan
                  dicatat terpisah, tanpa transfer uang sungguhan.
                </div>
                {error && <p className="error-banner">{error}</p>}
              </>
            )}
            <div className="wizard-actions">
              {step > 0 && (
                <Button type="button" variant="subtle" onClick={() => setStep(step - 1)}>
                  <ArrowLeft size={16} /> Kembali
                </Button>
              )}
              <Button variant="gradient" busy={action.isPending} disabled={step === 3 && !preview}>
                {step === 3 ? 'Simpan Tagihan' : 'Lanjut'}
                <ArrowRight size={17} />
              </Button>
            </div>
          </form>
        </Card>
        <Card tone="lime" className="split-preview">
          <span className="mini-label">PRATINJAU LANGSUNG</span>
          <h2>
            Pas, sampai
            <br />
            rupiah terakhir.
          </h2>
          <span className="preview-symbol">÷</span>
          <p>
            {participantMembers.length} peserta · {modes.find((m) => m[0] === form.splitMode)?.[1]}
          </p>
          <strong>{money(previewTotal)}</strong>
          {preview?.shares.map((s) => (
            <div className="preview-row" key={s.memberId}>
              <span>{members.find((m) => m.id === s.memberId)?.displayName}</span>
              <b>{money(s.amount)}</b>
            </div>
          ))}
          <small>
            {preview
              ? '✓ Jumlah porsi sama dengan total'
              : 'Lengkapi tagihan untuk melihat pembagian.'}
          </small>
        </Card>
      </div>
    </>
  );
}

export function BillDetail() {
  const { id } = useParams(),
    query = useApi(`/bills/${id}`),
    { user } = useAuth(),
    action = useAction(),
    navigate = useNavigate();
  const group = useApi(`/groups/${query.data?.groupId}`, { enabled: Boolean(query.data?.groupId) });
  return (
    <QueryState query={query}>
      {(b) => {
        const me = group.data?.members.find((m) => m.userId === user.id && !m.removedAt),
          owner = me?.id === b.createdById;
        return (
          <>
            <Link className="back-link" to={`/grup/${b.groupId}`}>
              ← Kembali ke grup
            </Link>
            <PageHeading
              description={`${dateLabel(b.date)} · Ditalangi ${b.paidBy.displayName}`}
              action={
                owner && (
                  <>
                    <Link className="button subtle" to={`/tagihan/${id}/ubah`}>
                      <Pencil size={16} /> Ubah
                    </Link>
                    <Button
                      variant="danger"
                      onClick={async () => {
                        if (confirm('Hapus tagihan beserta seluruh catatan porsi pribadinya?'))
                          try {
                            await action.mutateAsync({ path: `/bills/${id}`, method: 'DELETE' });
                            navigate(`/grup/${b.groupId}`);
                          } catch {}
                      }}
                    >
                      <Trash2 size={17} /> Hapus
                    </Button>
                  </>
                )
              }
            >
              {b.title}
            </PageHeading>
            <div className="report-grid">
              <Card>
                <span className="muted">Total tagihan</span>
                <h2 className="detail-total">{money(b.total)}</h2>
                <span className="chip">{modes.find((m) => m[0] === b.splitMode)?.[1]}</span>
                {b.note && <p>{b.note}</p>}
                <h3 className="detail-subheading">Porsi masing-masing</h3>
                {b.shares.map((s) => (
                  <div className="review-row" key={s.id}>
                    <span>
                      {s.member.displayName} {s.memberId === me?.id ? '(kamu)' : ''}
                    </span>
                    <strong>{money(s.amount)}</strong>
                  </div>
                ))}
                <p className="info-box">
                  Porsi pribadi sudah dicatat saat tagihan dibuat. Lihat tab Saldo di grup untuk
                  pelunasan.
                </p>
              </Card>
              <Card>
                {b.items.length > 0 && (
                  <>
                    <h2>Rincian item</h2>
                    {b.items.map((i) => {
                      const assigneeNames = group.data
                        ? i.assignees
                            .map(
                              (a) =>
                                group.data.members.find((m) => m.id === a.memberId)?.displayName,
                            )
                            .filter(Boolean)
                            .join(', ')
                        : 'Memuat peserta…';
                      return (
                        <div className="review-row" key={i.id}>
                          <div>
                            <strong>{i.name}</strong>
                            <small>
                              {i.qty} × {money(i.price)} · {assigneeNames}
                            </small>
                          </div>
                          <strong>{money(i.qty * i.price)}</strong>
                        </div>
                      );
                    })}
                    {b.extraAmount !== 0 && (
                      <div className="review-row">
                        <span>{b.extraAmount < 0 ? 'Diskon' : 'Biaya tambahan'}</span>
                        <strong>{money(b.extraAmount)}</strong>
                      </div>
                    )}
                  </>
                )}
                {b.receiptUrl ? (
                  <>
                    <h3>Foto struk</h3>
                    <img className="receipt-full" src={b.receiptUrl} alt={`Struk ${b.title}`} />
                  </>
                ) : (
                  <p className="muted">Tidak ada foto struk yang dilampirkan.</p>
                )}
              </Card>
            </div>
          </>
        );
      }}
    </QueryState>
  );
}
