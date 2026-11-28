import React from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';

const navigation = [
  { to: '/', label: 'Recommend', end: true },
  { to: '/dataset', label: 'Dataset' },
  { to: '/model', label: 'Model' },
  { to: '/method', label: 'How it works' },
];

function SiteLayout() {
  return (
    <div className="app-shell">
      <header className="site-header">
        <Link className="brand" to="/" aria-label="Fieldwise home">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path d="M25.8 5.7C14.3 5.8 7.2 9.2 7.2 17c0 4.7 3.2 7.8 7.6 7.8 8.3 0 11-9.2 11-19.1Z" />
              <path d="M5.5 26.4c3.4-6.1 8.1-9.7 14.2-12.4" />
            </svg>
          </span>
          <span className="brand-name">fieldwise<span>.</span></span>
        </Link>

        <nav className="primary-nav" aria-label="Main navigation">
          {navigation.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => (
                isActive ? 'nav-link is-active' : 'nav-link'
              )}
            >
              {label}
            </NavLink>
          ))}
        </nav>

        <Link className="header-link" to="/#recommend">
          <span>Start exploring</span>
          <span aria-hidden="true">↗</span>
        </Link>
      </header>

      <main className="main-content">
        <Outlet />
      </main>

      <footer className="site-footer">
        <Link className="footer-brand" to="/">fieldwise<span>.</span></Link>
        <p>Data can guide a decision. Local expertise should make it.</p>
        <span className="footer-note">Built for better-informed growing.</span>
      </footer>
    </div>
  );
}

export default SiteLayout;
