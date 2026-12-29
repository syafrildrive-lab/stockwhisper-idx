'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Icon from './Icon';

const MENU = [
  ['/watchlist', 'Watchlist', 'list'],
  ['/chart', 'Grafik', 'chart'],
  ['/', 'Kompas', 'compass'],
  ['/radar', 'Radar', 'radar'],
  ['/menu', 'Menu', 'menu']
];

export default function Nav() {
  const path = usePathname();
  const i = MENU.findIndex(([href]) => href === path);

  if (path.startsWith('/saham/')) return null;

  return (
    <nav className="toolbar" aria-label="Navigasi utama">
      {i >= 0 && <span className="pill" style={{ transform: `translateX(${i * 100}%)` }} />}
      {MENU.map(([href, label, icon]) => (
        <Link key={href} href={href} aria-current={href === path ? 'page' : undefined}>
          <Icon name={icon} />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
