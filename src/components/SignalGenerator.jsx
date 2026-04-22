import React, { useState, useMemo } from 'react';
import { ControlPanel, SelectControl, SliderControl } from './ControlPanel';
import { SignalChart } from './SignalChart';
import { getDomain, generateSine, generateSquare, generateStep, generateImpulse, generateRamp, generateExponential, generateSinc } from '../utils/signalGenerators';
import { LearningVisualPanel } from './LearningVisualPanel';
import { evaluateEquationOnDomain } from '../utils/equationEvaluator';

export const SignalGenerator = () => {
  const [type, setType] = useState('sine');
  const [amplitude, setAmplitude] = useState(1);
  const [frequency, setFrequency] = useState(1);
  const [delay, setDelay] = useState(0);
  const [domainMax, setDomainMax] = useState(10);
  const [color, setColor] = useState('#3b82f6');
  const [manualEquation, setManualEquation] = useState('');
  
  const domain = useMemo(() => getDomain(-domainMax, domainMax, 0.1), [domainMax]);
  
  const signal = useMemo(() => {
    switch(type) {
      case 'sine': return generateSine(domain, frequency, amplitude);
      case 'square': return generateSquare(domain, frequency, amplitude);
      case 'step': return generateStep(domain, delay, amplitude);
      case 'impulse': return generateImpulse(domain, delay, amplitude);
      case 'ramp': return generateRamp(domain, delay, amplitude);
      case 'exponential': return generateExponential(domain, -frequency, amplitude);
      case 'sinc': return generateSinc(domain, frequency, amplitude);
      default: return [];
    }
  }, [type, amplitude, frequency, delay, domain]);

  const manualResult = useMemo(() => evaluateEquationOnDomain(manualEquation, domain), [manualEquation, domain]);
  const plottedSignal = manualResult.data || signal;
  const equationStatus = !manualEquation
    ? 'No manual equation applied yet.'
    : manualResult.error
      ? `Could not plot equation: ${manualResult.error}`
      : 'Manual equation plotted successfully.';

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-500">
      <LearningVisualPanel
        moduleTitle="Signal Generator"
        concepts={[
          'Signals can be represented as equations over time.',
          'Amplitude controls vertical scaling; frequency controls oscillation rate.',
          'Shifts and delays move the waveform in time.',
        ]}
        visualHint="Add your own equation and compare it conceptually with generated signals."
        defaultEquation="x(t) = A sin(2πft + φ)"
        onEquationChange={setManualEquation}
        equationStatus={equationStatus}
        equationError={Boolean(manualEquation && manualResult.error)}
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1">
          <ControlPanel title="Signal Parameters">
            <SelectControl
              label="Signal Type"
              value={type}
              onChange={setType}
              options={[
                { label: 'Sine Wave', value: 'sine' },
                { label: 'Square Wave', value: 'square' },
                { label: 'Unit Step', value: 'step' },
                { label: 'Impulse', value: 'impulse' },
                { label: 'Ramp', value: 'ramp' },
                { label: 'Exponential Decay', value: 'exponential' },
                { label: 'Sinc Wave', value: 'sinc' },
              ]}
            />
            <SliderControl label="Amplitude" value={amplitude} min={0.1} max={5} step={0.1} onChange={setAmplitude} />
            {(type === 'sine' || type === 'square' || type === 'exponential' || type === 'sinc') && (
              <SliderControl label="Frequency/Rate" value={frequency} min={0.1} max={5} step={0.1} onChange={setFrequency} />
            )}
            {(type === 'step' || type === 'impulse' || type === 'ramp') && (
              <SliderControl label="Time Delay / Shift" value={delay} min={-domainMax} max={domainMax} step={1} onChange={setDelay} />
            )}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 relative z-10">
              <SelectControl
                label="Chart Theme Color"
                value={color}
                onChange={setColor}
                options={[
                  { label: 'Blue', value: '#3b82f6' },
                  { label: 'Emerald', value: '#10b981' },
                  { label: 'Ruby Red', value: '#ef4444' },
                  { label: 'Royal Purple', value: '#8b5cf6' },
                  { label: 'Sunset Orange', value: '#f97316' },
                  { label: 'Midnight Indigo', value: '#6366f1' },
                ]}
              />
            </div>
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <SliderControl label="Time Domain (± X)" value={domainMax} min={5} max={50} step={5} onChange={setDomainMax} />
            </div>
          </ControlPanel>
        </div>
        <div className="lg:col-span-3 min-h-[400px]">
          <SignalChart
            title={`Generated ${type.charAt(0).toUpperCase() + type.slice(1)} Signal`}
            data={plottedSignal}
            color={color}
            height={400}
            isDiscrete={type === 'impulse' || type === 'step'}
            domain={['auto', 'auto']}
          />
        </div>
      </div>
    </div>
  );
};
