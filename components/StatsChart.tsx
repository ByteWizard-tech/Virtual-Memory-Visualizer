import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';
import { SimulationStep } from '../types';

interface StatsChartProps {
  steps: SimulationStep[];
  currentIndex: number;
}

const StatsChart: React.FC<StatsChartProps> = ({ steps, currentIndex }) => {
  const currentData = steps.slice(0, currentIndex + 1);

  // Aggregate data for bar chart
  const currentStep = steps[currentIndex];
  const barData = currentStep ? [
    { name: 'Hits', value: currentStep.hitCount, fill: '#10b981' },
    { name: 'Faults', value: currentStep.faultCount, fill: '#ef4444' },
  ] : [];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-full">
      <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700">
        <h4 className="text-xs font-mono text-slate-400 mb-2">PAGE FAULTS OVER TIME</h4>
        <div className="h-40">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={currentData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="stepIndex" stroke="#94a3b8" fontSize={10} tick={false} />
              <YAxis stroke="#94a3b8" fontSize={10} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#1e293b', borderColor: '#475569', color: '#f1f5f9' }}
                itemStyle={{ color: '#ef4444' }}
              />
              <Area type="monotone" dataKey="faultCount" stroke="#ef4444" fill="#ef4444" fillOpacity={0.2} animationDuration={300} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700">
         <h4 className="text-xs font-mono text-slate-400 mb-2">HIT vs FAULT RATIO</h4>
         <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart layout="vertical" data={barData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
                    <XAxis type="number" stroke="#94a3b8" fontSize={10} />
                    <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={10} width={40}/>
                    <Tooltip cursor={{fill: 'transparent'}} contentStyle={{ backgroundColor: '#1e293b', borderColor: '#475569' }} />
                    <Bar dataKey="value" barSize={20} radius={[0, 4, 4, 0]} />
                </BarChart>
            </ResponsiveContainer>
         </div>
      </div>
    </div>
  );
};

export default StatsChart;