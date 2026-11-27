import { useState } from 'react';
import { Link, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Check, Eye, EyeOff } from '../components/ui/Illustration';
import { useAuth } from '../context/AuthContext';
import { Logo } from '../components/layout/AppShell';
import { Button, Field, Loading } from '../components/ui';
import { EmojiIcon } from '../components/ui/Illustration';
const loginSchema = z.object({
  email: z.string().trim().email('Masukkan alamat email yang valid.'),
  password: z.string().min(1, 'Isi password.').max(72),
});
const registerSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(80, 'Maksimal 80 karakter.'),
  email: z.string().trim().email('Masukkan alamat email yang valid.'),
  password: z
    .string()
    .min(8, 'Minimal 8 karakter.')
    .max(72)
    .regex(/[a-zA-Z]/, 'Tambahkan huruf.')
    .regex(/[0-9]/, 'Tambahkan angka.'),
  monthlyAllowance: z.coerce.number().int().min(0).max(999999999).default(0),
  payday: z.coerce.number().int().min(1).max(28).default(1),
});
export default function Auth({ register: registerMode = false }) {
  const auth = useAuth(),
    navigate = useNavigate(),
    location = useLocation();
  const [error, setError] = useState(''),
    [show, setShow] = useState(false);
  const form = useForm({
    resolver: zodResolver(registerMode ? registerSchema : loginSchema),
    defaultValues: registerMode
      ? { name: '', email: '', password: '', payday: 1, monthlyAllowance: 0 }
      : { email: '', password: '' },
  });
  if (auth.loading) return <Loading />;
  if (auth.user) return <Navigate to="/" replace />;
  const submit = async (values) => {
    setError('');
    try {
      await auth.login(registerMode ? 'register' : 'login', values);
      const target =
        location.state?.from || new URLSearchParams(location.search).get('next') || '/';
      navigate(
        target.startsWith('/') && !target.startsWith('//') && !target.includes('\\') ? target : '/',
        { replace: true },
      );
    } catch (e) {
      setError(e.message);
    }
  };
  return (
    <div className="auth-page">
      <section className="auth-story">
        <Logo />
        <div>
          <span className="eyebrow">TEMAN BAIK DOMPETMU</span>
          <h1>
            Akhir bulan?
            <br />
            Tetap <span>tenang.</span>
          </h1>
          <p>
            Uang kiriman cukup,
            <br />
            patungan tanpa ribet.
          </p>
          <div className="auth-moods">
            <span>
              <EmojiIcon value="😎" size={58} />
            </span>
            <span>
              <EmojiIcon value="🙂" size={58} />
            </span>
            <span>
              <EmojiIcon value="🥳" size={58} />
            </span>
          </div>
          <ul>
            <li>
              <Check size={18} /> Tahu uangmu bertahan berapa lama
            </li>
            <li>
              <Check size={18} /> Patungan pas, sampai rupiah terakhir
            </li>
            <li>
              <Check size={18} /> Kebiasaan kecil, keuangan lebih sehat
            </li>
          </ul>
        </div>
        <small>Satu tempat untuk uangmu dan patunganmu.</small>
      </section>
      <section className="auth-form">
        <div className="auth-form-inner">
          <span className="mini-label">MULAI DARI SINI</span>
          <h2>{registerMode ? 'Kenalan dulu, yuk' : 'Senang kamu kembali'}</h2>
          <p>
            {registerMode
              ? 'Buat ruang kecil untuk rencana besarmu.'
              : 'Dompetmu punya cerita. Yuk, cek hari ini.'}
          </p>
          <form onSubmit={form.handleSubmit(submit)}>
            {registerMode && (
              <Field
                label="Nama"
                autoComplete="name"
                {...form.register('name')}
                error={form.formState.errors.name?.message}
              />
            )}
            <Field
              label="Email"
              type="email"
              placeholder="nama@email.com"
              autoComplete="email"
              {...form.register('email')}
              error={form.formState.errors.email?.message}
            />
            <div className="password-field">
              <Field
                label="Password"
                type={show ? 'text' : 'password'}
                placeholder="Minimal 8 karakter"
                autoComplete={registerMode ? 'new-password' : 'current-password'}
                {...form.register('password')}
                error={form.formState.errors.password?.message}
              />
              <button
                type="button"
                aria-label={show ? 'Sembunyikan password' : 'Tampilkan password'}
                onClick={() => setShow(!show)}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {registerMode && (
              <div className="form-grid">
                <Field
                  label="Uang bulanan (Rp)"
                  type="number"
                  min="0"
                  {...form.register('monthlyAllowance')}
                />
                <Field
                  label="Tanggal kiriman"
                  type="number"
                  min="1"
                  max="28"
                  {...form.register('payday')}
                />
              </div>
            )}
            {error && (
              <p role="alert" className="error-banner">
                {error}
              </p>
            )}
            <Button className="full" variant="gradient" busy={form.formState.isSubmitting}>
              {registerMode ? 'Buat Akun' : 'Masuk ke KasKos'}
              <ArrowRight size={19} />
            </Button>
          </form>
          <p className="auth-switch">
            {registerMode ? 'Sudah punya akun?' : 'Baru di KasKos?'}{' '}
            <Link to={`${registerMode ? '/login' : '/register'}${location.search}`}>
              {registerMode ? 'Masuk' : 'Daftar gratis'}
            </Link>
          </p>
          {!registerMode && (
            <div className="demo-login">
              <span>Kenali KasKos dengan data contoh</span>
              <Button
                variant="subtle"
                onClick={() => {
                  form.setValue('email', 'demo@kaskos.app');
                  form.setValue('password', 'Demo1234!');
                }}
              >
                Isi akun demo <ArrowUpRightIcon />
              </Button>
              <small>demo@kaskos.app · Demo1234!</small>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
function ArrowUpRightIcon() {
  return <ArrowRight size={16} />;
}
