import { ImageResponse } from 'next/og';
export const alt = 'BunkerPOP — Vista sua identidade';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export default function Image() {
  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 70,
        width: '100%',
        height: '100%',
        background: '#09090c',
        color: '#faf9ff',
      }}
    >
      <div style={{ display: 'flex', fontSize: 36, fontWeight: 900 }}>
        BUNKER<span style={{ color: '#b585ff' }}>POP +</span>
      </div>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          fontSize: 88,
          fontWeight: 900,
          letterSpacing: -5,
        }}
      >
        <span>SUA VIBE. SUAS REGRAS.</span>
        <span style={{ color: '#b585ff' }}>SEU BUNKER.</span>
      </div>
      <div style={{ fontSize: 22 }}>
        CULTURA GEEK / ESPÍRITO MILITAR / ATITUDE AUTORAL
      </div>
    </div>,
    size,
  );
}
