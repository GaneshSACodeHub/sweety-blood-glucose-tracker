import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { reportsApi } from '../api/endpoints';
import { parseApiError } from '../api/http';
import { REPORT_TYPES } from '../constants/readings';
import { formatRange, todayLocal } from '../utils/date';
import SummaryStats from '../components/SummaryStats';
import GlucoseChart from '../components/GlucoseChart';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import Alert from '../components/Alert';
import Spinner from '../components/Spinner';

export default function ReportsPage() {
  const today = todayLocal();
  const [type, setType] = useState('daily');
  const [date, setDate] = useState(today);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false; // ignore responses from an older selection
    setLoading(true);
    setError('');
    reportsApi.get(type, date)
      .then((data) => { if (!cancelled) setReport(data); })
      .catch((err) => { if (!cancelled) { setReport(null); setError(parseApiError(err).message); } })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [type, date]);

  return (
    <>
      <div className="report-header">
        <div>
          <h1>Reports</h1>
          <p className="muted">{report ? formatRange(report.range) : ' '}</p>
        </div>
        <div className="report-controls">
          <div className="segmented" role="tablist" aria-label="Report type">
            {REPORT_TYPES.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={type === t.key}
                className={type === t.key ? 'active' : ''}
                onClick={() => setType(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>
          <label className="inline-field">
            <span>Selected date</span>
            <input type="date" value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} />
          </label>
        </div>
      </div>

      <Alert>{error}</Alert>

      {loading && !report ? (
        <Spinner label="Loading report" />
      ) : report && report.summary.count === 0 ? (
        <section className="card">
          <EmptyState
            title="No readings in this period"
            action={<Link to="/readings" className="btn btn-primary">Add a reading</Link>}
          >
            There’s nothing recorded for {formatRange(report.range)}. Pick another date or add a reading.
          </EmptyState>
        </section>
      ) : report ? (
        <div className={`report-body${loading ? ' is-refreshing' : ''}`}>
          <SummaryStats summary={report.summary} />

          {report.type === 'daily' ? (
            <section className="card" aria-labelledby="daily-list">
              <h2 className="card-title" id="daily-list">Readings by slot</h2>
              <ul className="slot-list">
                {report.readings.map((r) => (
                  <li key={r.id}>
                    <span>{r.slotLabel}</span>
                    <span className="slot-list-value">
                      <strong>{r.value}</strong> mg/dl
                      <StatusBadge value={r.value} slot={r.slot} />
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            <section className="card" aria-labelledby="trend">
              <h2 className="card-title" id="trend">Readings over the period</h2>
              <GlucoseChart readings={report.readings} range={report.range} />
            </section>
          )}
        </div>
      ) : null}
    </>
  );
}
