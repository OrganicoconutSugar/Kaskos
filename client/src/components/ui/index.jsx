import { useEffect, useId, useRef, forwardRef } from 'react';
import { ArrowUpRight, ArrowRight, X, Plus, RefreshCw, EmojiIcon } from './Illustration';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { moods } from '../../lib/format';
export function Card({ children, className = '', tone = '', ...props }) {
  const reduced = useReducedMotion();
  return (
    <motion.section
      initial={reduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`card ${tone} ${className}`}
      {...props}
    >
      {children}
    </motion.section>
  );
}
export function Button({ children, variant = '', className = '', busy = false, ...props }) {
  return (
    <button
      className={`button ${variant} ${className}`}
      disabled={busy || props.disabled}
      {...props}
    >
      {busy ? 'Menyimpan…' : children}
    </button>
  );
}
export function IconButton({ icon: Icon = ArrowUpRight, label, className = '', ...props }) {
  return (
    <button aria-label={label} title={label} className={`icon-button ${className}`} {...props}>
      <Icon size={20} />
    </button>
  );
}
export function SectionTitle({ children, to, action }) {
  return (
    <div className="section-title">
      <h2>{children}</h2>
      {to ? (
        <Link
          className="icon-button small"
          to={to}
          aria-label={typeof children === 'string' ? `Lihat ${children}` : 'Lihat selengkapnya'}
        >
          <ArrowUpRight size={19} />
        </Link>
      ) : (
        action
      )}
    </div>
  );
}
export const Field = forwardRef(function Field({ label, error, children, ...props }, ref) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children || <input ref={ref} id={id} aria-invalid={Boolean(error)} {...props} />}{' '}
      {error && (
        <span className="field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
});
export function MoneyInput({ value, onChange, label = 'Nominal', ...props }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="money-input">
        <span>Rp</span>
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          value={value ? Number(value).toLocaleString('id-ID') : ''}
          onChange={(e) => onChange(Math.min(999999999, Number(e.target.value.replace(/\D/g, ''))))}
          placeholder="0"
          {...props}
        />
      </div>
    </div>
  );
}
export function Select({ label, children, ...props }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} {...props}>
        {children}
      </select>
    </div>
  );
}
export function Tabs({ options, value, onChange }) {
  return (
    <div className="pill-tabs" role="tablist">
      {options.map((o) => {
        const item = typeof o === 'string' ? { value: o, label: o } : o;
        return (
          <button
            key={item.value}
            role="tab"
            aria-selected={value === item.value}
            className={value === item.value ? 'active' : ''}
            onClick={() => onChange(item.value)}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
export function Modal({ title, children, onClose, wide = false }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const previous = document.activeElement;
    if (!el.open) el.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      if (el.open) el.close();
      document.body.style.overflow = '';
      previous?.focus?.();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`modal ${wide ? 'wide' : ''}`}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) {
          const r = ref.current.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            onClose();
        }
      }}
    >
      <div className="modal-heading">
        <h2>{title}</h2>
        <IconButton icon={X} label="Tutup" onClick={onClose} />
      </div>
      {children}
    </dialog>
  );
}
export function Empty({
  emoji = '🌱',
  title = 'Masih kosong, nih',
  description = 'Mulai catat sedikit demi sedikit.',
  action,
}) {
  return (
    <div className="empty">
      <span>
        <EmojiIcon value={emoji} size={62} />
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
export function Loading() {
  return (
    <div className="loading-grid" aria-label="Memuat data" role="status">
      {[0, 1, 2].map((i) => (
        <div key={i} className="skeleton" />
      ))}
      <span className="sr-only">Memuat data…</span>
    </div>
  );
}
export function ErrorState({ error, retry }) {
  return (
    <Card>
      <Empty
        emoji="🌧️"
        title="Data belum bisa dimuat"
        description={error?.message || 'Periksa koneksi, lalu coba lagi.'}
        action={
          <Button onClick={retry}>
            <RefreshCw size={16} /> Coba lagi
          </Button>
        }
      />
    </Card>
  );
}
export function QueryState({ query, children }) {
  if (query.isLoading) return <Loading />;
  if (query.isError) return <ErrorState error={query.error} retry={query.refetch} />;
  return children(query.data);
}
export function Progress({ value }) {
  return (
    <div className="progress">
      <span
        style={{
          width: `${Math.min(100, Math.max(0, value || 0))}%`,
          background: value >= 100 ? '#F4512C' : value >= 80 ? '#F8C531' : '#B9D12E',
        }}
      />
    </div>
  );
}
export function MoodTile({ day, small = false }) {
  const m = moods[day.status] || moods.NONE;
  return (
    <div className={`mood ${small ? 'small' : ''}`} title={`${day.weekday}: ${m.label}`}>
      <span aria-label={m.label}>
        <EmojiIcon value={m.emoji} size={small ? 27 : 39} />
      </span>
      <small>{day.weekday}</small>
    </div>
  );
}
export function PageHeading({ eyebrow, children, description, action }) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{children}</h1>
        {description && <p>{description}</p>}
      </div>
      <div className="heading-actions">{action}</div>
    </div>
  );
}
