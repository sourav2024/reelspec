import React from 'react';
import { AbsoluteFill } from 'remotion';
import { CAST, Person, POSE, Shadow } from './characters.jsx';

/**
 * Pose test sheet for the 2D rig — render this as a STILL whenever a pose or
 * the rig geometry changes. Every named pose on one cast, straight-on, so a
 * broken joint is visible in isolation. This sheet is what caught the rig's
 * draw-order and elbow bugs; keep using it before trusting any new pose.
 *
 *   npx remotion still src/index.js chars-testsheet out/testsheet-2d.png
 */
export const CharsTestSheet = () => {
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
            <div style={{ position: 'relative', width: 360, height: 500 }}>
              <Shadow x={180} y={30} w={150} />
              <Person cast={CAST.father} x={130} y={40} scale={1.9} {...pose} breathe={0.5} />
            </div>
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
