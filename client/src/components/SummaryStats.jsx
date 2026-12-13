export default function SummaryStats({ summary }) {
  const items = [
    { label: 'Average', value: summary.average.toFixed(1), unit: 'mg/dl', primary: true },
    { label: 'Highest', value: summary.highest, unit: 'mg/dl' },
    { label: 'Lowest', value: summary.lowest, unit: 'mg/dl' },
    { label: 'Readings', value: summary.count },
  ];
  return (
    <dl className="stats">
      {items.map((it) => (
        <div key={it.label} className={`stat${it.primary ? ' stat-primary' : ''}`}>
          <dt>{it.label}</dt>
          <dd>
            {it.value}
            {it.unit && <small>{it.unit}</small>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
