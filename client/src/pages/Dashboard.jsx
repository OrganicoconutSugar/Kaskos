import { useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import {
  ArrowUpRight,
  ArrowRight,
  Plus,
  Wallet,
  Smile,
  Heart,
  Search,
  ChevronLeft,
  ChevronRight,
  Info,
  Sparkles,
  TrendingDown,
  MoveUpRight,
} from '../components/ui/Illustration';
import { useApi } from '../lib/api';
import { dayjs, today, money, compact, dateLabel } from '../lib/format';
import {
  Card,
  SectionTitle,
  IconButton,
  Tabs,
  MoodTile,
  Progress,
  QueryState,
  Empty,
} from '../components/ui';
import QuickAdd from '../components/dashboard/QuickAdd';
import { Donut, Sparkline } from '../components/dashboard/Charts';
import { EmojiIcon } from '../components/ui/Illustration';
export function TransactionRows({ rows, onEdit }) {
  return rows.map((t) => (
    <button key={t.id} className="transaction-row" onClick={() => onEdit?.(t)} disabled={!onEdit}>
      <span className="transaction-emoji">
        <EmojiIcon value={t.category.icon} size={38} />
      </span>
      <span className="transaction-copy">
        <strong>{t.note || t.category.name}</strong>
        <small>
          {t.wallet.name} · {dateLabel(t.date)}{' '}
          {t.billShareId && <b className="split-badge">Split Bill</b>}
        </small>
      </span>
      <span className={`transaction-amount ${t.type === 'INCOME' ? 'positive' : ''}`}>
        {t.type === 'INCOME' ? '+' : '−'}
        {money(t.amount)}
      </span>
    </button>
  ));
}
export default function Dashboard() {
  const query = useApi('/dashboard');
  const [filter, setFilter] = useState('Semua'),
    [date, setDate] = useState(today()),
    [search, setSearch] = useState(''),
    [offset, setOffset] = useState(0);
  const navigate = useNavigate(),
    { openQuick, setQuickDate } = useOutletContext();
  const hour = dayjs().tz('Asia/Jakarta').hour(),
    greeting = hour < 11 ? 'pagi' : hour < 15 ? 'siang' : hour < 18 ? 'sore' : 'malam';
  const maxDate = dayjs.utc(today()).add(1, 'day').format('YYYY-MM-DD');
  const stripDates = Array.from({ length: 7 }, (_, i) =>
    dayjs
      .utc(today())
      .add(i - 5 + offset, 'day')
      .format('YYYY-MM-DD'),
  );
  return (
    <QueryState query={query}>
      {(d) => (
        <>
          <div className="dashboard-heading">
            <div>
              <p className="eyebrow">DOMPET SEHAT, PIKIRAN RINGAN</p>
              <h1>
                Selamat {greeting}, {d.user.name.split(' ')[0]}{' '}
                <span>
                  <EmojiIcon value={hour < 18 ? '☀️' : '🌙'} size={31} />
                </span>
              </h1>
              <p>Hari baru, langkah kecil buat rencana besarmu.</p>
            </div>
            <form
              className="search-box"
              onSubmit={(e) => {
                e.preventDefault();
                navigate(`/transaksi?q=${encodeURIComponent(search)}`);
              }}
            >
              <Search size={19} />
              <input
                aria-label="Cari transaksi"
                placeholder="Cari transaksi…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <span>↵</span>
            </form>
          </div>
          {!d.budget.totalBudget && (
            <Link className="onboarding-banner" to="/budget">
              <EmojiIcon value="🌱" size={27} /> Atur budget-mu supaya uang kiriman punya tujuan.{' '}
              <ArrowRight size={18} />
            </Link>
          )}
          <div className="dashboard-toolbar">
            <Tabs
              options={['Semua', 'Pengeluaran', 'Pemasukan', 'Split Bill']}
              value={filter}
              onChange={setFilter}
            />
            <div className="date-strip">
              <IconButton
                icon={ChevronLeft}
                label="Tanggal sebelumnya"
                onClick={() => setOffset(offset - 7)}
              />
              {stripDates.map((v) => {
                const future = v > maxDate;
                return (
                  <button
                    key={v}
                    className={date === v ? 'selected' : ''}
                    disabled={future}
                    onClick={() => {
                      setDate(v);
                      setQuickDate(v);
                    }}
                    title={
                      future ? 'Maksimal memilih hingga besok' : dayjs.utc(v).format('D MMMM YYYY')
                    }
                  >
                    {v === today()
                      ? `Hari ini, ${dayjs.utc(v).format('D MMM')}`
                      : dayjs.utc(v).format('D')}
                  </button>
                );
              })}
              <IconButton
                icon={ChevronRight}
                label="Tanggal berikutnya"
                disabled={offset >= 0}
                onClick={() => setOffset(Math.min(0, offset + 7))}
              />
            </div>
          </div>
          <div className="dashboard-grid">
            <div className="dashboard-left">
              <Card tone="blush" className="survival-card">
                <div className="survival-top">
                  <span className="chip">
                    <EmojiIcon value="🌱" size={18} /> ESTIMASI BERTAHAN
                  </span>
                  <span className="hero-flower" aria-hidden="true">
                    <EmojiIcon value="🌱" size={50} />
                  </span>
                </div>
                <h2>
                  {d.survival
                    ? d.survival.enough
                      ? 'Tenang, uangmu aman'
                      : 'Uangmu bertahan'
                    : 'Mulai dari catatan kecil'}
                </h2>
                {d.survival ? (
                  <>
                    <div className="survival-number">
                      {d.survival.enough ? d.survival.daysToPayday : d.survival.survivalDays}
                      <span>hari</span>
                      <span className="hero-face">
                        <EmojiIcon value={d.survival.enough ? '🙂' : '😬'} size={70} />
                      </span>
                    </div>
                    <p>
                      {d.survival.enough
                        ? 'Aman sampai kiriman berikutnya'
                        : `sampai ${dayjs.utc(d.survival.runsOutOn).format('D MMM')} · kurang ${d.survival.shortfallDays} hari dari kiriman`}
                    </p>
                  </>
                ) : (
                  <p>Catat pengeluaran pertamamu untuk melihat estimasi.</p>
                )}
                <div className="hero-bottom">
                  <div>
                    <div className="hero-progress">
                      <span
                        style={{
                          width: `${Math.min(100, (d.period.elapsedDays / Math.max(d.period.periodDays, 1)) * 100)}%`,
                        }}
                      />
                    </div>
                    <small>
                      Kiriman berikutnya {dayjs.utc(d.period.end).add(1, 'day').format('D MMMM')}
                    </small>
                  </div>
                  <button
                    onClick={() => openQuick(date)}
                    className="round-gradient"
                    aria-label="Catat transaksi"
                  >
                    <Plus size={25} />
                  </button>
                </div>
              </Card>
              <section className="bills-section">
                <SectionTitle to="/grup">
                  <Heart size={17} /> Tagihan & Utang
                </SectionTitle>
                {d.bills.items.length ? (
                  d.bills.items.slice(0, 3).map((b, i) => (
                    <Link className="bill-row" key={i} to={`/grup/${b.groupId}`}>
                      <span className="bill-emoji">
                        <EmojiIcon value={b.direction === 'OWE' ? '🤝' : '🏠'} size={38} />
                      </span>
                      <div>
                        <strong>{b.groupName}</strong>
                        <small>
                          {b.direction === 'OWE' ? 'Kamu utang' : 'Kamu menagih'} {money(b.amount)}
                        </small>
                      </div>
                      <span className="round-gradient small">
                        <ArrowUpRight size={18} />
                      </span>
                    </Link>
                  ))
                ) : (
                  <div className="small-empty">
                    <EmojiIcon value="✨" size={23} /> Semua patungan beres. Lega!
                  </div>
                )}
              </section>
              <section>
                <SectionTitle to="/transaksi">Transaksi Terbaru</SectionTitle>
                {(() => {
                  const rows =
                    d.recentByFilter?.[filter] ??
                    d.recent
                      .filter(
                        (t) =>
                          filter === 'Semua' ||
                          (filter === 'Split Bill' && t.billShareId) ||
                          (filter === 'Pengeluaran' && t.type === 'EXPENSE') ||
                          (filter === 'Pemasukan' && t.type === 'INCOME'),
                      )
                      .slice(0, 4);
                  return rows.length ? (
                    <TransactionRows
                      rows={rows}
                      onEdit={(t) => navigate('/transaksi', { state: { editTransaction: t } })}
                    />
                  ) : (
                    <div className="small-empty">Belum ada transaksi untuk filter ini.</div>
                  );
                })()}
              </section>
            </div>
            <div className="dashboard-middle">
              <div className="stat-grid">
                <Card tone="lime" className="stat-card">
                  <div>
                    <span className="stat-icon">
                      <Wallet size={20} />
                    </span>
                    <Link to="/pengaturan" aria-label="Lihat dompet">
                      <ArrowUpRight size={19} />
                    </Link>
                  </div>
                  <span className="stat-label">
                    Sisa Uang{' '}
                    <span
                      className="info-tip"
                      role="img"
                      tabIndex={0}
                      title="Pengeluaran split bill dicatat sesuai porsimu. Uang yang kamu talangi untuk orang lain belum terhitung sebagai pengeluaran."
                      aria-label="Pengeluaran split bill dicatat sesuai porsimu. Uang yang kamu talangi untuk orang lain belum terhitung sebagai pengeluaran."
                    >
                      <Info size={13} />
                    </span>
                  </span>
                  <strong>{money(d.totalBalance)}</strong>
                  <small>di semua dompetmu</small>
                </Card>
                <Card tone="blush" className="stat-card">
                  <div>
                    <span className="stat-icon">
                      <Smile size={21} />
                    </span>
                    <Link to="/budget" aria-label="Atur budget">
                      <Plus size={20} />
                    </Link>
                  </div>
                  <span className="stat-label">Skor Hemat</span>
                  <strong>
                    {d.score?.value ?? '–'}
                    <small>/10</small>
                  </strong>
                  <small>
                    {d.score?.label || 'Belum cukup data'} {d.score?.value >= 8 ? '✧' : ''}
                  </small>
                </Card>
              </div>
              <Card className="budget-summary">
                <SectionTitle to="/budget">Ringkasan Budget</SectionTitle>
                <span className="period-label">
                  {dayjs.utc(d.period.start).format('D MMM')} –{' '}
                  {dayjs.utc(d.period.end).format('D MMM YYYY')}
                </span>
                <div className="budget-body">
                  <dl>
                    <div>
                      <dt>Target</dt>
                      <dd>{money(d.budget.totalBudget)}</dd>
                    </div>
                    <div>
                      <dt>
                        <i className="legend-dot" />
                        Terpakai
                      </dt>
                      <dd>{money(d.budget.totalSpent)}</dd>
                    </div>
                    <div>
                      <dt>Sisa budget</dt>
                      <dd>{money(d.budget.remaining)}</dd>
                    </div>
                  </dl>
                  <Donut
                    items={d.budget.byCategory}
                    total={
                      d.budget.totalBudget
                        ? `${Math.round((d.budget.totalSpent / d.budget.totalBudget) * 100)}%`
                        : '–'
                    }
                  />
                </div>
                <div className="week-moods">
                  {d.weekMoods.map((day) => (
                    <MoodTile key={day.date} day={day} small />
                  ))}
                </div>
              </Card>
              <div className="mini-stat-grid">
                <Card className="split-card">
                  <SectionTitle to="/grup">Split Bill</SectionTitle>
                  <div className="split-blocks">
                    {d.bills.active.length ? (
                      d.bills.active
                        .slice(0, 12)
                        .map((b, i) => (
                          <Link
                            to={`/tagihan/${b.id}`}
                            key={b.id}
                            style={{ background: b.color }}
                            title={b.title}
                            aria-label={b.title}
                          />
                        ))
                    ) : (
                      <span className="muted">Semua beres ✓</span>
                    )}
                  </div>
                  <span className="muted">Utang aktif</span>
                  <strong>{money(d.bills.iOwe)}</strong>
                </Card>
                <Card className="trend-card">
                  <SectionTitle to="/laporan">Tren 7 Hari</SectionTitle>
                  <Sparkline days={d.trend.days} />
                  <small>
                    {d.trend.changePct === null
                      ? 'Belum ada pembanding'
                      : d.trend.changePct === 0
                        ? 'Sama dengan minggu lalu'
                        : `${d.trend.changePct > 0 ? 'Naik' : 'Turun'} ${Math.abs(d.trend.changePct)}% dari minggu lalu`}
                  </small>
                </Card>
              </div>
              <Card className="suggestions-card">
                <SectionTitle>
                  <Sparkles size={17} /> Saran Hemat
                </SectionTitle>
                {d.suggestions.map((s) => (
                  <Link to={s.href || '/transaksi'} key={s.id} className="suggestion-row">
                    <span>
                      <EmojiIcon value={s.icon} size={28} />
                    </span>
                    <div>
                      <strong>{s.title}</strong>
                      <small>{s.subtitle}</small>
                    </div>
                    {s.delta > 0 && (
                      <b>
                        {s.direction === 'up' ? '+' : '−'}
                        {compact(s.delta)}
                      </b>
                    )}
                  </Link>
                ))}
              </Card>
            </div>
            <aside className="dashboard-right">
              <section className="mood-history">
                <SectionTitle>Money Mood</SectionTitle>
                <p>Gimana kabar dompetmu?</p>
                <div className="history-tiles">
                  {d.dailyMoods.slice(-6).map((day) => (
                    <MoodTile key={day.date} day={day} />
                  ))}
                </div>
              </section>
              <div className="quick-panel">
                <h2>
                  Catat Cepat <ArrowUpRight size={23} />
                </h2>
                <QuickAdd date={date} topCategories={d.topCategories} />
              </div>
              <div className="private-note">
                <Heart size={20} /> Catatan pribadimu hanya untukmu.
              </div>
            </aside>
          </div>
        </>
      )}
    </QueryState>
  );
}
