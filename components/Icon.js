const P = {
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM16 16l4.5 4.5',
  news: 'M4 4h13v16H5a1 1 0 0 1-1-1ZM17 9h3v10a1 1 0 0 1-1 1h-2M7.5 8h6M7.5 12h6M7.5 16h4',
  calendar: 'M4 6h16v14H4ZM4 10h16M8 3v5M16 3v5',
  broker: 'M9 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM3 20c0-6 8-7 10-4M15 20v-3M18 20v-6M21 20v-4',
  list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  chart: 'M4 4v16h16M9 8v8M9 10h.01M15 5v10M13 7h4v5h-4ZM7 10h4v4H7Z',
  compass: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM15.5 8.5l-2 5-5 2 2-5Z',
  radar: 'M12 3a9 9 0 1 0 9 9M12 8a4 4 0 1 0 4 4M12 12l7-7',
  menu: 'M4 6h16M4 12h16M4 18h16',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6 6 18'
};

export default function Icon({ name, size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={P[name]} />
    </svg>
  );
}
