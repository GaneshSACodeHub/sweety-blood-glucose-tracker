export default function EmptyState({ title, children, action }) {
  return (
    <div className="empty-state">
      <svg width="44" height="44" viewBox="0 0 32 32" aria-hidden="true">
        <path d="M16 4C16 4 7 14.5 7 20a9 9 0 0 0 18 0C25 14.5 16 4 16 4z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 3" />
      </svg>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}
