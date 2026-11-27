import { ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area, Tooltip } from 'recharts';
import { useReducedMotion } from 'framer-motion';
import { money } from '../../lib/format';
export function Donut({ items, total, subtitle = 'terpakai' }) {
  const reduced = useReducedMotion();
  const data = items.filter((c) => c.spent > 0);
  return (
    <div className="donut">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data.length ? data : [{ spent: 1, color: '#ECECE6' }]}
            dataKey="spent"
            innerRadius="70%"
            outerRadius="94%"
            cornerRadius={8}
            paddingAngle={data.length > 1 ? 4 : 0}
            stroke="none"
            isAnimationActive={!reduced}
            animationDuration={600}
          >
            {(data.length ? data : [{ color: '#ECECE6' }]).map((c, i) => (
              <Cell key={i} fill={c.color} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="donut-label">
        <strong>{total}</strong>
        <span>{subtitle}</span>
      </div>
    </div>
  );
}
export function Sparkline({ days }) {
  const reduced = useReducedMotion();
  return (
    <div className="sparkline" role="img" aria-label="Grafik pengeluaran tujuh hari">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={days} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#B9D12E" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#B9D12E" stopOpacity={0} />
            </linearGradient>
          </defs>
          <Tooltip formatter={(v) => money(v)} labelFormatter={(_, p) => p[0]?.payload.date} />
          <Area
            dataKey="spent"
            type="monotone"
            stroke="#79952D"
            strokeWidth={2.5}
            fill="url(#trendFill)"
            isAnimationActive={!reduced}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
