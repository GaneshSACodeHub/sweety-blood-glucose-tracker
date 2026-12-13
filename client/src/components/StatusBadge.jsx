import { glucoseStatus } from '../utils/glucose';

export default function StatusBadge({ value, slot }) {
  const status = glucoseStatus(value, slot);
  return <span className={`badge badge-${status.key}`}>{status.label}</span>;
}
