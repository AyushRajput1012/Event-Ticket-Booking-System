import clsx from 'clsx';
import { LogOut, Menu, Ticket, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  clsx(
    'rounded-full px-4 py-2 text-sm font-semibold transition-colors',
    isActive ? 'bg-ink text-white' : 'text-ink-soft hover:text-ink',
  );

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const links = (
    <>
      <NavLink to="/" end className={linkClass} onClick={() => setOpen(false)}>
        Events
      </NavLink>
      <NavLink to="/bookings" className={linkClass} onClick={() => setOpen(false)}>
        My bookings
      </NavLink>
      {isAdmin && (
        <NavLink to="/admin" className={linkClass} onClick={() => setOpen(false)}>
          Admin
        </NavLink>
      )}
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6" aria-label="Main">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-xl bg-ink text-accent">
            <Ticket className="size-5" aria-hidden />
          </span>
          <span className="font-display text-xl font-extrabold">Encore</span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">{links}</div>

        <div className="hidden items-center gap-3 md:flex">
          <div className="text-right leading-tight">
            <p className="text-sm font-semibold">{user?.name}</p>
            <p className="text-xs text-ink-soft">{isAdmin ? 'Administrator' : user?.email}</p>
          </div>
          <button type="button" className="icon-btn" onClick={handleLogout} aria-label="Log out" title="Log out">
            <LogOut className="size-4" />
          </button>
        </div>

        <button type="button" className="icon-btn md:hidden" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? <X className="size-4" /> : <Menu className="size-4" />}
        </button>
      </nav>

      {open && (
        <div className="fade-up flex flex-col gap-1 border-t border-line px-4 py-3 md:hidden">
          {links}
          <button type="button" className="mt-2 flex items-center gap-2 px-4 py-2 text-sm font-semibold text-ink-soft" onClick={handleLogout}>
            <LogOut className="size-4" /> Log out ({user?.name})
          </button>
        </div>
      )}
    </header>
  );
}
