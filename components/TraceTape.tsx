import React, { useRef, useEffect } from 'react';

interface TraceTapeProps {
  referenceString: number[];
  currentIndex: number;
}

const TraceTape: React.FC<TraceTapeProps> = ({ referenceString, currentIndex }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to keep current index centered
  useEffect(() => {
    if (scrollRef.current) {
        const itemWidth = 48; // w-12 is 3rem = 48px
        const gap = 8; // gap-2 is 0.5rem = 8px
        const centerOffset = scrollRef.current.clientWidth / 2 - itemWidth / 2;
        const scrollPos = (currentIndex * (itemWidth + gap)) - centerOffset;
        
        scrollRef.current.scrollTo({
            left: scrollPos,
            behavior: 'smooth'
        });
    }
  }, [currentIndex]);

  return (
    <div className="w-full bg-slate-900 p-4 border-y border-slate-700 relative overflow-hidden">
        {/* Center Marker */}
        <div className="absolute left-1/2 top-0 bottom-0 w-14 -ml-7 border-x-2 border-cyan-500/50 bg-cyan-500/5 z-10 pointer-events-none flex flex-col justify-between py-1">
             <div className="w-full h-2 bg-cyan-500/50"></div>
             <div className="w-full h-2 bg-cyan-500/50"></div>
        </div>

        <div 
            ref={scrollRef}
            className="flex gap-2 overflow-x-auto no-scrollbar py-4 px-[50%]" // Large padding to allow scrolling end-to-end
            style={{ scrollbarWidth: 'none' }}
        >
            {referenceString.map((page, idx) => {
                const isPast = idx < currentIndex;
                const isCurrent = idx === currentIndex;
                
                return (
                    <div 
                        key={idx}
                        className={`
                            flex-shrink-0 w-12 h-12 flex items-center justify-center rounded border-2 font-mono font-bold transition-all duration-300
                            ${isCurrent ? 'border-cyan-400 bg-cyan-900/40 text-cyan-100 scale-110 shadow-[0_0_15px_rgba(34,211,238,0.5)]' : ''}
                            ${isPast ? 'border-slate-700 bg-slate-800 text-slate-600 opacity-50' : 'border-slate-600 bg-slate-800 text-slate-300'}
                        `}
                    >
                        {page}
                    </div>
                );
            })}
        </div>
        <div className="absolute top-1 left-2 text-[10px] text-cyan-500 font-mono tracking-widest uppercase">CPU Request Bus</div>
    </div>
  );
};

export default TraceTape;