import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface MemoryGridProps {
  frames: (number | null)[];
  victimIndex: number | null;
  isHit: boolean;
  highlightIndex: number | null; // The frame index involved in current op
}

const MemoryGrid: React.FC<MemoryGridProps> = ({ frames, victimIndex, isHit, highlightIndex }) => {
  return (
    <div className="flex flex-col items-center">
      <h3 className="text-gray-400 text-sm font-mono mb-2 tracking-wider uppercase">Physical Memory (RAM)</h3>
      <div className="grid gap-4 p-6 bg-slate-800 rounded-xl border border-slate-700 shadow-2xl relative">
        {/* Memory Bus Lines Decoration */}
        <div className="absolute -left-6 top-1/2 w-6 h-1 bg-slate-700"></div>
        <div className="absolute -right-6 top-1/2 w-6 h-1 bg-slate-700"></div>

        {frames.map((page, index) => {
          const isVictim = index === victimIndex;
          const isActive = index === highlightIndex;
          
          let borderColor = 'border-slate-600';
          let bgColor = 'bg-slate-900';
          let textColor = 'text-slate-400';

          if (isActive) {
             if (isHit) {
               borderColor = 'border-emerald-500';
               bgColor = 'bg-emerald-900/30';
               textColor = 'text-emerald-400';
             } else if (isVictim) {
                borderColor = 'border-red-500';
                bgColor = 'bg-red-900/30';
                textColor = 'text-red-400';
             } else {
                // Just filling an empty slot
                borderColor = 'border-blue-500';
                bgColor = 'bg-blue-900/30';
                textColor = 'text-blue-400';
             }
          }

          return (
            <div key={index} className="flex items-center gap-3">
              <span className="text-xs text-slate-500 font-mono w-12 text-right">FRAME {index}</span>
              <div 
                className={`w-20 h-16 flex items-center justify-center border-2 rounded-lg transition-all duration-300 ${borderColor} ${bgColor} relative overflow-hidden`}
              >
                 <AnimatePresence mode='popLayout'>
                    {page !== null && (
                      <motion.span 
                        key={`${index}-${page}`}
                        initial={{ opacity: 0, scale: 0.5, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.5, y: -20 }}
                        className={`text-2xl font-bold font-mono ${textColor}`}
                      >
                        P{page}
                      </motion.span>
                    )}
                 </AnimatePresence>
                 
                 {/* Status Indicator Dot */}
                 {isActive && (
                    <motion.div 
                        layoutId="active-indicator"
                        className={`absolute top-1 right-1 w-2 h-2 rounded-full ${isHit ? 'bg-emerald-500' : 'bg-red-500'}`} 
                    />
                 )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex gap-4 text-xs font-mono text-slate-500">
         <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-emerald-500"></div> HIT</div>
         <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-red-500"></div> FAULT/REPLACE</div>
         <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-blue-500"></div> LOAD</div>
      </div>
    </div>
  );
};

export default MemoryGrid;