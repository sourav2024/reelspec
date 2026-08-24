import React from 'react';
import { AbsoluteFill } from 'remotion';
import { CAST, POSE } from './characters.jsx';
import { Person3D, Stage3D } from './characters3d.jsx';

/**
 * Pose test sheet for the 3D rig — the 3D twin of the sheet that caught the
 * 2D rig's draw-order and elbow bugs. Renders every named pose on the father
 * cast, straight-on, no yaw/flip, so a broken joint is visible in isolation.
 */
export const Chars3DTestSheet = () => {
  const poses = Object.entries(POSE);
  return (
    <AbsoluteFill style={{ background: '#101826' }}>
      {poses.map(([name, pose], i) => {
        const col = i % 3;
        const row = Math.floor(i / 3);
        return (
          <div key={name} style={{
            position: 'absolute', left: col * 360, top: row * 560,
            width: 360, height: 560,
          }}>
            <Stage3D width={360} height={520}>
              <Person3D cast={CAST.father} x={0} {...pose} breathe={0.5} />
            </Stage3D>
            <div style={{
              position: 'absolute', bottom: 6, width: '100%', textAlign: 'center',
              color: '#9FB3D1', fontSize: 26, fontFamily: 'monospace',
            }}>{name}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
