import React, { useMemo, useState } from 'react';
import { Calculator, Sigma, Waves } from 'lucide-react';
import { ControlPanel, SelectControl, SliderControl } from './ControlPanel';
import { SignalChart } from './SignalChart';

const buildDomain = (min, max, step) => {
  const out = [];
  for (let x = min; x <= max + 1e-6; x += step) {
    out.push(Math.round(x * 1000) / 1000);
  }
  return out;
};

const cAdd = (a, b) => ({ re: a.re + b.re, im: a.im + b.im });
const cMul = (a, b) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });
const cDiv = (a, b) => {
  const den = b.re * b.re + b.im * b.im;
  if (den < 1e-12) {
    return { re: Number.NaN, im: Number.NaN };
  }
  return {
    re: (a.re * b.re + a.im * b.im) / den,
    im: (a.im * b.re - a.re * b.im) / den,
  };
};
const cAbs = (a) => Math.sqrt(a.re * a.re + a.im * a.im);

const theorems = [
  {
    title: 'Linearity',
    rule: 'L{a f(t) + b g(t)} = aF(s) + bG(s)',
    use: 'Break complicated signals into simpler pieces and add transforms.',
  },
  {
    title: 'Time Shift',
    rule: 'L{f(t-t0)u(t-t0)} = e^{-s t0}F(s)',
    use: 'Model delayed system inputs and delayed impulse responses.',
  },
  {
    title: 'Frequency Shift',
    rule: 'L{e^{at}f(t)} = F(s-a)',
    use: 'Move poles horizontally in the s-plane using exponential scaling.',
  },
  {
    title: 'Differentiation in Time',
    rule: 'L{f\'(t)} = sF(s) - f(0+)',
    use: 'Convert ODE derivatives into algebraic terms in s.',
  },
  {
    title: 'Integration in Time',
    rule: 'L{∫0^t f(τ)dτ} = F(s)/s',
    use: 'Model accumulators and integral control terms quickly.',
  },
  {
    title: 'Convolution Theorem',
    rule: 'L{f * g} = F(s)G(s)',
    use: 'Turn time-domain convolution into multiplication in s-domain.',
  },
];

const signalOptions = [
  { label: 'Unit Step: A·u(t)', value: 'step' },
  { label: 'Impulse: A·δ(t)', value: 'impulse' },
  { label: 'Exponential: A·e^{-at}u(t)', value: 'exp' },
  { label: 'Sine: A·sin(ωt)u(t)', value: 'sin' },
  { label: 'Cosine: A·cos(ωt)u(t)', value: 'cos' },
];

const fmt = (value) => {
  if (!Number.isFinite(value)) return '∞';
  return Number(value.toFixed(4)).toString();
};

