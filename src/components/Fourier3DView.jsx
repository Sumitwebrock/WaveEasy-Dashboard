import React, { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Line, Grid, Text } from '@react-three/drei';
import { getHarmonicCoefficient } from '../utils/fourierOperations';
import * as THREE from 'three';

const TWO_PI = 2 * Math.PI;

const Axes = ({ size = 5 }) => {
  return (
    <group>
      <Line points={[[-size, 0, 0], [size, 0, 0]]} color="#94a3b8" lineWidth={1} />
      <Text position={[size + 0.25, 0, 0]} fontSize={0.2} color="#cbd5e1">Time</Text>

      <Line points={[[0, -size / 2, 0], [0, size / 2, 0]]} color="#94a3b8" lineWidth={1} />
      <Text position={[0, size / 2 + 0.25, 0]} fontSize={0.2} color="#cbd5e1">Amplitude</Text>

      <Line points={[[0, 0, -size], [0, 0, size]]} color="#94a3b8" lineWidth={1} />
      <Text position={[0, 0, -size - 0.5]} fontSize={0.2} color="#cbd5e1">Harmonic n</Text>
    </group>
  );
};

const Harmonics = ({
  type,
  visibleHarmonics,
  selectedHarmonic,
  numPoints = 220,
  periods = 2,
}) => {
  const { individualHarmonics, sumApproximation } = useMemo(() => {
    const indHarmonics = [];
    const sumApprox = [];
    const dt = periods / numPoints;

    for (let n = 1; n <= visibleHarmonics; n++) {
      const coeff = getHarmonicCoefficient(type, n);
      if (coeff !== 0) {
        const points = [];
        for (let i = 0; i <= numPoints; i++) {
          const t = i * dt;
          const x = (t - periods / 2) * (6 / periods);
          const y = coeff * Math.sin(n * TWO_PI * t);
          const z = -n * 0.42;
          points.push(new THREE.Vector3(x, y, z));
        }
        indHarmonics.push({ n, points, coeff });
      }
    }

    const zSum = 1.05;
    for (let i = 0; i <= numPoints; i++) {
      const t = i * dt;
      const x = (t - periods / 2) * (6 / periods);

      let ySum = 0;
      for (let n = 1; n <= visibleHarmonics; n++) {
        const coeff = getHarmonicCoefficient(type, n);
        ySum += coeff * Math.sin(n * TWO_PI * t);
      }
      sumApprox.push(new THREE.Vector3(x, ySum, zSum));
    }

    return { individualHarmonics: indHarmonics, sumApproximation: sumApprox };
  }, [type, visibleHarmonics, periods, numPoints]);

  return (
    <group>
      {individualHarmonics.map((harm) => (
        <Line
          key={`harmonic-${harm.n}`}
          points={harm.points}
          color={harm.n === selectedHarmonic ? '#f97316' : '#38bdf8'}
          lineWidth={2}
          opacity={harm.n === selectedHarmonic ? 1 : 0.45}
          transparent
        />
      ))}

      <Line
        points={sumApproximation}
        color="#22d3ee"
        lineWidth={4}
      />

      <Text position={[3.35, 0, 1.05]} fontSize={0.24} color="#22d3ee">
        Sum x_N(t)
      </Text>

      {selectedHarmonic > 0 && (
        <Text
          position={[3.2, 1.05, -selectedHarmonic * 0.42]}
          fontSize={0.22}
          color="#f97316"
        >
          Highlighted n={selectedHarmonic}
        </Text>
      )}
    </group>
  );
};

export const Fourier3DView = ({ signalType, harmonics, highlightedHarmonic }) => {
  return (
    <div className="w-full h-[540px] bg-slate-950 rounded-2xl overflow-hidden border border-slate-700/70 shadow-[0_24px_60px_-24px_rgba(8,47,73,0.85)]">
      <Canvas camera={{ position: [5.3, 3.8, 6.3], fov: 46 }}>
        <color attach="background" args={['#020617']} />
        <ambientLight intensity={0.9} />
        <directionalLight position={[4, 8, 3]} intensity={0.9} color="#bae6fd" />

        <OrbitControls makeDefault />

        <Grid
          position={[0, -2, 0]}
          args={[11, 11]}
          cellColor="#1e293b"
          sectionColor="#0ea5e9"
          sectionThickness={1}
          fadeDistance={24}
          fadeStrength={1}
        />

        <Axes size={4} />

        <Harmonics
          type={signalType}
          visibleHarmonics={harmonics}
          selectedHarmonic={highlightedHarmonic}
          periods={2}
        />
      </Canvas>
    </div>
  );
};
