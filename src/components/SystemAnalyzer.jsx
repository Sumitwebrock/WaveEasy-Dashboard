import React, { useState, useMemo } from 'react';
import { ControlPanel, SelectControl, SliderControl } from './ControlPanel';
import { SignalChart } from './SignalChart';
import { getDomain, generateSine, generateSquare, generateStep, generateImpulse, generateRamp, generateExponential, generateSinc } from '../utils/signalGenerators';
import { applyMovingAverage, applyIntegrator, applyDifferentiator } from '../utils/systemOperations';
import { LearningVisualPanel } from './LearningVisualPanel';
import { evaluateEquationOnDomain } from '../utils/equationEvaluator';

export const SystemAnalyzer = () => {
  const [baseType, setBaseType] = useState('sine');
  const [baseAmp, setBaseAmp] = useState(1);
  const [baseFreq, setBaseFreq] = useState(1);
  const [systemType, setSystemType] = useState('moving_average');
  const [manualEquation, setManualEquation] = useState('');

  const domain = useMemo(() => getDomain(-5, 5, 0.1), []);
  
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
      : 'Manual equation plotted successfully as input x(t).';

  const outputSignal = useMemo(() => {
    switch(systemType) {
      case 'moving_average': return applyMovingAverage(effectiveBaseSignal, 5);
      case 'integrator': return applyIntegrator(effectiveBaseSignal);
      case 'differentiator': return applyDifferentiator(effectiveBaseSignal);
      default: return effectiveBaseSignal;
    }
  }, [effectiveBaseSignal, systemType]);

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-500">
      <LearningVisualPanel
        moduleTitle="System Analyzer"
        concepts={[
          'An LTI system maps input x(t) to output y(t).',
          'Different systems emphasize smoothing, accumulation, or edge extraction.',
          'System equations define how each output sample depends on input behavior.',
        ]}
        visualHint="Add a system equation manually and compare with the selected system output."
        defaultEquation="y(t) = h(t) * x(t)"
        onEquationChange={setManualEquation}
        equationStatus={equationStatus}
        equationError={Boolean(manualEquation && manualResult.error)}
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1 space-y-6">
          <ControlPanel title="LTI System Type">
            <SelectControl 
              label="System H(s) / H(z)" 
              value={systemType} 
              onChange={setSystemType}
              options={[
                { label: 'Moving Average (Smoothing)', value: 'moving_average' },
                { label: 'Integrator (Accumulator)', value: 'integrator' },
                { label: 'Differentiator (Edge)', value: 'differentiator' },
              ]}
            />
            <div className="mt-4 p-3 bg-slate-50 dark:bg-slate-900 rounded-lg text-xs font-mono text-slate-500 dark:text-slate-400">
              {systemType === 'moving_average' && "y[n] = 1/M Σ x[n-k]"}
              {systemType === 'integrator' && "y(t) = ∫ x(τ) dτ"}
              {systemType === 'differentiator' && "y(t) = d/dt x(t)"}
            </div>
          </ControlPanel>

          <ControlPanel title="Input Signal x(t)">
            <SelectControl 
              label="Type" 
              value={baseType} 
              onChange={setBaseType}
              options={[
                { label: 'Sine', value: 'sine' },
                { label: 'Square', value: 'square' },
                { label: 'Step', value: 'step' },
                { label: 'Impulse', value: 'impulse' },
                { label: 'Ramp', value: 'ramp' },
                { label: 'Exponential', value: 'exponential' },
                { label: 'Sinc Wave', value: 'sinc' },
              ]}
            />
            <SliderControl label="Amplitude" value={baseAmp} min={0.1} max={3} step={0.1} onChange={setBaseAmp} />
            <SliderControl label="Frequency / Rate" value={baseFreq} min={0.1} max={5} step={0.1} onChange={setBaseFreq} />
          </ControlPanel>
        </div>

        <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-6 min-h-[400px]">
          <SignalChart 
            title="Input Signal: x(t)" 
            data={effectiveBaseSignal} 
            color="#3b82f6" 
            isDiscrete={baseType === 'impulse'} 
            domain={[-5, 5]} 
          />
          <SignalChart 
            title="System Output: y(t)" 
            data={outputSignal} 
            color="#8b5cf6" 
            isDiscrete={baseType === 'impulse'} 
            domain={['auto', 'auto']} 
          />
        </div>
      </div>
    </div>
  );
};
