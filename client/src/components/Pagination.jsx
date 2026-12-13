export default function Pagination({ page, totalPages, total, onChange, disabled }) {
  if (total === 0) return null;
  return (
    <nav className="pagination" aria-label="Pagination">
      <button type="button" className="btn btn-quiet" onClick={() => onChange(page - 1)} disabled={disabled || page <= 1}>
        Previous
      </button>
      <span className="pagination-info">Page {page} of {totalPages}</span>
      <button type="button" className="btn btn-quiet" onClick={() => onChange(page + 1)} disabled={disabled || page >= totalPages}>
        Next
      </button>
    </nav>
  );
}
