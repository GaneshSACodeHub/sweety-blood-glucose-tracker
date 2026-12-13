import {
  CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { formatShort, shiftDate } from '../utils/date';
import { SLOTS } from '../constants/readings';
import { glucoseStatus } from '../utils/glucose';

const STATUS_COLOR = { low: 'var(--low)', ok: 'var(--ok)', high: 'var(--high)' };

function StatusDot({ cx, cy, payload }) {
  if (cx == null || cy == null) return null;
  return <circle cx={cx} cy={cy} r={3.5} fill={STATUS_COLOR[payload.status]} stroke="var(--surface)" strokeWidth={1.5} />;
}

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="chart-tooltip">
      <strong>{p.value} mg/dl</strong>
      <span>{p.day}, {p.slotLabel}</span>
    </div>
  );
}

/** Every reading in the period in time order; the shaded band marks 70–180 mg/dl. */
const DAY_MS = 86_400_000;
const dayIndex = (from, date) => Math.round((Date.parse(date) - Date.parse(from)) / DAY_MS);

/** Time axis: each day is one unit and the four slots sit at quarter-day offsets. */
export default function GlucoseChart({ readings, range }) {
  const lastDay = dayIndex(range.from, range.to);
  const step = Math.max(1, Math.ceil((lastDay + 1) / 8));
  const xTicks = Array.from({ length: Math.floor(lastDay / step) + 1 }, (_, i) => i * step);

  const data = readings.map((r) => ({
    key: r.id,
    x: dayIndex(range.from, r.date) + SLOTS.findIndex((sl) => sl.key === r.slot) * 0.25,
    day: formatShort(r.date),
    slotLabel: r.slotLabel,
    value: r.value,
    status: glucoseStatus(r.value, r.slot).key,
  }));
  const top = Math.ceil(Math.max(250, ...data.map((d) => d.value)) / 50) * 50;
  const ticks = [40, 70, 180, ...(top > 250 ? [250] : []), top];

  return (
    <figure className="chart" aria-label="Line chart of glucose readings over the period">
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data} margin={{ top: 12, right: 12, bottom: 4, left: -8 }}>
          <CartesianGrid stroke="var(--line)" vertical={false} />
          <ReferenceArea y1={70} y2={180} fill="var(--ok)" fillOpacity={0.07} />
          <XAxis
            dataKey="x"
            type="number"
            domain={[0, lastDay + 0.75]}
            ticks={xTicks}
            tickFormatter={(x) => formatShort(shiftDate(range.from, x))}
            tick={{ fontSize: 12, fill: 'var(--ink-soft)' }}
            tickLine={false}
            axisLine={{ stroke: 'var(--line)' }}
          />
          <YAxis
            domain={[40, top]}
            ticks={ticks}
            tick={{ fontSize: 12, fill: 'var(--ink-soft)' }}
            tickLine={false}
            axisLine={false}
            width={48}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'var(--line-strong)' }} />
          <Line type="linear" dataKey="value" stroke="var(--primary)" strokeWidth={1.75} dot={<StatusDot />} activeDot={{ r: 5 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
      <figcaption>Shaded band: 70–180 mg/dl. Dots are coloured low, in range or high.</figcaption>
    </figure>
  );
}
