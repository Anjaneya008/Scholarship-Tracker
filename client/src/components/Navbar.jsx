import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import NotificationBell from './NotificationBell.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        {user && !user.onboarded ? (
          <span className="brand">🎓 Scholarship Tracker</span>
        ) : (
          <Link to="/" className="brand">🎓 Scholarship Tracker</Link>
        )}
        <nav className="nav-links">
          {user ? (
            <>
              {user.onboarded && (
                <>
                  <NavLink to="/dashboard">Dashboard</NavLink>
                  <NavLink to="/browse">Browse</NavLink>
                  <NavLink to="/calendar">Calendar</NavLink>
                  <NavLink to="/applications">My applications</NavLink>
                  <NavLink to="/documents">Documents</NavLink>
                  <NavLink to="/sources">Sources</NavLink>
                  <NavLink to="/profile">Profile</NavLink>
                  {user.isAdmin && <NavLink to="/admin">Admin</NavLink>}
                  <NotificationBell />
                </>
              )}
              <button className="btn btn-outline btn-sm" onClick={handleLogout}>Logout</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Login</NavLink>
              <Link to="/register" className="btn btn-primary btn-sm">Sign up</Link>
            </>
          )}
          <button
            className="icon-btn"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label="Toggle dark mode"
            title="Toggle dark mode"
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
        </nav>
      </div>
    </header>
  );
}