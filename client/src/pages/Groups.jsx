import { useRef, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  Plus,
  ArrowUpRight,
  Copy,
  Share2,
  UserPlus,
  Trash2,
  Check,
  ArrowRight,
  Bell,
  Pencil,
  X,
} from '../components/ui/Illustration';
import { toast } from 'sonner';
import { useApi, useAction } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { today, dayjs, money, dateLabel } from '../lib/format';
import {
  Card,
  Button,
  PageHeading,
  Modal,
  Field,
  Select,
  MoneyInput,
  QueryState,
  Empty,
  Tabs,
  IconButton,
  SectionTitle,
} from '../components/ui';
import { EmojiIcon } from '../components/ui/Illustration';

const groupIllustrations = [
  ['🏠', 'Rumah kos'],
  ['🤝', 'Patungan'],
  ['📚', 'Teman kuliah'],
  ['☕', 'Teman nongkrong'],
  ['💼', 'Tim kerja'],
  ['🎉', 'Acara'],
];

export default function Groups() {
  const query = useApi('/groups'),
    action = useAction(),
    navigate = useNavigate();
  const [mode, setMode] = useState(null),
    [name, setName] = useState(''),
    [emoji, setEmoji] = useState('🏠'),
    [code, setCode] = useState('');
  const closeModal = () => {
    setMode(null);
    setName('');
    setEmoji('🏠');
    setCode('');
  };
  return (
    <>
      <PageHeading
        eyebrow="BARENG-BARENG LEBIH RINGAN"
        description="Patungan jelas, pertemanan tetap lepas."
        action={
          <>
            <Button variant="subtle" onClick={() => setMode('join')}>
              Gabung dengan Kode
            </Button>
            <Button variant="dark" onClick={() => setMode('create')}>
              <Plus size={18} /> Buat Grup
            </Button>
          </>
        }
      >
        Grup patungan
      </PageHeading>
      <QueryState query={query}>
        {(groups) =>
          groups.length ? (
            <div className="groups-grid">
              {groups.map((g) => (
                <Link to={`/grup/${g.id}`} className="card group-card" key={g.id}>
                  <div className="group-cover">
                    <span>
                      <EmojiIcon value={g.emoji} size={62} />
                    </span>
                    <ArrowUpRight size={24} />
                  </div>
                  <h2>{g.name}</h2>
                  <p>{g.memberCount} anggota · patungan bersama</p>
                  <div className={`group-net ${g.myNet < 0 ? 'negative' : 'positive'}`}>
                    {g.myNet === 0
                      ? 'Lunas ✓'
                      : g.myNet < 0
                        ? `Kamu ditagih ${money(-g.myNet)}`
                        : `Kamu menagih ${money(g.myNet)}`}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <Card>
              <Empty
                emoji="🏡"
                title="Temukan gengmu"
                description="Buat grup kos atau gabung dengan kode dari teman."
                action={<Button onClick={() => setMode('create')}>Buat Grup Pertama</Button>}
              />
            </Card>
          )
        }
      </QueryState>
      {mode && (
        <Modal title={mode === 'create' ? 'Buat Grup Baru' : 'Gabung Grup'} onClose={closeModal}>
          <form
            className="form-stack"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const g = await action.mutateAsync({
                  path: mode === 'create' ? '/groups' : '/groups/join',
                  body: mode === 'create' ? { name, emoji } : { inviteCode: code },
                });
                toast.success('Grup siap!');
                closeModal();
                navigate(`/grup/${g.id}`);
              } catch {}
            }}
          >
            {mode === 'create' ? (
              <>
                <Field
                  label="Nama grup"
                  value={name}
                  placeholder="Geng Kos, Teman Kelas…"
                  required
                  maxLength={80}
                  onChange={(e) => setName(e.target.value)}
                />
                <Select
                  label="Ilustrasi grup"
                  value={emoji}
                  required
                  onChange={(e) => setEmoji(e.target.value)}
                >
                  {groupIllustrations.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
                <div className="icon-preview">
                  <EmojiIcon value={emoji} size={48} /> Pratinjau ilustrasi
                </div>
              </>
            ) : (
              <Field
                label="Kode undangan"
                value={code}
                required
                minLength={6}
                maxLength={6}
                placeholder="GENGKS"
                onChange={(e) => setCode(e.target.value.toUpperCase())}
              />
            )}
            <Button variant="gradient" busy={action.isPending}>
              {mode === 'create' ? 'Buat Grup' : 'Gabung Sekarang'}
              <ArrowRight size={18} />
            </Button>
          </form>
        </Modal>
      )}
    </>
  );
}

export function SettlementForm({ groupId, members, preset, onClose }) {
  const action = useAction();
  const activeMembers = members.filter((m) => !m.removedAt);
  const maxDate = dayjs.utc(today()).add(1, 'day').format('YYYY-MM-DD');
  const [form, setForm] = useState({
    fromMemberId: preset?.from || activeMembers[0]?.id || '',
    toMemberId: preset?.to || activeMembers[1]?.id || '',
    amount: preset?.amount || 0,
    date: today(),
    note: '',
    proofUrl: null,
  });
  const set = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));
  return (
    <Modal title="Catat Pelunasan" onClose={onClose}>
      {activeMembers.length < 2 ? (
        <p className="info-box">
          Tambahkan minimal dua anggota aktif di grup sebelum mencatat pelunasan.
        </p>
      ) : (
        <form
          className="form-stack"
          onSubmit={async (e) => {
            e.preventDefault();
            if (form.fromMemberId === form.toMemberId) {
              toast.error('Pengirim dan penerima harus berbeda.');
              return;
            }
            if (!form.amount) {
              toast.error('Isi nominal pelunasan terlebih dahulu.');
              return;
            }
            try {
              await action.mutateAsync({ path: `/groups/${groupId}/settlements`, body: form });
              toast.success('Pelunasan dicatat');
              onClose();
            } catch {}
          }}
        >
          <p className="info-box">
            Ini hanya pencatatan. Pastikan uang sudah benar-benar diterima.
          </p>
          {[
            ['fromMemberId', 'Dari'],
            ['toMemberId', 'Kepada'],
          ].map(([k, l]) => (
            <Select key={k} label={l} value={form[k]} onChange={(e) => set(k, e.target.value)}>
              {activeMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.displayName}
                </option>
              ))}
            </Select>
          ))}
          <MoneyInput value={form.amount} onChange={(v) => set('amount', v)} required />
          <Field
            label="Tanggal"
            type="date"
            value={form.date}
            max={maxDate}
            required
            onChange={(e) => set('date', e.target.value)}
          />
          <Field
            label="Catatan"
            value={form.note}
            maxLength={200}
            onChange={(e) => set('note', e.target.value)}
          />
          <ReceiptUpload
            label="Bukti pelunasan (opsional)"
            value={form.proofUrl}
            onChange={(v) => set('proofUrl', v)}
          />
          <Button variant="gradient" busy={action.isPending}>
            Konfirmasi Pelunasan
          </Button>
        </form>
      )}
    </Modal>
  );
}

