/**
 * Visual hint only, not medical advice. Thresholds follow common general guidance:
 * below 70 mg/dl is low; above 130 fasting or above 180 after a meal is high.
 */
export function glucoseStatus(value, slot) {
  if (value < 70) return { key: 'low', label: 'Low' };
  const highAbove = slot === 'MORNING_FASTING' ? 130 : 180;
  if (value > highAbove) return { key: 'high', label: 'High' };
  return { key: 'ok', label: 'In range' };
}