export const LaplaceDashboard = () => {
  const [signalType, setSignalType] = useState('exp');
  const [amplitude, setAmplitude] = useState(1);
  const [aParam, setAParam] = useState(1.2);
  const [omegaParam, setOmegaParam] = useState(3);
  const [sigma, setSigma] = useState(1.5);

  const tDomain = useMemo(() => buildDomain(0, 10, 0.05), []);
  const wDomain = useMemo(() => buildDomain(0, 20, 0.1), []);

  const timeData = useMemo(() => {
    return tDomain.map((t) => {
      let y = 0;
      if (signalType === 'step') y = amplitude;
      if (signalType === 'impulse') y = t < 1e-9 ? amplitude : 0;
      if (signalType === 'exp') y = amplitude * Math.exp(-aParam * t);
      if (signalType === 'sin') y = amplitude * Math.sin(omegaParam * t);
      if (signalType === 'cos') y = amplitude * Math.cos(omegaParam * t);
      return { x: t, y };
    });
  }, [tDomain, signalType, amplitude, aParam, omegaParam]);

  const evalTransform = (w) => {
    const s = { re: sigma, im: w };

    if (signalType === 'step') {
      return cDiv({ re: amplitude, im: 0 }, s);
    }

    if (signalType === 'impulse') {
      return { re: amplitude, im: 0 };
    }

    if (signalType === 'exp') {
      return cDiv({ re: amplitude, im: 0 }, { re: s.re + aParam, im: s.im });
    }

    if (signalType === 'sin') {
      const num = { re: amplitude * omegaParam, im: 0 };
      const den = cAdd(cMul(s, s), { re: omegaParam * omegaParam, im: 0 });
      return cDiv(num, den);
    }

    const num = { re: amplitude, im: 0 };
    const den = cAdd(cMul(s, s), { re: omegaParam * omegaParam, im: 0 });
    return cDiv(cMul(num, s), den);
  };

  const spectrumData = useMemo(() => {
    return wDomain.map((w) => {
      const f = evalTransform(w);
      return {
        x: w,
        y: cAbs(f),
      };
    });
  }, [wDomain, signalType, amplitude, aParam, omegaParam, sigma]);

  const selectedValue = useMemo(() => {
    const f = evalTransform(omegaParam);
    return {
      re: f.re,
      im: f.im,
      mag: cAbs(f),
    };
  }, [signalType, amplitude, aParam, omegaParam, sigma]);

  const formulas = useMemo(() => {
    if (signalType === 'step') {
      return {
        time: `f(t) = ${fmt(amplitude)}u(t)`,
        laplace: `F(s) = ${fmt(amplitude)}/s`,
        poles: ['s = 0'],
        roc: 'Re(s) > 0',
      };
    }

    if (signalType === 'impulse') {
      return {
        time: `f(t) = ${fmt(amplitude)}δ(t)`,
        laplace: `F(s) = ${fmt(amplitude)}`,
        poles: ['No finite poles'],
        roc: 'All s',
      };
    }

    if (signalType === 'exp') {
      return {
        time: `f(t) = ${fmt(amplitude)}e^{-(${fmt(aParam)})t}u(t)`,
        laplace: `F(s) = ${fmt(amplitude)}/(s + ${fmt(aParam)})`,
        poles: [`s = -${fmt(aParam)}`],
        roc: `Re(s) > -${fmt(aParam)}`,
      };
    }

    if (signalType === 'sin') {
      return {
        time: `f(t) = ${fmt(amplitude)}sin(${fmt(omegaParam)}t)u(t)`,
        laplace: `F(s) = ${fmt(amplitude * omegaParam)}/(s^2 + ${fmt(omegaParam * omegaParam)})`,
        poles: [`s = ±j${fmt(omegaParam)}`],
        roc: 'Re(s) > 0',
      };
    }

    return {
      time: `f(t) = ${fmt(amplitude)}cos(${fmt(omegaParam)}t)u(t)`,
      laplace: `F(s) = ${fmt(amplitude)}s/(s^2 + ${fmt(omegaParam * omegaParam)})`,
      poles: [`s = ±j${fmt(omegaParam)}`],
      roc: 'Re(s) > 0',
    };
  }, [signalType, amplitude, aParam, omegaParam]);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="bg-blue-100 dark:bg-blue-900/40 p-2 rounded-lg border border-blue-200 dark:border-blue-800">
            <Sigma className="w-5 h-5 text-blue-700 dark:text-blue-300" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Laplace Theorem + Transformation Dashboard</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Study core theorem rules and interactively evaluate transforms in the s-domain.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {theorems.map((item) => (
            <div key={item.title} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/40 p-4">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{item.title}</p>
              <p className="text-xs font-mono text-cyan-700 dark:text-cyan-300 mt-1">{item.rule}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">{item.use}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
          <ControlPanel title="Laplace Controls">
            <SelectControl label="Signal Type" value={signalType} onChange={setSignalType} options={signalOptions} />
            <SliderControl label="Amplitude A" value={amplitude} min={0.1} max={5} step={0.1} onChange={setAmplitude} />
            {signalType === 'exp' && (
              <SliderControl label="Decay a" value={aParam} min={0.1} max={6} step={0.1} onChange={setAParam} />
            )}
            {(signalType === 'sin' || signalType === 'cos') && (
              <SliderControl label="Frequency ω" value={omegaParam} min={0.2} max={12} step={0.1} onChange={setOmegaParam} />
            )}
            <SliderControl label="Real Axis σ" value={sigma} min={-2} max={6} step={0.1} onChange={setSigma} />
          </ControlPanel>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-4">
            <div className="flex items-center gap-2 mb-2">
              <Calculator className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Current Transform</h4>
            </div>
            <p className="text-xs font-mono text-slate-600 dark:text-slate-300">{formulas.time}</p>
            <p className="text-xs font-mono text-cyan-700 dark:text-cyan-300 mt-1">{formulas.laplace}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">Poles: {formulas.poles.join(', ')}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">ROC: {formulas.roc}</p>
            <div className="mt-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-2.5">
              <p className="text-xs text-slate-500 dark:text-slate-400">At s = {fmt(sigma)} + j{fmt(omegaParam)}</p>
              <p className="text-xs font-mono text-slate-700 dark:text-slate-200">F(s) = {fmt(selectedValue.re)} + j{fmt(selectedValue.im)}</p>
              <p className="text-xs font-mono text-emerald-700 dark:text-emerald-300">|F(s)| = {fmt(selectedValue.mag)}</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="h-[300px]">
            <SignalChart
              title="Time Domain f(t), t ≥ 0"
              data={timeData}
              color="#3b82f6"
              domain={['auto', 'auto']}
              isDiscrete={signalType === 'impulse'}
              height="100%"
            />
          </div>
          <div className="h-[300px]">
            <SignalChart
              title="Laplace Magnitude Along s = σ + jω"
              data={spectrumData}
              color="#10b981"
              domain={[0, 'auto']}
              isDiscrete={false}
              height="100%"
            />
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-4">
            <div className="flex items-center gap-2 mb-2">
              <Waves className="w-4 h-4 text-fuchsia-600 dark:text-fuchsia-400" />
              <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Interpretation</h4>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Moving σ to the right in the s-plane usually decreases magnitude for stable decays and avoids poles in the ROC.
              Peaks in |F(σ + jω)| indicate dominant frequency behavior of the chosen signal model.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
