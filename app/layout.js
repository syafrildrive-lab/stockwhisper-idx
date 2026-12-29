import './globals.css';
import Nav from '../components/Nav';
export const metadata={title:'StockWhisper - IDX Screener Radar',description:'Dashboard screener saham IDX Indonesia bergaya modern glassmorphism emerald.'};
export default function RootLayout({children}){return(<html lang="id"><body><div className="app-shell"><Nav/><main className="main-content">{children}</main></div></body></html>);}
