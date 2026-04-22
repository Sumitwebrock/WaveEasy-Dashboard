import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';

export const SignalChart = ({ data, color = "#3b82f6", title, height = 250, domain = ['auto', 'auto'], isDiscrete = false }) => {
  return (
    <div className="flex flex-col w-full h-full bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm transition-all">
      {title && <h3 className="text-sm font-semibold mb-3 text-slate-800 dark:text-slate-200">{title}</h3>}
      <div style={{ height }} className="w-full relative">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.15} vertical={false} />
            <XAxis 
              dataKey="x" 
              type="number"
              tickCount={8}
              domain={['dataMin', 'dataMax']}
              stroke="#64748b" 
              fontSize={11}
              tickFormatter={(val) => Math.round(val * 10) / 10}
              tickLine={false}
              axisLine={false}
            />
            <YAxis 
              domain={domain}
              stroke="#64748b" 
              fontSize={11}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip 
              contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px', color: '#f8fafc', fontSize: '12px' }}
              itemStyle={{ color: '#f8fafc' }}
              labelStyle={{ color: '#94a3b8', marginBottom: '4px' }}
              formatter={(value, name, props) => [value.toFixed(2), 'Amplitude']}
              labelFormatter={(label) => `Time: ${label}`}
              animationDuration={150}
            />
            <ReferenceLine y={0} stroke="#475569" strokeDasharray="3 3" opacity={0.5} />
            <ReferenceLine x={0} stroke="#475569" strokeDasharray="3 3" opacity={0.5} />
            <Line 
              type={isDiscrete ? "stepAfter" : "monotone"}
              dataKey="y" 
              stroke={color} 
              strokeWidth={2} 
              dot={isDiscrete ? { r: 3, fill: color, strokeWidth: 0 } : false}
              activeDot={{ r: 5, strokeWidth: 0 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
