import { AlgorithmType, SimulationConfig, SimulationResult, SimulationStep } from "../types";

// Helper to clone frames array
const cloneFrames = (frames: (number | null)[]) => [...frames];

export const runSimulation = (config: SimulationConfig): SimulationResult => {
  const { frameCount, referenceString, algorithm } = config;
  const steps: SimulationStep[] = [];
  
  let frames: (number | null)[] = Array(frameCount).fill(null);
  let pageFaults = 0;
  let hits = 0;

  // Metadata for algorithms
  const fifoQueue: number[] = []; // Stores indices of frames in order of arrival
  const lruMap: Map<number, number> = new Map(); // Page -> Last Access Index
  const lfuMap: Map<number, number> = new Map(); // Page -> Frequency
  
  // Clock Algorithm Specific
  let clockPointer = 0;
  const useBits: number[] = Array(frameCount).fill(0);

  for (let i = 0; i < referenceString.length; i++) {
    const page = referenceString[i];
    let isHit = false;
    let victimFrameIndex: number | null = null;
    let evictedPage: number | null = null;

    // Check for Hit
    const existingIndex = frames.indexOf(page);
    if (existingIndex !== -1) {
      isHit = true;
      hits++;
      // Update Metadata on Hit
      if (algorithm === AlgorithmType.LRU) {
        lruMap.set(page, i);
      } else if (algorithm === AlgorithmType.LFU) {
        lfuMap.set(page, (lfuMap.get(page) || 0) + 1);
      } else if (algorithm === AlgorithmType.CLOCK) {
        useBits[existingIndex] = 1;
      }
    } else {
      // Page Fault
      pageFaults++;
      
      // Find Empty Frame
      const emptyIndex = frames.indexOf(null);
      
      if (emptyIndex !== -1) {
        // Fill Empty Frame
        frames[emptyIndex] = page;
        if (algorithm === AlgorithmType.FIFO) fifoQueue.push(emptyIndex);
        if (algorithm === AlgorithmType.CLOCK) useBits[emptyIndex] = 1;
      } else {
        // Eviction Needed
        switch (algorithm) {
          case AlgorithmType.FIFO:
            victimFrameIndex = fifoQueue.shift()!;
            fifoQueue.push(victimFrameIndex); // Move to back (conceptually new entry)
            break;

          case AlgorithmType.LRU:
            let lruPage = -1;
            let minIndex = Infinity;
            // Scan currently loaded pages to find the one with smallest last access index
            frames.forEach((p, idx) => {
              if (p !== null) {
                const lastAccess = lruMap.get(p) ?? -1;
                if (lastAccess < minIndex) {
                  minIndex = lastAccess;
                  victimFrameIndex = idx;
                }
              }
            });
            break;

          case AlgorithmType.LFU:
            let minFreq = Infinity;
            let candidates: number[] = []; // Indices of frames
            
            frames.forEach((p, idx) => {
               if (p !== null) {
                 const freq = lfuMap.get(p) || 0;
                 if (freq < minFreq) {
                   minFreq = freq;
                   candidates = [idx];
                 } else if (freq === minFreq) {
                   candidates.push(idx);
                 }
               }
            });

            // Tie-breaking: usually FIFO or LRU. We'll use simple FIFO (first found) for simplicity,
            // or we could use LRU logic on the candidates. Let's use LRU tie-breaker.
            if (candidates.length > 1) {
               let lruMin = Infinity;
               candidates.forEach(idx => {
                 const p = frames[idx]!;
                 const lastAcc = lruMap.get(p) ?? 0;
                 if (lastAcc < lruMin) {
                   lruMin = lastAcc;
                   victimFrameIndex = idx;
                 }
               });
            } else {
              victimFrameIndex = candidates[0];
            }
            break;

          case AlgorithmType.OPT:
            let maxDist = -1;
            frames.forEach((p, idx) => {
              if (p !== null) {
                // Find next occurrence in future
                const futureSlice = referenceString.slice(i + 1);
                const nextIndex = futureSlice.indexOf(p);
                
                if (nextIndex === -1) {
                  // Will not be used again
                  victimFrameIndex = idx;
                  maxDist = Infinity; 
                } else if (maxDist !== Infinity) {
                   if (nextIndex > maxDist) {
                     maxDist = nextIndex;
                     victimFrameIndex = idx;
                   }
                }
              }
            });
            // If we found a page that is never used again, the loop might continue, 
            // but maxDist = Infinity ensures we pick one of those (first one found).
            // Re-scan to ensure we pick the first 'Infinity' candidate if multiple exist
            if (maxDist === Infinity) {
               for(let f=0; f<frames.length; f++) {
                  if (frames[f] !== null) {
                     const fSlice = referenceString.slice(i + 1);
                     if (fSlice.indexOf(frames[f]!) === -1) {
                        victimFrameIndex = f;
                        break;
                     }
                  }
               }
            }
            break;
            
          case AlgorithmType.CLOCK:
             while (true) {
               if (useBits[clockPointer] === 1) {
                 useBits[clockPointer] = 0;
                 clockPointer = (clockPointer + 1) % frameCount;
               } else {
                 victimFrameIndex = clockPointer;
                 clockPointer = (clockPointer + 1) % frameCount;
                 break;
               }
             }
             break;
        }

        if (victimFrameIndex !== null) {
          evictedPage = frames[victimFrameIndex];
          frames[victimFrameIndex] = page;
          if (algorithm === AlgorithmType.CLOCK) {
            useBits[victimFrameIndex] = 1;
          }
        }
      }

      // Initialize Metadata for New Page (Specific Logic)
      if (algorithm === AlgorithmType.LRU) lruMap.set(page, i);
      if (algorithm === AlgorithmType.LFU) lfuMap.set(page, 1);
    }
    
    steps.push({
      stepIndex: i,
      pageRequest: page,
      frames: cloneFrames(frames),
      isHit,
      victimFrameIndex,
      evictedPage,
      faultCount: pageFaults,
      hitCount: hits
    });
  }

  return {
    steps,
    totalFaults: pageFaults,
    totalHits: hits,
    hitRatio: hits / referenceString.length,
    faultRatio: pageFaults / referenceString.length
  };
};