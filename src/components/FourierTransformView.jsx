import React, { useMemo, useState } from 'react';
import { SignalChart } from './SignalChart';
import { ControlPanel, SelectControl, SliderControl } from './ControlPanel';

const signalOptions = [
  { label: 'Square Pulse', value: 'pulse' },
  { label: 'Sine Wave', value: 'sine' },
  { label: 'Cosine Wave', value: 'cosine' },
  { label: 'Exponential Decay', value: 'exp' },
];

const buildDomain = (min, max, step) => {
  const values = [];
  for (let x = min; x <= max + 1e-9; x += step) {
    values.push(Number(x.toFixed(4)));
  }
  return values;
};

const makeSpectrum = (signalType, amplitude, frequency, decay) => {
  const omegaValues = buildDomain(0, 20, 0.2);

  return omegaValues.map((omega) => {
    if (signalType === 'pulse') {
      const value = omega === 0 ? amplitude * 2 : amplitude * Math.abs(Math.sin(omega) / omega);
      return { x: omega, y: value };
    }

    if (signalType === 'sine') {
      const peak1 = Math.exp(-Math.pow(omega - frequency, 2) / 1.5);
      const peak2 = Math.exp(-Math.pow(omega + frequency, 2) / 1.5);
      return { x: omega, y: amplitude * (peak1 + peak2) };
    }

    if (signalType === 'cosine') {
      const peak1 = Math.exp(-Math.pow(omega - frequency, 2) / 1.5);
      const peak2 = Math.exp(-Math.pow(omega + frequency, 2) / 1.5);
      return { x: omega, y: amplitude * (peak1 + peak2) };
    }

    return { x: omega, y: amplitude / Math.sqrt(decay * decay + omega * omega) };
  });
};

export const FourierTransformView = () => {
  const [signalType, setSignalType] = useState('exp');
  const [amplitude, setAmplitude] = useState(1);
  const [frequency, setFrequency] = useState(3);
  const [decay, setDecay] = useState(1.2);

  const timeData = useMemo(() => {
    const domain = buildDomain(-4, 4, 0.02);
    return domain.map((t) => {
      if (signalType === 'pulse') {
        return { x: t, y: Math.abs(t) <= 1 ? amplitude : 0 };
      }
      if (signalType === 'sine') {
        return { x: t, y: amplitude * Math.sin(frequency * t) };
      }
      if (signalType === 'cosine') {
        return { x: t, y: amplitude * Math.cos(frequency * t) };
      }
      return { x: t, y: t >= 0 ? amplitude * Math.exp(-decay * t) : 0 };
    });
  }, [signalType, amplitude, frequency, decay]);

  const spectrumData = useMemo(() => {
    return makeSpectrum(signalType, amplitude, frequency, decay);
  }, [signalType, amplitude, frequency, decay]);

  const formula = useMemo(() => {
    if (signalType === 'pulse') {
      return `x(t) = ${amplitude} for |t| ≤ 1`;
    }
    if (signalType === 'sine') {
      return `x(t) = ${amplitude} sin(${frequency}t)`;
    }
    if (signalType === 'cosine') {
      return `x(t) = ${amplitude} cos(${frequency}t)`;
    }
    return `x(t) = ${amplitude} e^{-(${decay})t}u(t)`;
  }, [signalType, amplitude, frequency, decay]);

  const peak = useMemo(() => {
    return spectrumData.reduce((best, item) => (item.y > best.y ? item : best), spectrumData[0]);
  }, [spectrumData]);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-1 space-y-4">
          <ControlPanel title="Fourier Transform Controls">
            <SelectControl label="Signal Type" value={signalType} onChange={setSignalType} options={signalOptions} />
            <SliderControl label="Amplitude" value={amplitude} min={0.2} max={3} step={0.1} onChange={setAmplitude} />
            {(signalType === 'sine' || signalType === 'cosine') && (
              <SliderControl label="Frequency" value={frequency} min={0.5} max={12} step={0.1} onChange={setFrequency} />
            )}
            {signalType === 'exp' && (
              <SliderControl label="Decay" value={decay} min={0.2} max={4} step={0.1} onChange={setDecay} />
            )}
          </ControlPanel>

          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
            <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold mb-2">Signal Formula</p>
            <p className="text-sm font-mono text-cyan-700 dark:text-cyan-300 break-words">{formula}</p>
            <div className="mt-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 p-3">
              <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold mb-1">Strongest Frequency</p>
              <p className="text-lg font-bold text-slate-800 dark:text-slate-100">ω = {peak.x.toFixed(2)}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Magnitude = {peak.y.toFixed(3)}</p>
            </div>
          </div>
        </div>

        <div className="xl:col-span-2 space-y-6">
          <SignalChart
            title="Time Domain Signal"
            data={timeData}
            color="#06b6d4"
            domain={['auto', 'auto']}
            height="320px"
          />

          <SignalChart
            title="Fourier Magnitude Spectrum"
            data={spectrumData}
            color="#f97316"
            domain={[0, 'auto']}
            height="320px"
          />
        </div>
      </div>
    </div>
  );
};
