import { useState } from 'react';
import { toast } from 'sonner';
import { ChevronLeft, ChevronRight, Download } from '../components/ui/Illustration';
import { EmojiIcon } from '../components/ui/Illustration';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useApi } from '../lib/api';
import { today, dayjs, money, compact } from '../lib/format';
import {
  Card,
  Button,
  IconButton,
  PageHeading,
  QueryState,
  Empty,
  SectionTitle,
} from '../components/ui';
import { Donut } from '../components/dashboard/Charts';
export default function Reports() {
  const [month, setMonth] = useState(today().slice(0, 7));
  const query = useApi(`/reports/monthly?month=${month}`),
    trend = useApi('/reports/trend?months=6');
  return (
    <>
      <PageHeading
        eyebrow="LIHAT CERITA DI BALIK ANGKA"
        description="Kenali kebiasaanmu. Rayakan kemajuan kecilmu."
        action={
          <a
            className="button subtle"
            href={`/api/transactions/export.csv?from=${month}-01&to=${dayjs
              .utc(month + '-01')
              .endOf('month')
              .format('YYYY-MM-DD')}`}
            onClick={(e) => {
              if (!navigator.onLine) {
                e.preventDefault();
                toast.error('Butuh koneksi untuk mengekspor CSV.');
              }
            }}
          >
            <Download size={17} /> Ekspor CSV
          </a>
        }
      >
        Laporan keuangan
      </PageHeading>
      <div className="month-picker">
        <IconButton
          icon={ChevronLeft}
          label="Bulan sebelumnya"
          onClick={() =>
            setMonth(
              dayjs
                .utc(month + '-01')
                .subtract(1, 'month')
                .format('YYYY-MM'),
            )
          }
        />
        <h2>{dayjs.utc(month + '-01').format('MMMM YYYY')}</h2>
        <IconButton
          icon={ChevronRight}
          label="Bulan berikutnya"
          disabled={month === today().slice(0, 7)}
          onClick={() =>
            setMonth(
              dayjs
                .utc(month + '-01')
                .add(1, 'month')
                .format('YYYY-MM'),
            )
          }
        />
      </div>
      <QueryState query={query}>
        {(d) => (
          <>
            <div className="report-stats">
              {[
                ['Pemasukan', d.income, 'lime'],
                ['Pengeluaran', d.spent, 'blush'],
                ['Selisih', d.difference, 'sky'],
                ['Rata-rata harian', d.dailyAverage, 'surface'],
              ].map(([label, value, tone]) => (
                <Card tone={tone} key={label}>
                  <span>{label}</span>
                  <strong>{money(value)}</strong>
                </Card>
              ))}
            </div>
            <div className="report-grid">
              <Card>
                <SectionTitle>Pengeluaran per kategori</SectionTitle>
                {d.categories.length ? (
                  <>
                    <Donut items={d.categories} total={money(d.spent)} />
                    {d.categories.map((c) => (
                      <div className="report-category" key={c.id}>
                        <span>
                          <EmojiIcon value={c.icon} size={25} /> {c.name}
                        </span>
                        <strong>{money(c.spent)}</strong>
                        <small>{d.spent > 0 ? Math.round((c.spent / d.spent) * 100) : 0}%</small>
                      </div>
                    ))}
                  </>
                ) : (
                  <Empty
                    emoji="🍃"
                    title="Belum ada pengeluaran"
                    description="Catat transaksi untuk melihat ringkasan."
                  />
                )}
              </Card>
              <div className="stack">
                <Card>
                  <SectionTitle>Enam bulan perjalananmu</SectionTitle>
                  <QueryState query={trend}>
                    {(items) => (
                      <div className="report-chart">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={items.map((t) => ({
                              ...t,
                              label: dayjs.utc(t.month + '-01').format('MMM'),
                            }))}
                          >
                            <CartesianGrid vertical={false} stroke="#ecece6" />
                            <XAxis dataKey="label" axisLine={false} tickLine={false} />
                            <YAxis
                              tickFormatter={compact}
                              width={48}
                              axisLine={false}
                              tickLine={false}
                            />
                            <Tooltip formatter={money} />
                            <Legend />
                            <Bar
                              name="Pemasukan"
                              dataKey="income"
                              fill="#B9D12E"
                              radius={[6, 6, 0, 0]}
                            />
                            <Bar
                              name="Pengeluaran"
                              dataKey="spent"
                              fill="#E6A6D5"
                              radius={[6, 6, 0, 0]}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </QueryState>
                </Card>
                <Card tone="blush">
                  <SectionTitle>Catatan untuk bulan ini ✧</SectionTitle>
                  {d.insights.map((s, i) => (
                    <p className="insight" key={i}>
                      {s}
                    </p>
                  ))}
                </Card>
              </div>
            </div>
          </>
        )}
      </QueryState>
    </>
  );
}
