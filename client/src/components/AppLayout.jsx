import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';

export default function AppLayout() {
  const { user, logout } = useAuth();
  const firstName = user?.name?.split(' ')[0];

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <NavLink to="/readings" className="brand">
            <Logo />
            <span>Sweety</span>
          </NavLink>
          <nav className="nav" aria-label="Main">
            <NavLink to="/readings">Readings</NavLink>
            <NavLink to="/reports">Reports</NavLink>
          </nav>
          <div className="topbar-user">
            <span className="user-name" title={user?.email}>{firstName}</span>
            <button type="button" className="btn btn-quiet" onClick={logout}>Log out</button>
          </div>
        </div>
      </header>
      <main className="page">
        <Outlet />
      </main>
    </div>
  );
}