export function ReceiptUpload({ label = 'Foto struk (opsional)', value, onChange }) {
  const action = useAction({ invalidate: false });
  const inputRef = useRef(null);
  return (
    <div className="field">
      <label>
        {label}
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={action.isPending}
          onChange={async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            if (file.size > 2 * 1024 * 1024) {
              toast.error('Foto maksimal 2 MB');
              e.target.value = '';
              return;
            }
            const body = new FormData();
            body.append('file', file);
            try {
              const r = await action.mutateAsync({ path: '/uploads', body });
              onChange(r.url);
            } catch {
            } finally {
              if (inputRef.current) inputRef.current.value = '';
            }
          }}
        />
      </label>
      <small>JPEG, PNG, atau WebP · maksimal 2 MB</small>
      {action.isPending && <span>Mengunggah…</span>}
      {value && (
        <div className="receipt-preview-wrap">
          <img className="receipt-preview" src={value} alt="Bukti yang diunggah" />
          <Button
            type="button"
            variant="subtle"
            onClick={() => {
              onChange(null);
              if (inputRef.current) inputRef.current.value = '';
            }}
          >
            <X size={15} /> Hapus foto
          </Button>
        </div>
      )}
    </div>
  );
}

export function GroupDetail() {
  const { id } = useParams(),
    query = useApi(`/groups/${id}`),
    action = useAction(),
    { user } = useAuth(),
    navigate = useNavigate();
  const [tab, setTab] = useState('Tagihan'),
    [settle, setSettle] = useState(null),
    [guest, setGuest] = useState(false),
    [name, setName] = useState(''),
    [editGroup, setEditGroup] = useState(null);
  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Disalin');
    } catch {
      toast.error('Tidak bisa menyalin. Kode undangan tersedia di halaman.');
    }
  };
  return (
    <QueryState query={query}>
      {(d) => {
        const me = d.members.find((m) => m.userId === user.id && !m.removedAt);
        const active = d.members.filter((m) => !m.removedAt);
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
        return (
          <>
            <Link to="/grup" className="back-link">
              ← Semua grup
            </Link>
            <PageHeading
              description={`${active.length} anggota · Kode undangan ${d.group.inviteCode}`}
              action={
                <>
                  {me.role === 'OWNER' && (
                    <Button
                      variant="subtle"
                      onClick={() =>
                        setEditGroup({ name: d.group.name, emoji: d.group.emoji || '🏠' })
                      }
                    >
                      <Pencil size={16} /> Ubah Grup
                    </Button>
                  )}
                  <Button variant="subtle" onClick={() => copy(d.group.inviteCode)}>
                    <Copy size={17} /> Salin Kode
                  </Button>
                  <Button
                    variant="subtle"
                    onClick={async () => {
                      const url = `${location.origin}/gabung/${d.group.inviteCode}`;
                      try {
                        if (navigator.share) await navigator.share({ title: d.group.name, url });
                        else await copy(url);
                      } catch {}
                    }}
                  >
                    <Share2 size={17} /> Bagikan Link
                  </Button>
                  <Link className="button dark" to={`/grup/${id}/tagihan/baru`}>
                    <Plus size={18} /> Tambah Tagihan
                  </Link>
                </>
              }
            >
              <EmojiIcon value={d.group.emoji} size={40} /> {d.group.name}
            </PageHeading>
            <Card tone={d.nets[me.id] < 0 ? 'blush' : 'lime'} className="group-balance">
              <div>
                <span>Saldo patunganmu</span>
                <h2>{money(Math.abs(d.nets[me.id]))}</h2>
                <p>
                  {d.nets[me.id] < 0
                    ? 'yang perlu kamu lunasi'
                    : d.nets[me.id] > 0
                      ? 'yang akan kamu terima'
                      : 'Semua lunas, semua lega'}
                </p>
              </div>
              <p>
                Pengeluaran split bill dicatat sesuai porsimu. Pelunasan hanya mengubah saldo grup.
              </p>
            </Card>
            <Tabs
              options={['Tagihan', 'Saldo', 'Pelunasan', 'Anggota']}
              value={tab}
              onChange={setTab}
            />
            <Card className="group-content">
              {tab === 'Tagihan' &&
                (d.bills.length ? (
                  <div>
                    {[...d.bills]
                      .sort((a, b) => b.date.localeCompare(a.date))
                      .map((b) => (
                        <Link className="bill-detail-row" key={b.id} to={`/tagihan/${b.id}`}>
                          <span className="settings-emoji">
                            <EmojiIcon value="🧾" size={38} />
                          </span>
                          <div>
                            <strong>{b.title}</strong>
                            <small>
                              {dateLabel(b.date)} · Ditalangi {b.paidBy.displayName}
                            </small>
                          </div>
                          <div className="align-right">
                            <strong>{money(b.total)}</strong>
                            <small>
                              Porsimu{' '}
                              {money(b.shares.find((s) => s.memberId === me.id)?.amount || 0)}
                            </small>
                          </div>
                          <ArrowUpRight size={18} />
                        </Link>
                      ))}
                  </div>
                ) : (
                  <Empty
                    emoji="🧾"
                    title="Belum ada patungan"
                    description="Makan bareng atau beli galon? Catat tagihan pertamamu."
                    action={
                      <Link className="button gradient" to={`/grup/${id}/tagihan/baru`}>
                        Tambah Tagihan
                      </Link>
                    }
                  />
                ))}
              {tab === 'Saldo' && (
                <>
                  <SectionTitle>Siapa menagih, siapa berutang?</SectionTitle>
                  {active.map((m) => (
                    <div className="settings-row" key={m.id}>
                      <span className="avatar">{m.displayName[0]}</span>
                      <strong>
                        {m.displayName} {m.id === me.id ? '(kamu)' : ''}
                      </strong>
                      <span className={`net-value ${d.nets[m.id] < 0 ? 'negative' : 'positive'}`}>
                        {d.nets[m.id] === 0
                          ? 'Lunas ✓'
                          : `${d.nets[m.id] > 0 ? 'Menagih' : 'Utang'} ${money(Math.abs(d.nets[m.id]))}`}
                      </span>
                    </div>
                  ))}
                  <SectionTitle>Saran Pelunasan</SectionTitle>
                  {d.suggestions.length ? (
                    d.suggestions.map((s, i) => (
                      <div className="settlement-suggestion" key={i}>
                        <div>
                          <strong>
                            {d.members.find((m) => m.id === s.from)?.displayName} →{' '}
                            {d.members.find((m) => m.id === s.to)?.displayName}
                          </strong>
                          <p>{money(s.amount)}</p>
                        </div>
                        <Button variant="gradient" onClick={() => setSettle(s)}>
                          <Check size={16} /> Catat Lunas
                        </Button>
                        {s.from !== me.id && (
                          <IconButton
                            icon={Bell}
                            label="Ingatkan"
                            onClick={async () => {
                              try {
                                const r = await action.mutateAsync({
                                  path: `/groups/${id}/remind`,
                                  body: { memberId: s.from },
                                });
                                if (r.guest) await copy(r.text);
                                else toast.success('Pengingat dikirim');
                              } catch {}
                            }}
                          />
                        )}
                      </div>
                    ))
                  ) : (
                    <Empty
                      emoji="🎉"
                      title="Semua saldo lunas"
                      description="Tidak ada utang yang perlu diselesaikan."
                    />
                  )}
                </>
              )}
              {tab === 'Pelunasan' && (
                <>
                  <SectionTitle
                    action={
                      <Button onClick={() => setSettle({})}>
                        <Plus size={16} /> Catat Pelunasan
                      </Button>
                    }
                  >
                    Riwayat Pelunasan
                  </SectionTitle>
                  {d.settlements.length ? (
                    d.settlements.map((s) => (
                      <div className="bill-detail-row" key={s.id}>
                        <span className="settings-emoji">
                          <EmojiIcon value="🤝" size={38} />
                        </span>
                        <div>
                          <strong>
                            {s.from.displayName} → {s.to.displayName}
                          </strong>
                          <small>
                            {dateLabel(s.date)} · {s.note || 'Pelunasan manual'}
                          </small>
                          {s.proofUrl && (
                            <a href={s.proofUrl} target="_blank" rel="noreferrer">
                              Lihat bukti
                            </a>
                          )}
                        </div>
                        <strong>{money(s.amount)}</strong>
                        {s.createdById === me.id &&
                          Date.now() - new Date(s.createdAt) < 86400000 && (
                            <IconButton
                              icon={Trash2}
                              label="Hapus pelunasan"
                              onClick={async () => {
                                if (confirm('Hapus pencatatan pelunasan ini?'))
                                  try {
                                    await action.mutateAsync({
                                      path: `/settlements/${s.id}`,
                                      method: 'DELETE',
                                    });
                                    toast.success('Pelunasan dihapus');
                                  } catch {}
                              }}
                            />
                          )}
                      </div>
                    ))
                  ) : (
                    <Empty
                      emoji="🤝"
                      title="Belum ada pelunasan"
                      description="Catat setelah uang benar-benar diterima."
                    />
                  )}
                </>
              )}
              {tab === 'Anggota' && (
                <>
                  <SectionTitle
                    action={
                      <Button onClick={() => setGuest(true)}>
                        <UserPlus size={17} /> Tambah Teman
                      </Button>
                    }
                  >
                    Teman segrup
                  </SectionTitle>
                  {active.map((m) => (
                    <div className="settings-row" key={m.id}>
                      <span className="avatar">{m.displayName[0]}</span>
                      <div>
                        <strong>{m.displayName}</strong>
                        <small>
                          {m.role === 'OWNER'
                            ? 'Pemilik'
                            : m.userId
                              ? 'Anggota'
                              : 'Tamu · tanpa akun'}
                        </small>
                      </div>
                      {m.role !== 'OWNER' && me.role === 'OWNER' && (
                        <IconButton
                          icon={Trash2}
                          label={`Hapus anggota ${m.displayName}`}
                          onClick={async () => {
                            if (
                              confirm(
                                'Hapus anggota ini? Anggota hanya bisa dihapus jika semua kewajibannya selesai.',
                              )
                            )
                              try {
                                await action.mutateAsync({
                                  path: `/groups/${id}/members/${m.id}`,
                                  method: 'DELETE',
                                });
                              } catch {}
                          }}
                        />
                      )}
                    </div>
                  ))}
                  {me.role === 'OWNER' ? (
                    <Button
                      variant="danger"
                      onClick={async () => {
                        if (
                          confirm(
                            'Hapus grup ini? Riwayat grup akan dihapus setelah semua saldo lunas.',
                          )
                        )
                          try {
                            await action.mutateAsync({ path: `/groups/${id}`, method: 'DELETE' });
                            navigate('/grup');
                          } catch {}
                      }}
                    >
                      Hapus Grup
                    </Button>
                  ) : (
                    <Button
                      variant="danger"
                      onClick={async () => {
                        if (confirm('Keluar dari grup ini?'))
                          try {
                            await action.mutateAsync({ path: `/groups/${id}/leave` });
                            navigate('/grup');
                          } catch {}
                      }}
                    >
                      Keluar Grup
                    </Button>
                  )}
                </>
              )}
            </Card>
            {settle && (
              <SettlementForm
                groupId={id}
                members={active}
                preset={settle}
                onClose={() => setSettle(null)}
              />
            )}
            {guest && (
              <Modal
                title="Tambah Teman Tanpa Akun"
                onClose={() => {
                  setGuest(false);
                  setName('');
                }}
              >
                <form
                  className="form-stack"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await action.mutateAsync({
                        path: `/groups/${id}/members`,
                        body: { displayName: name },
                      });
                      setGuest(false);
                      setName('');
                    } catch {}
                  }}
                >
                  <p className="muted">
                    Tamu bisa ikut patungan. Pengingat untuk tamu dapat disalin ke WhatsApp.
                  </p>
                  <Field
                    label="Nama teman"
                    required
                    value={name}
                    maxLength={80}
                    onChange={(e) => setName(e.target.value)}
                  />
                  <Button variant="gradient" busy={action.isPending}>
                    Tambah Teman
                  </Button>
                </form>
              </Modal>
            )}
            {editGroup && (
              <Modal title="Ubah Grup" onClose={() => setEditGroup(null)}>
                <form
                  className="form-stack"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await action.mutateAsync({
                        path: `/groups/${id}`,
                        method: 'PATCH',
                        body: editGroup,
                      });
                      toast.success('Grup diperbarui');
                      setEditGroup(null);
                    } catch {}
                  }}
                >
                  <Field
                    label="Nama grup"
                    required
                    maxLength={80}
                    value={editGroup.name}
                    onChange={(e) => setEditGroup({ ...editGroup, name: e.target.value })}
                  />
                  <Select
                    label="Ilustrasi grup"
                    value={editGroup.emoji}
                    onChange={(e) => setEditGroup({ ...editGroup, emoji: e.target.value })}
                  >
                    {!groupIllustrations.some(([v]) => v === editGroup.emoji) && (
                      <option value={editGroup.emoji}>Ilustrasi lama</option>
                    )}
                    {groupIllustrations.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                  <div className="icon-preview">
                    <EmojiIcon value={editGroup.emoji} size={48} /> Pratinjau ilustrasi
                  </div>
                  <Button variant="gradient" busy={action.isPending}>
                    Simpan Perubahan
                  </Button>
                </form>
              </Modal>
            )}
          </>
        );
      }}
    </QueryState>
  );
}

export function JoinGroup() {
  const { code } = useParams(),
    action = useAction(),
    navigate = useNavigate();
  return (
    <Card className="join-card">
      <Empty
        emoji="🏡"
        title="Ada tempat buat kamu"
        description={`Kamu diundang bergabung dengan kode ${code}.`}
        action={
          <Button
            variant="gradient"
            busy={action.isPending}
            onClick={async () => {
              try {
                const g = await action.mutateAsync({
                  path: '/groups/join',
                  body: { inviteCode: code },
                });
                navigate(`/grup/${g.id}`, { replace: true });
              } catch {}
            }}
          >
            Gabung Grup <ArrowRight size={18} />
          </Button>
        }
      />
    </Card>
  );
}
