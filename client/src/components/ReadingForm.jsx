import { useEffect, useState } from 'react';
import { readingsApi } from '../api/endpoints';
import { parseApiError } from '../api/http';
import { SLOTS } from '../constants/readings';
import { validateReadingForm } from '../utils/validation';
import { todayLocal } from '../utils/date';
import FormField from './FormField';
import Alert from './Alert';

const emptyForm = (date, slot) => ({ date, slot: slot || SLOTS[0].key, value: '' });

/** Add a new reading, or edit `editing` when it is set. */
export default function ReadingForm({ date, presetSlot, editing, onSaved, onCancelEdit }) {
  const [form, setForm] = useState(() => emptyForm(date, presetSlot));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Keep the form in step with the selected day, the slot the user picked, or the reading being edited.
  useEffect(() => {
    setErrors({});
    setFormError('');
    setForm(editing
      ? { date: editing.date, slot: editing.slot, value: String(editing.value) }
      : emptyForm(date, presetSlot));
  }, [editing, date, presetSlot]);

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((errs) => ({ ...errs, [field]: undefined }));
    setFormError('');
  };

  async function handleSubmit(e) {
    e.preventDefault();
    const clientErrors = validateReadingForm(form, todayLocal());
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors);
      return;
    }

    setSaving(true);
    const payload = { date: form.date, slot: form.slot, value: Number(form.value) };
    try {
      const saved = editing
        ? await readingsApi.update(editing.id, payload)
        : await readingsApi.create(payload);
      onSaved(saved, editing ? 'updated' : 'added');
      if (!editing) setForm(emptyForm(form.date, form.slot));
    } catch (err) {
      const { message, fields } = parseApiError(err);
      // Rule violations like "You already have…" read best as one message above the form.
      if (err.response?.status === 409) setFormError(message);
      else if (Object.keys(fields).length) setErrors(fields);
      else setFormError(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="card reading-form" onSubmit={handleSubmit} noValidate>
      <h2 className="card-title">{editing ? 'Edit reading' : 'Add a reading'}</h2>
      <Alert onClose={() => setFormError('')}>{formError}</Alert>

      <FormField id="reading-date" label="Date" error={errors.date}>
        {(a11y) => (
          <input type="date" value={form.date} max={todayLocal()} onChange={update('date')} {...a11y} />
        )}
      </FormField>

      <FormField id="reading-slot" label="Time slot" error={errors.slot}>
        {(a11y) => (
          <select value={form.slot} onChange={update('slot')} {...a11y}>
            {SLOTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        )}
      </FormField>

      <FormField id="reading-value" label="Glucose (mg/dl)" error={errors.value} hint="A whole number from 40 to 600">
        {(a11y) => (
          <input
            type="number"
            inputMode="numeric"
            min="40"
            max="600"
            step="1"
            placeholder="e.g. 118"
            value={form.value}
            onChange={update('value')}
            {...a11y}
          />
        )}
      </FormField>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving…' : editing ? 'Save changes' : 'Add reading'}
        </button>
        {editing && (
          <button type="button" className="btn btn-quiet" onClick={onCancelEdit} disabled={saving}>Cancel</button>
        )}
      </div>
    </form>
  );
}
