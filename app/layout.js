import './globals.css';
import Nav from '../components/Nav';
import FloatingMenu from '../components/FloatingMenu';

export const metadata = { title: 'StockWhisper', description: 'Screener saham IDX' };
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };

// Dijalankan sebelum halaman tergambar agar tema tidak berkedip.
const themeScript = `(function(){
var m=window.matchMedia('(prefers-color-scheme: dark)');
function get(){try{return localStorage.getItem('sw_theme')||'system'}catch(e){return 'system'}}
function apply(c){document.documentElement.setAttribute('data-theme',c==='system'?(m.matches?'dark':'light'):c)}
window.swTheme={get:get,set:function(c){try{localStorage.setItem('sw_theme',c)}catch(e){}apply(c)}};
apply(get());
if(m.addEventListener)m.addEventListener('change',function(){if(get()==='system')apply('system')});
})();`;

export default function RootLayout({ children }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <main>{children}</main>
        <Nav />
        <FloatingMenu />
      </body>
    </html>
  );
}
