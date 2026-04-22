import React, { useState, useMemo, useEffect } from 'react';
import { ControlPanel, SelectControl, SliderControl } from './ControlPanel';
import { getDomain, generateSquare, generateStep, generateImpulse } from '../utils/signalGenerators';
import { computeConvolution } from '../utils/convolution';
import { applyReversal, applyShift } from '../utils/signalOperations';
import { LearningVisualPanel } from './LearningVisualPanel';
import { evaluateEquationOnDomain } from '../utils/equationEvaluator';

const CONV_DOMAIN_MIN = -5;
const CONV_DOMAIN_MAX = 5;
const STEP = 0.2;

const getSignal = (type, amp, delay_freq, domain) => {
  switch(type) {
    case 'square': return generateSquare(domain, delay_freq, amp);
    case 'step': return generateStep(domain, delay_freq, amp);
    case 'impulse': return generateImpulse(domain, delay_freq, amp);
    default: return generateSquare(domain, delay_freq, amp);
  }
};

export const ConvolutionSimulator = () => {
  const [s1Type, setS1Type] = useState('square');
  const [s1Amp, setS1Amp] = useState(1);
  
  const [s2Type, setS2Type] = useState('step');
  const [s2Amp, setS2Amp] = useState(1);
  const [manualEquation, setManualEquation] = useState('');

  const [isPlaying, setIsPlaying] = useState(false);
  
  const domain = useMemo(() => getDomain(CONV_DOMAIN_MIN, CONV_DOMAIN_MAX, STEP), []);

  const generatedXSignal = useMemo(() => getSignal(s1Type, s1Amp, 0.5, domain), [s1Type, s1Amp, domain]);
  const manualResult = useMemo(() => evaluateEquationOnDomain(manualEquation, domain), [manualEquation, domain]);
  const xSignal = manualResult.data || generatedXSignal;
  const hSignal = useMemo(() => getSignal(s2Type, s2Amp, 0, domain), [s2Type, s2Amp, domain]);
  const equationStatus = !manualEquation
    ? 'No manual equation applied yet.'
    : manualResult.error
      ? `Could not plot equation: ${manualResult.error}`
      : 'Manual equation plotted successfully as x(k).';

  const ySignal = useMemo(() => computeConvolution(xSignal, hSignal), [xSignal, hSignal]);

  const minN = ySignal.length > 0 ? ySignal[0].x : -10;
  const maxN = ySignal.length > 0 ? ySignal[ySignal.length - 1].x : 10;
  
  const [currentN, setCurrentN] = useState(minN);

  useEffect(() => {
    setCurrentN(minN);
  }, [minN, maxN]);

  useEffect(() => {
    let interval;
    if (isPlaying) {
      interval = setInterval(() => {
        setCurrentN(prev => {
          if (prev >= maxN) {
            setIsPlaying(false);
            return maxN;
          }
          return Math.round((prev + STEP*2) * 100) / 100;
        });
      }, 50);
    }
    return () => clearInterval(interval);
  }, [isPlaying, maxN]);

  const hFoldedShifted = useMemo(() => {
    const reversed = applyReversal(hSignal);
    return applyShift(reversed, currentN);
  }, [hSignal, currentN]);

  const overlapData = useMemo(() => {
    const minK = Math.min(...xSignal.map(p=>p.x), ...hFoldedShifted.map(p=>p.x));
    const maxK = Math.max(...xSignal.map(p=>p.x), ...hFoldedShifted.map(p=>p.x));
    const kDomain = getDomain(minK, maxK, STEP);

    const xMap = new Map();
    xSignal.forEach(p => xMap.set(Math.round(p.x*100)/100, p.y));
    const hMap = new Map();
    hFoldedShifted.forEach(p => hMap.set(Math.round(p.x*100)/100, p.y));

    return kDomain.map(k => {
      const xk = Math.round(k*100)/100;
      return {
        x: xk,
        xVal: xMap.get(xk) || 0,
        hVal: hMap.get(xk) || 0
      };
    });
  }, [xSignal, hFoldedShifted]);

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-500">
      <LearningVisualPanel
        moduleTitle="Convolution Lab"
        concepts={[
          'Convolution measures overlap between one signal and a reversed-shifted second signal.',
          'At each n, multiply overlapping values and sum to get y(n).',
          'Sliding h(n-k) across x(k) reveals how output builds over time.',
        ]}
        visualHint="Write your own convolution form and then track overlap and output animations."
        defaultEquation="y(n) = Σ x(k) h(n-k)"
        onEquationChange={setManualEquation}
        equationStatus={equationStatus}
        equationError={Boolean(manualEquation && manualResult.error)}
      />
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <ControlPanel title="x(k) [Signal 1]">
          <SelectControl label="Type" value={s1Type} onChange={setS1Type} options={[{label:'Square',value:'square'}, {label:'Step',value:'step'}, {label:'Impulse',value:'impulse'}]} />
          <SliderControl label="Amplitude" value={s1Amp} min={0.5} max={3} step={0.5} onChange={setS1Amp} />
        </ControlPanel>
        
        <ControlPanel title="h(k) [Signal 2]">
          <SelectControl label="Type" value={s2Type} onChange={setS2Type} options={[{label:'Square',value:'square'}, {label:'Step',value:'step'}, {label:'Impulse',value:'impulse'}]} />
          <SliderControl label="Amplitude" value={s2Amp} min={0.5} max={3} step={0.5} onChange={setS2Amp} />
        </ControlPanel>

        <ControlPanel title="Animation Control">
          <div className="flex items-center gap-4 mb-4">
            <button 
              onClick={() => setIsPlaying(!isPlaying)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors shadow-sm"
            >
              {isPlaying ? 'Pause' : 'Play'}
            </button>
            <button 
              onClick={() => setCurrentN(minN)}
              className="px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 rounded-lg transition-colors"
            >
              Reset
            </button>
          </div>
          <SliderControl 
            label={`Timeline (n = ${currentN})`} 
            value={currentN} 
            min={minN} 
            max={maxN} 
            step={STEP} 
            onChange={setCurrentN} 
          />
        </ControlPanel>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm h-[300px]">
           <h3 className="text-sm font-semibold mb-2 text-slate-800 dark:text-slate-200 text-center">
             Overlap: x(k) & h(n - k)
           </h3>
           <div className="h-full w-full custom-recharts-container">
             <OverlapChart data={overlapData} />
           </div>
        </div>
        
        <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm h-[300px]">
           <h3 className="text-sm font-semibold mb-2 text-slate-800 dark:text-slate-200 text-center">
             Output: y(n) [Convolution]
           </h3>
           <div className="h-full w-full">
             <ConvolutionOutputChart data={ySignal} currentN={currentN} />
           </div>
        </div>
      </div>

    </div>
  );
};

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Area, ComposedChart, ReferenceLine, ResponsiveContainer, Tooltip as RTooltip } from 'recharts';

