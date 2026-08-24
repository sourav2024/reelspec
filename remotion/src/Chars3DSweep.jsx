import React from 'react';
import { AbsoluteFill } from 'remotion';
import { CAST } from './characters.jsx';
import { Person3D, Stage3D } from './characters3d.jsx';

/**
 * Parameter sweep for the 3D arm chain — "sweep the parameter before changing
 * it" (the 2D elbow bug's lesson). Top row sweeps the shoulder (armL) with the
 * elbow at 0; bottom row holds armL=46 and sweeps elbowL — the thinking pose's
 * chin test. armR stays at 0 so the swept arm is unambiguous.
 */
export const Chars3DSweep = () => {
  const sh = [0, 30, 60, 90, 150];
  const el = [0, 40, 80, 128, 160];
  return (
    <AbsoluteFill style={{ background: '#101826' }}>
      {sh.map((v, i) => (
        <div key={`s${v}`} style={{ position: 'absolute', left: i * 216, top: 60, width: 216, height: 560 }}>
          <Stage3D width={216} height={520} camZ={3.2}>
            <Person3D cast={CAST.father} x={0} armL={v} elbowL={0} armR={0} elbowR={0} breathe={0.5} />
          </Stage3D>
          <div style={{ position: 'absolute', bottom: 0, width: '100%', textAlign: 'center', color: '#9FB3D1', fontSize: 24, fontFamily: 'monospace' }}>sh:{v}</div>
        </div>
      ))}
      {el.map((v, i) => (
        <div key={`e${v}`} style={{ position: 'absolute', left: i * 216, top: 700, width: 216, height: 560 }}>
          <Stage3D width={216} height={520} camZ={3.2}>
            <Person3D cast={CAST.father} x={0} armL={46} elbowL={v} armR={0} elbowR={0} breathe={0.5} />
          </Stage3D>
          <div style={{ position: 'absolute', bottom: 0, width: '100%', textAlign: 'center', color: '#9FB3D1', fontSize: 24, fontFamily: 'monospace' }}>sh46 el:{v}</div>
        </div>
      ))}
    </AbsoluteFill>
  );
};
