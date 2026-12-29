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
  { href: '/', label: 'Dashboard', icon: '📊' },
  { href: '/radar', label: 'Radar', icon: '📡' },
  { href: '/chart', label: 'Chart', icon: '📈' },
  { href: '/watchlist', label: 'Watchlist', icon: '⭐' }
];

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
              <span className="mobile-tab-icon">{menu.icon}</span>
              <span className="mobile-tab-label">{menu.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
