import React, { useEffect, useMemo, useState } from 'react';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Legend, Cell
} from 'recharts';
import { computeFourierTimeDomain, computeFourierSpectrum } from '../utils/fourierOperations';
import { Settings2, BarChart2, Activity, Play, Pause, BookOpenText, Sparkles, Waves, Sigma } from 'lucide-react';
import { Fourier3DView } from './Fourier3DView';
import { FourierTransformView } from './FourierTransformView';
import { LearningVisualPanel } from './LearningVisualPanel';
import { evaluateEquationOnDomain } from '../utils/equationEvaluator';

const learningSteps = [
  {
    id: 'periodic',
    title: '1) What is a periodic signal?',
    summary: 'A periodic signal repeats after a fixed period T. Fourier Series models one period and repeats it over all time.',
    equation: 'x(t) = x(t + T), for all t',
    recommendedHarmonics: 1,
    highlightedHarmonic: 1,
  },
  {
    id: 'combine',
    title: '2) How sine waves combine',
    summary: 'Each harmonic is a sinusoid at an integer multiple of the base frequency. Adding them creates richer shapes.',
    equation: 'x_N(t) = Σ (n=1 to N) b_n sin(2π n t)',
    recommendedHarmonics: 3,
    highlightedHarmonic: 3,
  },
  {
    id: 'harmonics',
    title: '3) Intuition behind harmonics',
    summary: 'Low harmonics build the global shape; high harmonics sharpen edges and add detail.',
    equation: 'Sharper transitions require more high-frequency energy',
    recommendedHarmonics: 8,
    highlightedHarmonic: 5,
  },
  {
    id: 'convergence',
    title: '4) Progressive Fourier buildup',
    summary: 'As N increases, the approximation converges toward the target waveform. The 3D plot shows this layer by layer.',
    equation: 'lim (N→∞) x_N(t) = x(t) for piecewise smooth periodic signals',
    recommendedHarmonics: 14,
    highlightedHarmonic: 9,
  },
];

const transformSignals = [
  { label: 'Square Pulse', value: 'pulse' },
  { label: 'Sine Wave', value: 'sine' },
  { label: 'Cosine Wave', value: 'cosine' },
  { label: 'Exponential Decay', value: 'exp' },
];

const buildTransformDomain = (min, max, step) => {
  const out = [];
  for (let x = min; x <= max + 1e-9; x += step) {
    out.push(Number(x.toFixed(4)));
  }
  return out;
};

const computeDiscreteFourierTransform = (signal, omegaValues) => {
  const dt = signal.length > 1 ? signal[1].x - signal[0].x : 1;
  return omegaValues.map((omega) => {
    let real = 0;
    let imag = 0;

    signal.forEach((point) => {
      const angle = omega * point.x;
      real += point.y * Math.cos(angle) * dt;
      imag -= point.y * Math.sin(angle) * dt;
    });

    return {
      omega,
      real,
      imag,
      magnitude: Math.sqrt(real * real + imag * imag),
    };
  });
};

