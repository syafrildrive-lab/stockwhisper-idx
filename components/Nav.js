'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  IHSG_SUMMARY,
  formatHarga,
  formatPersen
} from '../lib/data';

const MENU = [
  { href: '/', label: 'Dashboard', icon: 'dashboard' },
  { href: '/radar', label: 'Radar', icon: 'radar' },
  { href: '/chart', label: 'Chart', icon: 'chart' },
  { href: '/watchlist', label: 'Watchlist', icon: 'watchlist' }
];

function MenuIcon({ name, className = '' }) {
  const common = {
    className,
    viewBox: '0 0 24 24',
    width: 22,
    height: 22,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    focusable: 'false'
  };

  if (name === 'dashboard') {
    return (
      <svg {...common}>
        <rect x="3.5" y="3.5" width="7" height="7" rx="1.2" />
        <rect x="13.5" y="3.5" width="7" height="7" rx="1.2" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="1.2" />
        <rect x="13.5" y="13.5" width="7" height="7" rx="1.2" />
      </svg>
    );
  }

  if (name === 'radar') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="8.5" />
        <circle cx="12" cy="12" r="4.5" />
        <path d="M12 12 18.2 5.8" />
        <path d="M12 3.5v2M20.5 12h-2M12 20.5v-2M3.5 12h2" />
      </svg>
    );
  }

  if (name === 'chart') {
    return (
      <svg {...common}>
        <path d="M3 19.5h18" />
        <path d="m4.5 15.5 5-5 3.5 3 6.5-8" />
        <path d="M15.5 5.5h4v4" />
      </svg>
    );
  }

  return (
    <svg {...common}>
      <path d="m12 3.2 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3.2Z" />
    </svg>
  );
}

export default function Nav() {
  const pathname = usePathname();
  const [dark, setDark] = useState(false);
  const [open, setOpen] = useState(false);
  const tabsRef = useRef(null);

  useEffect(() => {
    const saved = localStorage.getItem('sw_theme');

    if (saved === 'dark') {
      setDark(true);
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      setDark(false);
      document.documentElement.setAttribute('data-theme', 'light');
    }
  }, []);

  // Measure the real active tab box so the liquid pill never overlaps neighbors.
  useEffect(() => {
    const nav = tabsRef.current;
    if (!nav) return;

    const updatePill = () => {
      const active = nav.querySelector('.mobile-tab-link.active');
      if (!active) return;

      const navRect = nav.getBoundingClientRect();
      const activeRect = active.getBoundingClientRect();
      const inset = 3;
      const left = activeRect.left - navRect.left - nav.clientLeft + inset;
      const width = Math.max(0, activeRect.width - inset * 2);

      nav.style.setProperty('--pill-x', `${left}px`);
      nav.style.setProperty('--pill-w', `${width}px`);
    };

    updatePill();

    const observer = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(updatePill)
      : null;

    observer?.observe(nav);
    const active = nav.querySelector('.mobile-tab-link.active');
    if (active) observer?.observe(active);

    window.addEventListener('resize', updatePill);
    window.addEventListener('orientationchange', updatePill);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updatePill);
      window.removeEventListener('orientationchange', updatePill);
    };
  }, [pathname]);

  const toggle = () => {
    const next = !dark;

    setDark(next);

    document.documentElement.setAttribute(
      'data-theme',
      next ? 'dark' : 'light'
    );

    localStorage.setItem(
      'sw_theme',
      next ? 'dark' : 'light'
    );
  };

  return (
    <>
      <div
        className={`mobile-backdrop ${open ? 'show' : ''}`}
        onClick={() => setOpen(false)}
      />

      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div
          className="brand-box"
          onClick={() => setOpen(!open)}
        >
          <div className="brand-title">
            <span className="brand-dot" />
            <span className="brand-text">STOCKWHISPER</span>
          </div>

          <div className="brand-sub brand-text">
            IDX SCREENER RADAR
          </div>
        </div>

        <nav className="nav-list">
          {MENU.map((menu) => (
            <Link
              key={menu.href}
              href={menu.href}
              className={`nav-link ${
                pathname === menu.href ? 'active' : ''
              }`}
              onClick={() => setOpen(false)}
            >
              <span className="nav-icon"><MenuIcon name={menu.icon} /></span>
              <span className="nav-text">{menu.label}</span>
              {pathname === menu.href && (
                <span className="nav-indicator" />
              )}
            </Link>
          ))}
        </nav>

        <button
          className="theme-btn"
          onClick={toggle}
        >
          <span className="theme-icon">
            {dark ? '☀️' : '🌙'}
          </span>
          <span className="theme-text">
            {dark ? 'Mode Terang' : 'Mode Gelap'}
          </span>
        </button>

        <div className="ihsg-mini">
          <div className="ihsg-mini-label">
            <span className="live-dot" />
            IHSG Live
          </div>

          <div className="ihsg-mini-val">
            {formatHarga(IHSG_SUMMARY.price)}
          </div>

          <div className="ihsg-mini-chg">
            +{formatHarga(IHSG_SUMMARY.change)} (
            {formatPersen(IHSG_SUMMARY.percent)})
          </div>
        </div>
      </aside>

      <nav
        ref={tabsRef}
        className="mobile-glass-tabs"
        aria-label="Navigasi utama"
      >
        <span
          className="mobile-liquid-pill"
          aria-hidden="true"
        />

        {MENU.map((menu) => {
          const active = pathname === menu.href;

          return (
            <Link
              key={menu.href}
              href={menu.href}
              className={`mobile-tab-link ${active ? 'active' : ''}`}
              aria-current={active ? 'page' : undefined}
            >
              <span className="mobile-tab-icon"><MenuIcon name={menu.icon} /></span>
              <span className="mobile-tab-label">{menu.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
