import React from 'react';
import { Activity, AlertTriangle, CheckCircle, Zap } from 'lucide-react';
import { StabilityAnalysis } from '../types';

interface StabilityMonitorProps {
  analysis: StabilityAnalysis | null;
  isLoading: boolean;
  onAnalyze: () => void;
}

const StabilityMonitor: React.FC<StabilityMonitorProps> = ({ analysis, isLoading, onAnalyze }) => {
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'CRITICAL': return 'text-red-500';
      case 'WARNING': return 'text-amber-500';
      case 'STABLE': return 'text-emerald-500';
      default: return 'text-slate-500';
    }
  };

  const getBarColor = (score: number) => {
    if (score > 70) return 'bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.6)]';
    if (score > 30) return 'bg-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.6)]';
    return 'bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.6)]';
  };

  return (
    <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 shadow-sm relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-2 opacity-5 group-hover:opacity-10 transition-opacity">
            <Zap size={80} />
        </div>
        
        <div className="flex items-center justify-between mb-4 relative z-10">
            <div className="flex items-center gap-2 text-rose-400">
                <Activity size={18} />
                <h2 className="font-semibold text-sm uppercase tracking-wide">Stability Forecast</h2>
            </div>
            {!analysis && !isLoading && (
                 <button 
                    onClick={onAnalyze}
                    className="text-[10px] px-2 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded transition-colors"
                 >
                    PREDICT CRASH RISK
                 </button>
            )}
        </div>

        <div className="relative z-10 min-h-[80px] flex flex-col justify-center">
            {isLoading ? (
                <div className="flex flex-col items-center gap-2 text-slate-500 animate-pulse">
                    <Activity size={24} className="animate-spin" />
                    <span className="text-xs font-mono">CALCULATING WORKING SET...</span>
                </div>
            ) : analysis ? (
                <div className="space-y-3">
                    <div className="flex justify-between items-end">
                        <span className={`text-2xl font-black font-mono tracking-tighter ${getStatusColor(analysis.status)}`}>
                            {analysis.status}
                        </span>
                        <span className="text-xs font-mono text-slate-400">{analysis.riskScore}% THRASH PROBABILITY</span>
                    </div>
                    
                    {/* Progress Bar */}
                    <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div 
                            className={`h-full transition-all duration-1000 ease-out ${getBarColor(analysis.riskScore)}`}
                            style={{ width: `${analysis.riskScore}%` }}
                        ></div>
                    </div>

                    <div className="flex items-start gap-2 mt-2 p-2 bg-slate-950/50 rounded border border-slate-800/50">
                        {analysis.status === 'CRITICAL' ? <AlertTriangle size={14} className="text-red-500 mt-0.5 shrink-0"/> : <CheckCircle size={14} className="text-emerald-500 mt-0.5 shrink-0"/>}
                        <p className="text-[10px] text-slate-400 leading-tight">
                            AI Analysis: "{analysis.explanation}"
                        </p>
                    </div>
                </div>
            ) : (
                <div className="text-center">
                     <p className="text-xs text-slate-600 mb-2">Check if current memory frames are sufficient to prevent thrashing.</p>
                </div>
            )}
        </div>
    </div>
  );
};

export default StabilityMonitor;