import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Play, Pause, RotateCcw, Cpu, Brain, Activity, Settings2, BarChart3, ChevronRight, TriangleAlert } from 'lucide-react';
import { AlgorithmType, SimulationStep, SimulationResult, StabilityAnalysis } from './types';
import { runSimulation } from './services/simulationService';
import { generateTraceWithGemini, analyzeSimulationWithGemini, predictStability } from './services/geminiService';
import { DEFAULT_FRAME_COUNT, SAMPLE_TRACES, ALGORITHM_DESCRIPTIONS, DEFAULT_TRACE_LENGTH } from './constants';
import MemoryGrid from './components/MemoryGrid';
import TraceTape from './components/TraceTape';
import StatsChart from './components/StatsChart';
import StabilityMonitor from './components/StabilityMonitor';
import ChatAssistant from './components/ChatAssistant';

const App: React.FC = () => {
  // State: Configuration
  const [frameCount, setFrameCount] = useState(DEFAULT_FRAME_COUNT);
  const [algorithm, setAlgorithm] = useState<AlgorithmType>(AlgorithmType.FIFO);
  const [referenceString, setReferenceString] = useState<number[]>(SAMPLE_TRACES.LOCALITY);
  const [customPrompt, setCustomPrompt] = useState("");
  
  // State: Simulation Status
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1000);
  
  // State: AI Features
  const [isGeneratingTrace, setIsGeneratingTrace] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  
  // State: Stability Prediction
  const [stabilityData, setStabilityData] = useState<StabilityAnalysis | null>(null);
  const [isPredictingStability, setIsPredictingStability] = useState(false);

  // Initialize simulation on config change
  useEffect(() => {
    const res = runSimulation({
      frameCount,
      referenceString,
      algorithm
    });
    setResult(res);
    setCurrentStepIndex(0);
    setIsPlaying(false);
    // Reset stability analysis when trace changes
    setStabilityData(null); 
  }, [frameCount, referenceString, algorithm]);

  // Timer for auto-play
  useEffect(() => {
    // FIX: Use ReturnType<typeof setTimeout> instead of NodeJS.Timeout to avoid namespace error
    let timer: ReturnType<typeof setTimeout>;
    if (isPlaying && result && currentStepIndex < result.steps.length - 1) {
      timer = setTimeout(() => {
        setCurrentStepIndex(prev => prev + 1);
      }, speed);
    } else if (currentStepIndex >= (result?.steps.length || 0) - 1) {
      setIsPlaying(false);
    }
    return () => clearTimeout(timer);
  }, [isPlaying, currentStepIndex, result, speed]);

  const handleGenerateTrace = async () => {
    if (!process.env.API_KEY) {
      alert("Please configure API_KEY in environment variables.");
      return;
    }
    
    setIsGeneratingTrace(true);
    const desc = customPrompt || "A standard matrix multiplication process";
    const newTrace = await generateTraceWithGemini({
      description: desc,
      length: 20,
      range: 10
    });
    
    if (newTrace.length > 0) {
      setReferenceString(newTrace);
    }
    setIsGeneratingTrace(false);
  };

  const handleGenerateAnalysis = async () => {
    if (!process.env.API_KEY) {
       alert("Please configure API_KEY in environment variables.");
       return;
    }

    setIsAnalyzing(true);
    // Run all algos to compare, including CLOCK
    const results: Record<AlgorithmType, SimulationResult> = {
      [AlgorithmType.FIFO]: runSimulation({ frameCount, referenceString, algorithm: AlgorithmType.FIFO }),
      [AlgorithmType.LRU]: runSimulation({ frameCount, referenceString, algorithm: AlgorithmType.LRU }),
      [AlgorithmType.LFU]: runSimulation({ frameCount, referenceString, algorithm: AlgorithmType.LFU }),
      [AlgorithmType.OPT]: runSimulation({ frameCount, referenceString, algorithm: AlgorithmType.OPT }),
      [AlgorithmType.CLOCK]: runSimulation({ frameCount, referenceString, algorithm: AlgorithmType.CLOCK }),
    };
    
    const analysis = await analyzeSimulationWithGemini(results, customPrompt || "Standard Trace");
    setAiAnalysis(analysis);
    setIsAnalyzing(false);
  };
  
  const handleStabilityCheck = async () => {
    if (!process.env.API_KEY) {
       alert("Please configure API_KEY in environment variables.");
       return;
    }
    setIsPredictingStability(true);
    const analysis = await predictStability(referenceString, frameCount);
    setStabilityData(analysis);
    setIsPredictingStability(false);
  };

  const currentStep = result ? result.steps[currentStepIndex] : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-200 font-sans selection:bg-cyan-500/30 relative">
      {/* Header */}
      <header className="bg-slate-900 border-b border-slate-800 p-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
             <div className="p-2 bg-cyan-500/10 rounded-lg border border-cyan-500/30">
                <Cpu className="text-cyan-400 w-6 h-6" />
             </div>
             <div>
               <h1 className="text-xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
                 OS-MemViz
               </h1>
               <p className="text-xs text-slate-500 font-mono">Virtual Memory Simulator</p>
             </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-xs px-2 py-1 rounded bg-slate-800 border border-slate-700 text-slate-400 font-mono">
              UNIT-IV: Demand Paging
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full p-4 gap-6 grid grid-cols-1 lg:grid-cols-12">
        
        {/* Left Column: Controls & Config (3 cols) */}
        <section className="lg:col-span-3 space-y-6">
          
          {/* Algorithm Config */}
          <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 shadow-sm">
            <div className="flex items-center gap-2 mb-4 text-cyan-400">
              <Settings2 size={18} />
              <h2 className="font-semibold text-sm uppercase tracking-wide">Configuration</h2>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-mono text-slate-500 mb-1">ALGORITHM</label>
                <select 
                  value={algorithm}
                  onChange={(e) => setAlgorithm(e.target.value as AlgorithmType)}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm focus:border-cyan-500 outline-none transition-colors"
                >
                  {Object.values(AlgorithmType).map(algo => (
                    <option key={algo} value={algo}>{algo}</option>
                  ))}
                </select>
                <p className="mt-2 text-[10px] text-slate-500 leading-tight">
                  {ALGORITHM_DESCRIPTIONS[algorithm]}
                </p>
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-500 mb-1">FRAMES (RAM SIZE): {frameCount}</label>
                <input 
                  type="range" min="3" max="8" 
                  value={frameCount} 
                  onChange={(e) => setFrameCount(Number(e.target.value))}
                  className="w-full accent-cyan-500 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                />
              </div>

               <div>
                <label className="block text-xs font-mono text-slate-500 mb-1">SPEED: {speed}ms</label>
                <input 
                  type="range" min="100" max="2000" step="100"
                  value={speed} 
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="w-full accent-cyan-500 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                  style={{ direction: 'rtl' }} // Invert visual so left is fast? No, standard is left=low val.
                />
              </div>
            </div>
          </div>

          {/* Trace Generation */}
          <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 shadow-sm relative overflow-hidden">
             <div className="absolute top-0 right-0 p-2 opacity-10">
                <Brain size={60} />
             </div>
             <div className="flex items-center gap-2 mb-4 text-purple-400 relative z-10">
                <Activity size={18} />
                <h2 className="font-semibold text-sm uppercase tracking-wide">Trace Generator</h2>
             </div>

             <div className="space-y-3 relative z-10">
                <textarea 
                   value={customPrompt}
                   onChange={(e) => setCustomPrompt(e.target.value)}
                   placeholder="e.g. 'Code for matrix multiplication', 'Recursive Fibonacci', 'Database sequential scan'"
                   className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-xs h-20 resize-none focus:border-purple-500 outline-none"
                />
                <button 
                  onClick={handleGenerateTrace}
                  disabled={isGeneratingTrace}
                  className="w-full py-2 bg-purple-600 hover:bg-purple-500 text-white rounded text-xs font-bold transition-all flex items-center justify-center gap-2"
                >
                  {isGeneratingTrace ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/> : <Brain size={14}/>}
                  GENERATE REALISTIC TRACE
                </button>
             </div>
          </div>

          {/* Pre-set Traces */}
          <div className="grid grid-cols-3 gap-2">
             {Object.entries(SAMPLE_TRACES).map(([name, trace]) => (
               <button
                 key={name}
                 onClick={() => { setReferenceString(trace); setIsPlaying(false); setCurrentStepIndex(0); }}
                 className="px-2 py-1 text-[10px] bg-slate-800 border border-slate-700 hover:border-cyan-500/50 rounded text-slate-400 hover:text-cyan-400 transition-colors"
               >
                 {name}
               </button>
             ))}
          </div>

        </section>

        {/* Center: Visualization (6 cols) */}
        <section className="lg:col-span-6 flex flex-col gap-6">
          
          {/* Controls */}
          <div className="bg-slate-900 p-2 rounded-lg border border-slate-800 flex justify-center gap-4">
             <button onClick={() => setCurrentStepIndex(0)} className="p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors">
               <RotateCcw size={20}/>
             </button>
             <button 
                onClick={() => setIsPlaying(!isPlaying)}
                className={`p-3 rounded-full transition-all shadow-lg ${isPlaying ? 'bg-amber-500 hover:bg-amber-400 text-slate-900' : 'bg-emerald-500 hover:bg-emerald-400 text-slate-900'}`}
             >
                {isPlaying ? <Pause fill="currentColor" size={24} /> : <Play fill="currentColor" size={24} className="ml-1"/>}
             </button>
          </div>

          {/* Tape Visualization */}
          <div className="rounded-xl border border-slate-800 overflow-hidden shadow-2xl bg-black">
             <TraceTape referenceString={referenceString} currentIndex={currentStepIndex} />
          </div>

          {/* Memory Grid */}
          <div className="flex-1 flex justify-center items-center bg-slate-900/50 rounded-xl border border-slate-800/50 backdrop-blur-sm p-8">
             {currentStep && (
               <MemoryGrid 
                  frames={currentStep.frames} 
                  victimIndex={currentStep.victimFrameIndex}
                  isHit={currentStep.isHit}
                  highlightIndex={currentStep.isHit ? currentStep.frames.indexOf(currentStep.pageRequest) : (currentStep.victimFrameIndex !== null ? currentStep.victimFrameIndex : currentStep.frames.indexOf(currentStep.pageRequest))}
               />
             )}
          </div>
          
        </section>

        {/* Right: Stats & Analysis (3 cols) */}
        <section className="lg:col-span-3 space-y-6 flex flex-col">
            
            {/* Live Stats Panel */}
            <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 shadow-sm">
                <div className="flex items-center gap-2 mb-4 text-emerald-400">
                    <BarChart3 size={18} />
                    <h2 className="font-semibold text-sm uppercase tracking-wide">Live Metrics</h2>
                </div>
                {currentStep && (
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-slate-800 p-3 rounded border border-slate-700">
                            <div className="text-[10px] text-slate-500 font-mono">FAULTS</div>
                            <div className="text-2xl font-bold text-red-400">{currentStep.faultCount}</div>
                        </div>
                        <div className="bg-slate-800 p-3 rounded border border-slate-700">
                            <div className="text-[10px] text-slate-500 font-mono">HITS</div>
                            <div className="text-2xl font-bold text-emerald-400">{currentStep.hitCount}</div>
                        </div>
                        <div className="col-span-2 bg-slate-800 p-3 rounded border border-slate-700">
                           <div className="flex justify-between text-[10px] text-slate-500 font-mono mb-1">
                              <span>FAULT RATE</span>
                              <span>{((currentStep.faultCount / (currentStep.stepIndex + 1)) * 100).toFixed(1)}%</span>
                           </div>
                           <div className="w-full bg-slate-700 h-1.5 rounded-full overflow-hidden">
                              <div 
                                className="bg-red-500 h-full transition-all duration-300"
                                style={{ width: `${(currentStep.faultCount / (currentStep.stepIndex + 1)) * 100}%`}}
                              ></div>
                           </div>
                        </div>
                    </div>
                )}
            </div>
            
            {/* Stability Monitor */}
            <StabilityMonitor 
              analysis={stabilityData} 
              isLoading={isPredictingStability} 
              onAnalyze={handleStabilityCheck} 
            />

            {/* Charts Area */}
            <div className="flex-1 min-h-[200px]">
                 {result && <StatsChart steps={result.steps} currentIndex={currentStepIndex} />}
            </div>

            {/* AI Analysis Button */}
            <button 
                onClick={handleGenerateAnalysis}
                disabled={isAnalyzing}
                className="w-full py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white rounded-xl font-bold shadow-lg transition-all flex items-center justify-center gap-2 border border-white/10"
            >
                {isAnalyzing ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/> : <Brain size={16} />}
                GENERATE PROFESSOR'S REPORT
            </button>
            
        </section>

      </main>
      
      {/* Floating Chat Assistant */}
      <ChatAssistant 
        algorithm={algorithm}
        currentStep={currentStep}
        referenceString={referenceString}
        frameCount={frameCount}
      />

      {/* Analysis Modal/Overlay */}
      {aiAnalysis && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
           <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full max-h-[80vh] flex flex-col shadow-2xl">
              <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-950/50 rounded-t-2xl">
                 <div className="flex items-center gap-3">
                    <div className="p-2 bg-purple-500/10 rounded-lg">
                        <Brain className="text-purple-400" size={24}/>
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-slate-200">Simulation Analysis Report</h3>
                        <p className="text-xs text-slate-500">Generated by Gemini Pro</p>
                    </div>
                 </div>
                 <button onClick={() => setAiAnalysis(null)} className="text-slate-400 hover:text-white">✕</button>
              </div>
              <div className="p-6 overflow-y-auto prose prose-invert prose-sm max-w-none text-slate-300">
                  {/* Rudimentary Markdown rendering */}
                  {aiAnalysis.split('\n').map((line, i) => {
                      if (line.trim().startsWith('|')) {
                          return <pre key={i} className="whitespace-pre-wrap font-mono text-xs bg-slate-800 p-2 rounded">{line}</pre>;
                      }
                      return (
                        <p key={i} className={line.startsWith('#') ? 'font-bold text-lg text-cyan-400 mt-4' : 'mb-2'}>
                          {line.replace(/#/g, '')}
                        </p>
                      );
                  })}
              </div>
              <div className="p-4 border-t border-slate-800 flex justify-end">
                  <button onClick={() => setAiAnalysis(null)} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded text-sm text-slate-300">Close Report</button>
              </div>
           </div>
        </div>
      )}

      {/* Step Info Footer */}
      <footer className="bg-slate-950 border-t border-slate-900 p-2 text-center">
          <p className="text-[10px] text-slate-600 font-mono">
             STEP {currentStepIndex + 1} OF {referenceString.length} | PAGE {currentStep?.pageRequest} REQUESTED | {currentStep?.isHit ? 'PAGE HIT' : 'PAGE FAULT'}
          </p>
      </footer>
    </div>
  );
};

export default App;