import { ImageResponse } from 'next/og';

export const alt = 'Rollbound: know where every roll is';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// The image renderer reads no theme tokens, so these are the palette steps as hex.
export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: 80,
        background: '#1c1917',
        color: '#fafaf9',
      }}
    >
      <div style={{ fontSize: 36, color: '#f54900' }}>Rollbound</div>
      <div style={{ fontSize: 84, marginTop: 24 }}>
        Know where every roll is.
      </div>
    </div>,
    size
  );
}
