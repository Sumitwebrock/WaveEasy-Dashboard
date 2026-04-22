import React, { useState, useMemo } from 'react';
import { ControlPanel, SelectControl, SliderControl, ToggleControl } from './ControlPanel';
import { SignalChart } from './SignalChart';
import { getDomain, generateSine, generateSquare, generateStep, generateImpulse, generateRamp, generateExponential, generateSinc } from '../utils/signalGenerators';
import { LearningVisualPanel } from './LearningVisualPanel';
import { evaluateEquationOnDomain } from '../utils/equationEvaluator';

export const TransformationPanel = () => {
  const [baseType, setBaseType] = useState('sine');
  const [baseAmp, setBaseAmp] = useState(1);
  const [baseFreq, setBaseFreq] = useState(1);

  const [shift, setShift] = useState(0);
  const [timeScale, setTimeScale] = useState(1);
  const [reverse, setReverse] = useState(false);
  const [ampScale, setAmpScale] = useState(1);
  const [manualEquation, setManualEquation] = useState('');

  const domain = useMemo(() => getDomain(-10, 10, 0.1), []);

  const baseSignal = useMemo(() => {
    switch(baseType) {
      case 'sine': return generateSine(domain, baseFreq, baseAmp);
      case 'square': return generateSquare(domain, baseFreq, baseAmp);
      case 'step': return generateStep(domain, 0, baseAmp);
      case 'impulse': return generateImpulse(domain, 0, baseAmp);
      case 'ramp': return generateRamp(domain, 0, baseAmp);
      case 'exponential': return generateExponential(domain, -baseFreq, baseAmp);
      case 'sinc': return generateSinc(domain, baseFreq, baseAmp);
      default: return generateSine(domain, baseFreq, baseAmp);
    }
  }, [baseType, baseAmp, baseFreq, domain]);

  const manualResult = useMemo(() => evaluateEquationOnDomain(manualEquation, domain), [manualEquation, domain]);
  const effectiveBaseSignal = manualResult.data || baseSignal;
  const equationStatus = !manualEquation
    ? 'No manual equation applied yet.'
    : manualResult.error
      ? `Could not plot equation: ${manualResult.error}`
      : 'Manual equation plotted successfully.';

  const transformedSignal = useMemo(() => {
    const a = reverse ? -timeScale : timeScale;
    if (a === 0) return effectiveBaseSignal;

    return effectiveBaseSignal.map(pt => ({
      x: (pt.x + shift) / a,
      y: pt.y * ampScale
    })).sort((a, b) => a.x - b.x);
  }, [effectiveBaseSignal, reverse, timeScale, shift, ampScale]);

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-500">
      <LearningVisualPanel
        moduleTitle="Transform Playground"
        concepts={[
          'Time shift moves a signal left or right.',
          'Time scaling compresses or expands the time axis.',
          'Amplitude scaling stretches values vertically.',
          'Time reversal mirrors the signal around t = 0.',
        ]}
        visualHint="Enter a transformation equation and compare it against the plotted transformed waveform."
        defaultEquation="y(t) = A x(at - b)"
        onEquationChange={setManualEquation}
        equationStatus={equationStatus}
        equationError={Boolean(manualEquation && manualResult.error)}
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">

        <div className="lg:col-span-1 space-y-6">
          <ControlPanel title="Transfomations 🎛️">
            
            <SliderControl label="Time Shift (a)" value={shift} min={-5} max={5} step={0.5} onChange={setShift} />
            <SliderControl label="Time Scaling (k)" value={timeScale} min={0.5} max={5} step={0.5} onChange={setTimeScale} />
            
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              <ToggleControl label="Time Reversal (-)" checked={reverse} onChange={setReverse} />
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              <SliderControl label="Amplitude Scale (A)" value={ampScale} min={-3} max={3} step={0.5} onChange={setAmpScale} />
            </div>
            
            <div className="mt-4 p-4 bg-slate-100 dark:bg-slate-900 rounded-lg text-sm font-mono text-center shadow-inner tracking-wide">
              <span className="text-slate-500">y(t) = </span>
              <span className="text-blue-600 dark:text-blue-400 font-bold">{ampScale}</span>
              <span className="text-slate-600 dark:text-slate-300"> × x(</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-bold">{reverse ? '-' : ''}{timeScale !== 1 ? timeScale : ''}</span>
              <span className="text-slate-600 dark:text-slate-300">t</span>
              {shift !== 0 && (
                <span className="text-fuchsia-600 dark:text-fuchsia-400 font-bold">
                  {shift > 0 ? ` - ${shift}` : ` + ${-shift}`}
                </span>
              )}
              <span className="text-slate-600 dark:text-slate-300">)</span>
            </div>
          </ControlPanel>

          <ControlPanel title="Base Signal x(t)">
            <SelectControl 
              label="Signal Type" 
              value={baseType} 
              onChange={setBaseType}
              options={[
                { label: 'Sine Wave', value: 'sine' },
                { label: 'Square Wave', value: 'square' },
                { label: 'Unit Step', value: 'step' },
                { label: 'Impulse', value: 'impulse' },
                { label: 'Ramp', value: 'ramp' },
                { label: 'Exponential', value: 'exponential' },
                { label: 'Sinc Wave', value: 'sinc' },
              ]}
            />
          </ControlPanel>
        </div>

        <div className="lg:col-span-3 grid grid-cols-1 gap-6">
          <div className="h-[250px] lg:h-[300px]">
            <SignalChart 
              title="Original Signal: x(t)" 
              data={effectiveBaseSignal} 
              color="#3b82f6" 
              isDiscrete={baseType === 'impulse'} 
              domain={[-4, 4]} 
              height="100%"
            />
          </div>
          <div className="h-[250px] lg:h-[300px]">
            <SignalChart 
              title="Transformed Signal: y(t)" 
              data={transformedSignal} 
              color="#ef4444" 
              isDiscrete={baseType === 'impulse'} 
              domain={[-4, 4]} 
              height="100%"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