const OverlapChart = ({ data }) => (
  <ResponsiveContainer width="100%" height="90%">
    <ComposedChart data={data} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
      <CartesianGrid strokeDasharray="3 3" opacity={0.15} vertical={false} />
      <XAxis dataKey="x" type="number" domain={['dataMin', 'dataMax']} fontSize={11} stroke="#64748b" tickLine={false} axisLine={false}/>
      <YAxis domain={[-3, 3]} fontSize={11} stroke="#64748b" tickLine={false} axisLine={false}/>
      <ReferenceLine y={0} stroke="#475569" strokeDasharray="3 3" opacity={0.5} />
      <RTooltip 
        contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px', color: '#f8fafc', fontSize: '12px' }}
      />
      <Area 
        type="stepAfter" 
        dataKey={(d) => d.xVal * d.hVal} 
        fill="#f59e0b" 
        stroke="none" 
        fillOpacity={0.3} 
        name="Overlap Area"
        isAnimationActive={false}
      />
      <Line type="stepAfter" dataKey="xVal" stroke="#3b82f6" strokeWidth={2} dot={false} isAnimationActive={false} name="x(k)" />
      <Line type="stepAfter" dataKey="hVal" stroke="#ef4444" strokeWidth={2} dot={false} isAnimationActive={false} name="h(n-k)" />
    </ComposedChart>
  </ResponsiveContainer>
);

const ConvolutionOutputChart = ({ data, currentN }) => (
  <ResponsiveContainer width="100%" height="90%">
    <ComposedChart data={data} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
      <CartesianGrid strokeDasharray="3 3" opacity={0.15} vertical={false} />
      <XAxis dataKey="x" type="number" domain={['dataMin', 'dataMax']} fontSize={11} stroke="#64748b" tickLine={false} axisLine={false}/>
      <YAxis domain={['auto', 'auto']} fontSize={11} stroke="#64748b" tickLine={false} axisLine={false}/>
      <ReferenceLine y={0} stroke="#475569" strokeDasharray="3 3" opacity={0.5} />

      <Area 
        type="monotone" 
        dataKey={(d) => d.x <= currentN ? d.y : null} 
        fill="#10b981" 
        stroke="#10b981" 
        strokeWidth={2}
        fillOpacity={0.2}
        isAnimationActive={false}
      />
      <Line 
        type="monotone" 
        dataKey="y" 
        stroke="#cbd5e1" 
        strokeWidth={1} 
        strokeDasharray="4 4" 
        dot={false}
        isAnimationActive={false}
      />
      <ReferenceLine x={currentN} stroke="#f59e0b" strokeWidth={2} />
    </ComposedChart>
  </ResponsiveContainer>
);
