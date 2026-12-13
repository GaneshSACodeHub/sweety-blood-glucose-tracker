import { useCallback, useEffect, useState } from 'react';
import { readingsApi } from '../api/endpoints';
import { parseApiError } from '../api/http';
import { formatDate, shiftDate, todayLocal } from '../utils/date';
import { SLOTS } from '../constants/readings';
import DayStrip from '../components/DayStrip';
import ReadingForm from '../components/ReadingForm';
import ReadingsTable from '../components/ReadingsTable';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import Alert from '../components/Alert';
import Spinner from '../components/Spinner';

const PAGE_SIZE = 10;

export default function ReadingsPage() {
  const today = todayLocal();
  const [selectedDate, setSelectedDate] = useState(today);
  const [presetSlot, setPresetSlot] = useState(null);
  const [editing, setEditing] = useState(null);

  const [day, setDay] = useState({ readings: [], loading: true });
  const [history, setHistory] = useState({ data: [], pagination: null, loading: true });
  const [page, setPage] = useState(1);

  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  const loadDay = useCallback(async () => {
    setDay((d) => ({ ...d, loading: true }));
    try {
      const res = await readingsApi.list({ from: selectedDate, to: selectedDate, limit: 4 });
      setDay({ readings: res.data, loading: false });
    } catch (err) {
      setError(parseApiError(err).message);
      setDay({ readings: [], loading: false });
    }
  }, [selectedDate]);

  const loadHistory = useCallback(async () => {
    setHistory((h) => ({ ...h, loading: true }));
    try {
      const res = await readingsApi.list({ page, limit: PAGE_SIZE });
      // Deleting the last row of the last page: step back a page.
      if (res.data.length === 0 && page > 1) { setPage(page - 1); return; }
      setHistory({ data: res.data, pagination: res.pagination, loading: false });
    } catch (err) {
      setError(parseApiError(err).message);
      setHistory((h) => ({ ...h, loading: false }));
    }
  }, [page]);

  useEffect(() => { loadDay(); }, [loadDay]);
  useEffect(() => { loadHistory(); }, [loadHistory]);

  const changeDate = (date) => {
    if (!date || date > today) return;
    setSelectedDate(date);
    setEditing(null);
    setPresetSlot(null);
  };

  const startEdit = (reading) => {
    setEditing(reading);
    setSelectedDate(reading.date);
    setNotice('');
    document.getElementById('reading-value')?.focus();
  };

  const handleSaved = (reading, verb) => {
    setNotice(`${reading.slotLabel} reading ${verb} for ${formatDate(reading.date)}.`);
    setEditing(null);
    setPresetSlot(null);
    if (reading.date !== selectedDate) setSelectedDate(reading.date);
    else loadDay();
    loadHistory();
  };

  const handleDelete = async (reading) => {
    setDeletingId(reading.id);
    try {
      await readingsApi.remove(reading.id);
      setNotice(`${reading.slotLabel} reading for ${formatDate(reading.date)} deleted.`);
      if (editing?.id === reading.id) setEditing(null);
      await Promise.all([loadDay(), loadHistory()]);
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setDeletingId(null);
    }
  };

  const filledCount = day.readings.length;
  // Default the form to the first slot still open on the selected day.
  const firstOpenSlot = SLOTS.find((s) => !day.readings.some((r) => r.slot === s.key))?.key;

  return (
    <>
      <section className="day-section" aria-labelledby="day-heading">
        <div className="day-header">
          <div>
            <h1 id="day-heading">{selectedDate === today ? 'Today' : formatDate(selectedDate)}</h1>
            <p className="muted">
              {selectedDate === today && <>{formatDate(today)} · </>}
              {filledCount} of 4 readings logged
            </p>
          </div>
          <div className="date-nav">
            <button type="button" className="btn btn-quiet" onClick={() => changeDate(shiftDate(selectedDate, -1))} aria-label="Previous day">‹</button>
            <input type="date" value={selectedDate} max={today} onChange={(e) => changeDate(e.target.value)} aria-label="Selected date" />
            <button type="button" className="btn btn-quiet" onClick={() => changeDate(shiftDate(selectedDate, 1))} disabled={selectedDate >= today} aria-label="Next day">›</button>
            {selectedDate !== today && (
              <button type="button" className="btn btn-quiet" onClick={() => changeDate(today)}>Today</button>
            )}
          </div>
        </div>

        <DayStrip
          readings={day.readings}
          loading={day.loading}
          editingId={editing?.id}
          onAdd={(slot) => { setEditing(null); setPresetSlot(slot); document.getElementById('reading-value')?.focus(); }}
          onEdit={startEdit}
        />
      </section>

      <Alert tone="success" onClose={() => setNotice('')}>{notice}</Alert>
      <Alert onClose={() => setError('')}>{error}</Alert>

      <div className="readings-layout">
        <ReadingForm
          date={selectedDate}
          presetSlot={presetSlot || firstOpenSlot}
          editing={editing}
          onSaved={handleSaved}
          onCancelEdit={() => setEditing(null)}
        />

        <section className="card" aria-labelledby="history-heading">
          <div className="card-head">
            <h2 className="card-title" id="history-heading">All readings</h2>
            {history.pagination && <span className="muted">{history.pagination.total} total</span>}
          </div>
          {history.loading && !history.data.length ? (
            <Spinner label="Loading readings" />
          ) : history.data.length === 0 ? (
            <EmptyState title="No readings yet">
              Add your first reading with the form. It will show up here.
            </EmptyState>
          ) : (
            <>
              <ReadingsTable readings={history.data} onEdit={startEdit} onDelete={handleDelete} deletingId={deletingId} />
              <Pagination {...history.pagination} onChange={setPage} disabled={history.loading} />
            </>
          )}
        </section>
      </div>
    </>
  );
}