export const FourierVisualizer = ({ defaultMode = 'visualization' }) => {
  const [activeMode, setActiveMode] = useState(defaultMode);
  const [signalType, setSignalType] = useState('square');
  const [targetHarmonics, setTargetHarmonics] = useState(8);
  const [visibleHarmonics, setVisibleHarmonics] = useState(8);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeStepId, setActiveStepId] = useState('periodic');
  const [hoveredSpectrumHarmonic, setHoveredSpectrumHarmonic] = useState(null);
  const [manualEquation, setManualEquation] = useState('');

  const activeStep = useMemo(
    () => learningSteps.find((step) => step.id === activeStepId) || learningSteps[0],
    [activeStepId]
  );

  const highlightedHarmonic = hoveredSpectrumHarmonic || activeStep.highlightedHarmonic;

  useEffect(() => {
    setVisibleHarmonics((prev) => Math.min(prev, targetHarmonics));
  }, [targetHarmonics]);

  useEffect(() => {
    if (!isPlaying) {
      return undefined;
    }

    const interval = window.setInterval(() => {
      setVisibleHarmonics((prev) => {
        if (prev >= targetHarmonics) {
          window.clearInterval(interval);
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 500);

    return () => window.clearInterval(interval);
  }, [isPlaying, targetHarmonics]);

  const jumpToStep = (stepId) => {
    const step = learningSteps.find((item) => item.id === stepId);
    if (!step) {
      return;
    }

    setActiveStepId(step.id);
    setTargetHarmonics(step.recommendedHarmonics);
    setVisibleHarmonics(step.recommendedHarmonics);
    setIsPlaying(false);
  };

  const handlePlayPause = () => {
    if (visibleHarmonics >= targetHarmonics) {
      setVisibleHarmonics(1);
    }
    setIsPlaying((prev) => !prev);
  };

  const timeData = useMemo(() => {
    return computeFourierTimeDomain(signalType, visibleHarmonics, 500, 2);
  }, [signalType, visibleHarmonics]);

  const manualResult = useMemo(
    () => evaluateEquationOnDomain(manualEquation, timeData.map((point) => point.x)),
    [manualEquation, timeData]
  );

  const timeChartData = useMemo(() => {
    if (!manualResult.data) {
      return timeData;
    }

    return timeData.map((point, index) => ({
      ...point,
      manual: manualResult.data[index]?.y ?? null,
    }));
  }, [timeData, manualResult.data]);

  const equationStatus = !manualEquation
    ? 'No manual equation applied yet.'
    : manualResult.error
      ? `Could not plot equation: ${manualResult.error}`
      : 'Manual equation is overlaid on the time-domain plot.';

  const spectrumData = useMemo(() => {
    return computeFourierSpectrum(signalType, targetHarmonics);
  }, [signalType, targetHarmonics]);


  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveMode('visualization')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors inline-flex items-center gap-2 ${activeMode === 'visualization' ? 'bg-cyan-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}
          >
            <Waves className="w-4 h-4" />
            Fourier Visualization
          </button>
          <button
            onClick={() => setActiveMode('transformation')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors inline-flex items-center gap-2 ${activeMode === 'transformation' ? 'bg-cyan-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}
          >
            <Sigma className="w-4 h-4" />
            Fourier Transformation
          </button>
        </div>
      </div>

      {activeMode === 'visualization' ? (
        <>
          <LearningVisualPanel
            moduleTitle="Fourier Analysis"
            concepts={[
              'Periodic signals repeat after a fixed period T.',
              'Harmonics are sinusoids at integer multiples of the fundamental frequency.',
              'Adding harmonics progressively approximates non-sinusoidal waveforms.',
            ]}
            visualHint="Add your own Fourier equation and compare with the animated harmonic buildup."
            defaultEquation="x_N(t) = Σ b_n sin(2πnt)"
            onEquationChange={setManualEquation}
            equationStatus={equationStatus}
            equationError={Boolean(manualEquation && manualResult.error)}
          />

          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
            <div className="flex flex-col gap-6">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="bg-cyan-100 dark:bg-cyan-900/40 p-3 rounded-xl border border-cyan-200 dark:border-cyan-800/60">
                    <Activity className="w-6 h-6 text-cyan-700 dark:text-cyan-300" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Fourier Series Learning Mode</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Learn concepts and watch harmonics appear in real time in 3D.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start lg:self-auto">
                  <button
                    onClick={handlePlayPause}
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold transition-colors"
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    {isPlaying ? 'Pause Buildup' : 'Play Buildup'}
                  </button>

                  <span className="text-xs font-semibold text-cyan-700 dark:text-cyan-300 bg-cyan-50 dark:bg-cyan-900/30 px-2.5 py-1 rounded-md border border-cyan-200 dark:border-cyan-800/50">
                    Visible N = {visibleHarmonics}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_1fr] gap-6">
                <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                <BookOpenText className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                Learn
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {learningSteps.map((step) => (
                  <button
                    key={step.id}
                    onClick={() => jumpToStep(step.id)}
                    className={`text-left p-3 rounded-xl border transition-all duration-300 ${
                      activeStep.id === step.id
                        ? 'border-cyan-400 dark:border-cyan-500 bg-cyan-50 dark:bg-cyan-900/20 shadow-sm'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-cyan-300 dark:hover:border-cyan-700'
                    }`}
                  >
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-200">{step.title}</p>
                    <p className="text-[11px] mt-1 text-slate-500 dark:text-slate-400">Suggested N: {step.recommendedHarmonics}</p>
                  </button>
                ))}
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 p-4">
                <div className="flex items-center gap-2 mb-2 text-slate-800 dark:text-slate-100">
                  <Sparkles className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  <h4 className="font-bold text-sm">{activeStep.title}</h4>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300">{activeStep.summary}</p>
                <div className="mt-3 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  <p className="text-xs uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 mb-1">Mathematical Representation</p>
                  <p className="text-sm font-mono text-cyan-700 dark:text-cyan-300 break-words">{activeStep.equation}</p>
                </div>
              </div>
            </div>

              <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                <BarChart2 className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                Visualize Controls
              </div>

              <div className="space-y-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 p-4">
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
                    <Settings2 className="w-3 h-3" /> Signal Type
                  </label>
                  <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
                    {['square', 'triangle', 'sawtooth'].map((type) => (
                      <button
                        key={type}
                        onClick={() => setSignalType(type)}
                        className={`flex-1 text-sm font-medium py-1.5 px-3 rounded-md capitalize transition-all duration-200 ${
                          signalType === type
                            ? 'bg-white dark:bg-slate-700 text-cyan-700 dark:text-cyan-300 shadow-sm'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-end">
                    <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
                      <BarChart2 className="w-3 h-3" /> Number of Harmonics (1 to 50)
                    </label>
                    <span className="text-sm font-bold text-cyan-700 dark:text-cyan-300 bg-cyan-50 dark:bg-cyan-900/30 px-2 py-0.5 rounded">
                      Target N = {targetHarmonics}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="50"
                    value={targetHarmonics}
                    onChange={(e) => {
                      const next = parseInt(e.target.value, 10);
                      setTargetHarmonics(next);
                      if (!isPlaying) {
                        setVisibleHarmonics(next);
                      }
                    }}
                    className="w-full accent-cyan-500 dark:accent-cyan-400 h-2 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
              </div>
            </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="mb-4">
                <h4 className="text-md font-bold text-slate-800 dark:text-slate-200">3D Harmonic Buildup (Main View)</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  X-axis: time, Y-axis: amplitude, Z-axis: harmonic number. Highlighted component tracks the current learning concept.
                </p>
              </div>
              <Fourier3DView
                signalType={signalType}
                harmonics={visibleHarmonics}
                highlightedHarmonic={highlightedHarmonic}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="mb-4">
                <h4 className="text-md font-bold text-slate-800 dark:text-slate-200">Time Domain Representation</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">Original waveform overlaid with visible harmonic construction</p>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={timeChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.15} vertical={false} />
                    <XAxis 
                      dataKey="x" 
                      type="number"
                      tickCount={5}
                      domain={['dataMin', 'dataMax']}
                      stroke="#64748b" 
                      fontSize={11}
                      tickFormatter={(val) => Math.round(val * 10) / 10}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis 
                      domain={[-1.5, 1.5]}
                      stroke="#64748b" 
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px', color: '#f8fafc', fontSize: '12px' }}
                      itemStyle={{ color: '#f8fafc' }}
                      labelStyle={{ color: '#94a3b8', marginBottom: '4px' }}
                      formatter={(value, name) => [value.toFixed(3), name === 'ideal' ? 'Ideal' : 'Approximation']}
                      labelFormatter={(label) => `Time: ${label}`}
                      animationDuration={150}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                    <ReferenceLine y={0} stroke="#475569" strokeDasharray="3 3" opacity={0.5} />

                    <Line 
                      name="ideal"
                      type="stepAfter"
                      dataKey="ideal" 
                      stroke="#94a3b8" 
                      strokeWidth={2} 
                      strokeDasharray="5 5"
                      dot={false}
                      activeDot={false}
                      isAnimationActive={false}
                    />

                    <Line 
                      name="approx"
                      type="monotone"
                      dataKey="approx" 
                      stroke="#06b6d4" 
                      strokeWidth={2.5} 
                      dot={false}
                      activeDot={{ r: 4, strokeWidth: 0, fill: '#06b6d4' }}
                      isAnimationActive={false}
                    />

                    {manualResult.data && (
                      <Line
                        name="manual"
                        type="monotone"
                        dataKey="manual"
                        stroke="#f97316"
                        strokeWidth={2}
                        dot={false}
                        activeDot={{ r: 4, strokeWidth: 0, fill: '#f97316' }}
                        isAnimationActive={false}
                      />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="mb-4">
                <h4 className="text-md font-bold text-slate-800 dark:text-slate-200">Frequency Spectrum (Magnitude)</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">Hover a bar to highlight that harmonic in the 3D plot</p>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={spectrumData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} barCategoryGap="20%">
                    <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.15} vertical={false} />
                    <XAxis 
                      dataKey="frequency" 
                      stroke="#64748b" 
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis 
                      domain={[0, 1.5]}
                      stroke="#64748b" 
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip 
                      cursor={{ fill: 'rgba(99, 102, 241, 0.1)' }}
                      contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px', color: '#f8fafc', fontSize: '12px' }}
                      itemStyle={{ color: '#f8fafc' }}
                      labelStyle={{ color: '#94a3b8', marginBottom: '4px' }}
                      formatter={(value) => [value.toFixed(3), 'Magnitude']}
                      labelFormatter={(label) => `Harmonic: ${label}`}
                      animationDuration={150}
                    />
                    <ReferenceLine y={0} stroke="#475569" opacity={0.5} />

                    <Bar 
                      dataKey="magnitude" 
                      isAnimationActive={true}
                      radius={[4, 4, 0, 0]}
                    >
                      {spectrumData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={
                            entry.frequency === highlightedHarmonic
                              ? '#f97316'
                              : entry.magnitude > 0.001
                                ? '#06b6d4'
                                : '#94a3b8'
                          }
                          opacity={entry.magnitude > 0.001 ? 1 : 0.25}
                          onMouseEnter={() => setHoveredSpectrumHarmonic(entry.frequency)}
                          onMouseLeave={() => setHoveredSpectrumHarmonic(null)}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      ) : (
        <FourierTransformView />
      )}
    </div>
  );
};
