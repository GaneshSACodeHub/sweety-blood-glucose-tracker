import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';

export default function NotFoundPage() {
  return (
    <main className="page">
      <EmptyState title="This page doesn’t exist" action={<Link className="btn btn-primary" to="/readings">Go to readings</Link>}>
        Check the address, or head back to your readings.
      </EmptyState>
    </main>
  );
}
