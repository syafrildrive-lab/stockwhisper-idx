'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  IHSG_SUMMARY,
  formatHarga,
  formatPersen
} from '../lib/data';

const MENU = [
  { href: '/', label: 'Dashboard', icon: '📊' },
  { href: '/radar', label: 'Radar', icon: '📡' },
  { href: '/chart', label: 'Chart', icon: '📈' },
  { href: '/watchlist', label: 'Watchlist', icon: '⭐' }
];

export default function Nav() {
  const pathname = usePathname();
  const [dark, setDark] = useState(false);
  const [open, setOpen] = useState(false);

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
              <span className="nav-icon">{menu.icon}</span>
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
        className="mobile-glass-tabs"
        aria-label="Navigasi utama"
        style={{
          '--active-tab': MENU.findIndex(menu => pathname === menu.href) < 0
            ? 0
            : MENU.findIndex(menu => pathname === menu.href),
          '--tab-columns': MENU.map((_, index) =>
            index === (MENU.findIndex(menu => pathname === menu.href) < 0
              ? 0
              : MENU.findIndex(menu => pathname === menu.href))
              ? '1.65fr'
              : '1fr'
          ).join(' ')
        }}
      >
        {(() => {
          const activeIndex = Math.max(
            0,
            MENU.findIndex(menu => pathname === menu.href)
          );
          const activeWeight = 1.65;
          const totalWeight = 3 + activeWeight;
          const leftWeight = activeIndex;
          const activeWidth = activeWeight;

          return (
            <span
              className="mobile-liquid-pill"
              aria-hidden="true"
              style={{
                left: `${(leftWeight / totalWeight) * 100}%`,
                width: `${(activeWidth / totalWeight) * 100}%`
              }}
            />
          );
        })()}

        {MENU.map((menu, index) => {
          const active = pathname === menu.href;

          return (
            <Link
              key={menu.href}
              href={menu.href}
              className={`mobile-tab-link ${active ? 'active' : ''}`}
              aria-current={active ? 'page' : undefined}
            >
              <span className="mobile-tab-icon">{menu.icon}</span>
              <span className="mobile-tab-label">{menu.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
