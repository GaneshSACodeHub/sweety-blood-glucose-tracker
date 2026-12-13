import { SLOTS } from '../constants/readings';
import { glucoseStatus } from '../utils/glucose';

/**
 * The four slots of one day. Filled slots show the value; empty slots invite a new reading.
 */
export default function DayStrip({ readings, loading, onAdd, onEdit, editingId }) {
  const bySlot = Object.fromEntries(readings.map((r) => [r.slot, r]));

  return (
    <ol className="day-strip" aria-busy={loading}>
      {SLOTS.map(({ key, label }) => {
        const reading = bySlot[key];
        if (!reading) {
          return (
            <li key={key}>
              <button type="button" className="slot slot-empty" onClick={() => onAdd(key)} disabled={loading}>
                <span className="slot-name">{label}</span>
                <span className="slot-add">{loading ? '…' : '+ Add reading'}</span>
              </button>
            </li>
          );
        }
        const status = glucoseStatus(reading.value, key);
        return (
          <li key={key}>
            <button
              type="button"
              className={`slot slot-filled slot-${status.key}${editingId === reading.id ? ' slot-active' : ''}`}
              onClick={() => onEdit(reading)}
              aria-label={`${label}: ${reading.value} mg/dl, ${status.label}. Edit`}
            >
              <span className="slot-name">{label}</span>
              <span className="slot-value">
                {reading.value}
                <small>mg/dl</small>
              </span>
              <span className="slot-status">{status.label}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
