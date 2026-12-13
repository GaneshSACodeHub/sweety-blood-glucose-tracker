import { useState } from 'react';
import { formatWeekday } from '../utils/date';
import StatusBadge from './StatusBadge';

export default function ReadingsTable({ readings, onEdit, onDelete, deletingId }) {
  const [confirmId, setConfirmId] = useState(null);

  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Slot</th>
            <th scope="col" className="num">mg/dl</th>
            <th scope="col">Status</th>
            <th scope="col"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {readings.map((r) => (
            <tr key={r.id}>
              <td>{formatWeekday(r.date)}</td>
              <td>{r.slotLabel}</td>
              <td className="num strong">{r.value}</td>
              <td><StatusBadge value={r.value} slot={r.slot} /></td>
              <td className="row-actions">
                {confirmId === r.id ? (
                  <>
                    <span className="confirm-text">Delete this reading?</span>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={deletingId === r.id}
                      onClick={async () => { await onDelete(r); setConfirmId(null); }}
                    >
                      {deletingId === r.id ? 'Deleting…' : 'Delete'}
                    </button>
                    <button type="button" className="btn btn-quiet btn-sm" onClick={() => setConfirmId(null)}>Keep</button>
                  </>
                ) : (
                  <>
                    <button type="button" className="btn btn-quiet btn-sm" onClick={() => onEdit(r)}>Edit</button>
                    <button type="button" className="btn btn-quiet btn-sm text-danger" onClick={() => setConfirmId(r.id)}>Delete</button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
