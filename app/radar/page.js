export default function RadarPage() {
  return (
    <>
      <header className="titlebar"><h1>Radar</h1></header>
      <p className="note">Contoh susunan. Belum ada sinyal.</p>
      <ul className="list">
        {['Lonjakan volume', 'Breakout', 'Akumulasi', 'ARA watch', 'Saham tidur bangun'].map(name => (
          <li key={name}>
            <span className="avatar skeleton" />
            <span className="grow"><b>{name}</b><small>Menunggu data</small></span>
            <span className="skeleton bar" />
          </li>
        ))}
      </ul>
    </>
  );
}
