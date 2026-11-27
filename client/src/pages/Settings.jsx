import { useState, useEffect } from 'react';
import { Plus, LogOut, Download, Archive, Pencil, Trash2 } from '../components/ui/Illustration';
import { EmojiIcon } from '../components/ui/Illustration';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { api, useApi, useAction } from '../lib/api';
import { useInstallPrompt } from '../lib/pwa';
import { money } from '../lib/format';
import {
  Card,
  Button,
  IconButton,
  Field,
  Select,
  MoneyInput,
  Modal,
  PageHeading,
  SectionTitle,
  QueryState,
} from '../components/ui';

const categoryIllustrations = [
  ['🍜', 'Makanan'],
  ['🏠', 'Tempat tinggal'],
  ['🧺', 'Laundry'],
  ['🛵', 'Transportasi'],
  ['📚', 'Kuliah'],
  ['📱', 'Pulsa dan data'],
  ['☕', 'Nongkrong'],
  ['💌', 'Kiriman'],
  ['💼', 'Pekerjaan'],
  ['🎲', 'Lainnya'],
  ['🎁', 'Hadiah'],
];

export default function Settings() {
  const { user, logout } = useAuth(),
    wallets = useApi('/wallets'),
    categories = useApi('/categories'),
    action = useAction(),
    { canInstall, install } = useInstallPrompt();
  const [profile, setProfile] = useState({ ...user }),
    [editor, setEditor] = useState(null),
    [password, setPassword] = useState({ currentPassword: '', newPassword: '' }),
    [busySection, setBusySection] = useState(null);

  useEffect(() => {
    setProfile({ ...user });
  }, [user]);

  const save = async (section, path, body, method = 'PATCH') => {
    setBusySection(section);
    try {
      await action.mutateAsync({ path, body, method });
      toast.success('Perubahan tersimpan');
      return true;
    } catch {
      return false;
    } finally {
      setBusySection(null);
    }
  };

  return (
    <>
      <PageHeading
        eyebrow="SESUAIKAN DENGAN HARIMU"
        description="Dompet, kebiasaan, dan ruang pribadimu."
        action={
          canInstall && (
            <Button onClick={install}>
              <Download size={17} /> Pasang Aplikasi
            </Button>
          )
        }
      >
        Pengaturan
      </PageHeading>
      <div className="settings-grid">
        <div className="stack">
          <Card>
            <SectionTitle>Profil</SectionTitle>
            <form
              className="form-stack"
              onSubmit={(e) => {
                e.preventDefault();
                save('profile', '/me', {
                  name: profile.name,
                  monthlyAllowance: profile.monthlyAllowance,
                  payday: Number(profile.payday),
                  avatarColor: profile.avatarColor,
                });
              }}
            >
              <div className="profile-preview">
                <span className="avatar large" style={{ background: profile.avatarColor }}>
                  {profile.name?.[0]}
                </span>
                <div>
                  <strong>{user.name}</strong>
                  <small>{user.email}</small>
                </div>
              </div>
              <Field
                label="Nama"
                value={profile.name}
                maxLength={80}
                required
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              />
              <MoneyInput
                label="Uang bulanan"
                value={profile.monthlyAllowance}
                onChange={(v) => setProfile({ ...profile, monthlyAllowance: v })}
              />
              <div className="form-grid">
                <Field
                  label="Tanggal kiriman"
                  type="number"
                  min="1"
                  max="28"
                  value={profile.payday}
                  required
                  onChange={(e) => setProfile({ ...profile, payday: e.target.value })}
                />
                <Field
                  label="Warna avatar"
                  type="color"
                  value={profile.avatarColor}
                  onChange={(e) => setProfile({ ...profile, avatarColor: e.target.value })}
                />
              </div>
              <Button variant="gradient" busy={busySection === 'profile'}>
                Simpan Profil
              </Button>
            </form>
          </Card>
          <Card>
            <SectionTitle>Keamanan</SectionTitle>
            <form
              className="form-stack"
              onSubmit={async (e) => {
                e.preventDefault();
                setBusySection('password');
                try {
                  await api('/me/password', { method: 'PATCH', body: password });
                  toast.success('Password diganti. Silakan masuk kembali.');
                  await logout({ skipServer: true });
                } catch (err) {
                  toast.error(err.details?.map((d) => d.message).join(' ') || err.message);
                } finally {
                  setBusySection(null);
                }
              }}
            >
              <Field
                label="Password lama"
                type="password"
                autoComplete="current-password"
                required
                value={password.currentPassword}
                onChange={(e) => setPassword({ ...password, currentPassword: e.target.value })}
              />
              <Field
                label="Password baru"
                type="password"
                autoComplete="new-password"
                minLength="8"
                maxLength="72"
                placeholder="Minimal 8 karakter, huruf dan angka"
                required
                value={password.newPassword}
                onChange={(e) => setPassword({ ...password, newPassword: e.target.value })}
              />
              <Button busy={busySection === 'password'}>Ganti Password</Button>
            </form>
          </Card>
          <Button variant="danger" onClick={() => logout()}>
            <LogOut size={17} /> Keluar dari KasKos
          </Button>
        </div>
        <div className="stack">
          <Card>
            <SectionTitle
              action={
                <IconButton
                  icon={Plus}
                  label="Tambah dompet"
                  onClick={() =>
                    setEditor({
                      kind: 'wallets',
                      name: '',
                      type: 'CASH',
                      initialBalance: 0,
                      isDefault: false,
                      originalIsDefault: false,
                    })
                  }
                />
              }
            >
              Dompetmu
            </SectionTitle>
            <p className="muted">
              Pengeluaran split bill dicatat sesuai porsimu. Uang yang kamu talangi untuk orang lain
              belum terhitung sebagai pengeluaran.
            </p>
            <QueryState query={wallets}>
              {(items) =>
                items.map((w) => (
                  <div className={`settings-row ${w.archivedAt ? 'archived' : ''}`} key={w.id}>
                    <span className="settings-emoji">
                      <EmojiIcon
                        value={w.type === 'CASH' ? '👛' : w.type === 'BANK' ? '🏦' : '📱'}
                        size={38}
                      />
                    </span>
                    <div>
                      <strong>
                        {w.name} {w.isDefault && <small className="chip">Default</small>}
                      </strong>
                      <small>
                        {money(w.balance)} {w.archivedAt ? '· Diarsipkan' : ''}
                      </small>
                    </div>
                    <IconButton
                      icon={Pencil}
                      label={`Ubah dompet ${w.name}`}
                      onClick={() =>
                        setEditor({ ...w, kind: 'wallets', originalIsDefault: w.isDefault })
                      }
                    />
                  </div>
                ))
              }
            </QueryState>
          </Card>
          <Card>
            <SectionTitle
              action={
                <IconButton
                  icon={Plus}
                  label="Tambah kategori"
                  onClick={() =>
                    setEditor({
                      kind: 'categories',
                      name: '',
                      icon: '🎲',
                      color: '#D9EC5B',
                      type: 'EXPENSE',
                      budgetAmount: 0,
                    })
                  }
                />
              }
            >
              Kategorimu
            </SectionTitle>
            <QueryState query={categories}>
              {(items) =>
                items.map((c) => (
                  <div className={`settings-row ${c.archivedAt ? 'archived' : ''}`} key={c.id}>
                    <span className="settings-emoji">
                      <EmojiIcon value={c.icon} size={38} />
                    </span>
                    <div>
                      <strong>{c.name}</strong>
                      <small>
                        {c.type === 'EXPENSE' ? 'Pengeluaran' : 'Pemasukan'}{' '}
                        {c.archivedAt ? '· Diarsipkan' : ''}
                      </small>
                    </div>
                    <IconButton
                      icon={Pencil}
                      label={`Ubah kategori ${c.name}`}
                      onClick={() => setEditor({ ...c, kind: 'categories' })}
                    />
                  </div>
                ))
              }
            </QueryState>
          </Card>
        </div>
      </div>
      {editor && (
        <Modal
          title={`${editor.id ? 'Ubah' : 'Tambah'} ${editor.kind === 'wallets' ? 'Dompet' : 'Kategori'}`}
          onClose={() => setEditor(null)}
        >
          <form
            className="form-stack"
            onSubmit={async (e) => {
              e.preventDefault();
              const body =
                editor.kind === 'wallets'
                  ? {
                      name: editor.name,
                      type: editor.type,
                      initialBalance: editor.initialBalance,
                      isDefault: editor.isDefault,
                    }
                  : {
                      name: editor.name,
                      type: editor.type,
                      icon: editor.icon,
                      color: editor.color,
                      budgetAmount: editor.type === 'INCOME' ? 0 : editor.budgetAmount,
                    };
              if (
                await save(
                  'editor',
                  `/${editor.kind}${editor.id ? `/${editor.id}` : ''}`,
                  body,
                  editor.id ? 'PATCH' : 'POST',
                )
              )
                setEditor(null);
            }}
          >
            <Field
              label="Nama"
              value={editor.name}
              maxLength={80}
              required
              onChange={(e) => setEditor({ ...editor, name: e.target.value })}
            />
            <Select
              label="Jenis"
              value={editor.type}
              onChange={(e) => setEditor({ ...editor, type: e.target.value })}
            >
              {(editor.kind === 'wallets'
                ? [
                    ['CASH', 'Tunai'],
                    ['BANK', 'Bank'],
                    ['EWALLET', 'E-wallet'],
                  ]
                : [
                    ['EXPENSE', 'Pengeluaran'],
                    ['INCOME', 'Pemasukan'],
                  ]
              ).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Select>
            {editor.kind === 'wallets' ? (
              <>
                <MoneyInput
                  label="Saldo awal"
                  value={editor.initialBalance}
                  onChange={(v) => setEditor({ ...editor, initialBalance: v })}
                />
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={editor.isDefault}
                    disabled={Boolean(editor.originalIsDefault) || Boolean(editor.archivedAt)}
                    onChange={(e) => setEditor({ ...editor, isDefault: e.target.checked })}
                  />{' '}
                  Jadikan dompet default
                </label>
                {editor.originalIsDefault && (
                  <small className="muted">
                    Untuk mengganti dompet default, jadikan dompet lain sebagai default terlebih
                    dahulu.
                  </small>
                )}
              </>
            ) : (
              <>
                <div className="form-grid">
                  <Select
                    label="Ilustrasi kategori"
                    value={editor.icon}
                    required
                    onChange={(e) => setEditor({ ...editor, icon: e.target.value })}
                  >
                    {!categoryIllustrations.some(([value]) => value === editor.icon) && (
                      <option value={editor.icon}>Ikon lama</option>
                    )}
                    {categoryIllustrations.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                  <Field
                    label="Warna grafik"
                    type="color"
                    value={editor.color}
                    onChange={(e) => setEditor({ ...editor, color: e.target.value })}
                  />
                </div>
                <div className="icon-preview">
                  <EmojiIcon value={editor.icon} size={48} /> Pratinjau ilustrasi
                </div>
              </>
            )}
            <Button variant="gradient" busy={busySection === 'editor'}>
              Simpan
            </Button>
            {editor.id && (
              <div className="form-grid">
                <Button
                  type="button"
                  disabled={editor.kind === 'wallets' && Boolean(editor.originalIsDefault)}
                  onClick={async () => {
                    if (
                      await save('editor', `/${editor.kind}/${editor.id}`, {
                        archived: !editor.archivedAt,
                      })
                    )
                      setEditor(null);
                  }}
                >
                  <Archive size={16} />
                  {editor.archivedAt ? 'Pulihkan' : 'Arsipkan'}
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  disabled={editor.kind === 'wallets' && Boolean(editor.originalIsDefault)}
                  onClick={async () => {
                    if (
                      confirm('Hapus data ini? Data yang sudah dipakai harus diarsipkan.') &&
                      (await save('editor', `/${editor.kind}/${editor.id}`, undefined, 'DELETE'))
                    )
                      setEditor(null);
                  }}
                >
                  <Trash2 size={16} /> Hapus
                </Button>
              </div>
            )}
          </form>
        </Modal>
      )}
    </>
  );
}
