import { GoogleGenAI, Type, Chat } from "@google/genai";
import { TraceRequest, SimulationResult, AlgorithmType, StabilityAnalysis } from "../types";

// Safety check for API Key
const apiKey = process.env.API_KEY || ''; 
// In a real scenario, we handle missing keys. Here we assume it exists or fail gracefully.

const ai = new GoogleGenAI({ apiKey });

export const generateTraceWithGemini = async (req: TraceRequest): Promise<number[]> => {
  if (!apiKey) {
    throw new Error("API Key not configured.");
  }

  const model = 'gemini-3-flash-preview';
  
  const prompt = `
    Generate a memory reference string (array of integers) representing the page accesses for a computer program.
    
    Scenario Description: "${req.description}"
    Total Length of Trace: ${req.length}
    Maximum Page ID: ${req.range}
    
    The trace should realistically mimic locality of reference, loops, or sequential access depending on the description.
    Return ONLY the JSON array of numbers.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.INTEGER }
        }
      }
    });

    const text = response.text;
    if (!text) return [];
    
    const data = JSON.parse(text);
    return Array.isArray(data) ? data.slice(0, req.length) : [];
  } catch (error) {
    console.error("Gemini Trace Gen Error:", error);
    // Fallback or rethrow
    return [];
  }
};

export const analyzeSimulationWithGemini = async (
  results: Record<AlgorithmType, SimulationResult>,
  traceDesc: string
): Promise<string> => {
    if (!apiKey) return "API Key missing. Cannot generate analysis.";

    const summary = Object.entries(results).map(([algo, res]) => {
      return `Algorithm: ${algo} | Faults: ${res.totalFaults} | Hits: ${res.totalHits} | Hit Ratio: ${(res.hitRatio * 100).toFixed(1)}%`;
    }).join('\n');

    const prompt = `
      Act as an Operating Systems Professor. Analyze the following Page Replacement Algorithm simulation results for a student project.
      
      Trace Scenario Description: "${traceDesc}"
      
      Simulation Data:
      ${summary}
      
      Please provide a report with the following structure:
      
      1. **Performance Comparison Table**: A Markdown table comparing Algorithm, Total Faults, Total Hits, and Fault Rate (%) side-by-side.
      2. **Winner Analysis**: Explain which algorithm performed best (excluding OPT, as it is theoretical) and why it suits this specific trace pattern (e.g., locality, sequential).
      3. **Poor Performer Analysis**: Explain why the worst performer failed.
      4. **Anomaly Check**: Briefly mention if the results suggest any anomalies (like Belady's Anomaly for FIFO) or if the results are expected.
      
      Keep the tone educational and encouraging. The response must be in Markdown.
    `;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: prompt,
      });
      return response.text || "No analysis generated.";
    } catch (e) {
      console.error(e);
      return "Failed to generate analysis.";
    }
};

export const predictStability = async (
  referenceString: number[],
  frameCount: number
): Promise<StabilityAnalysis> => {
  if (!apiKey) throw new Error("API Key missing");

  const prompt = `
    Analyze this Memory Reference String for potential "Thrashing" (System Crash/Hang risk).
    
    Reference String: [${referenceString.join(', ')}]
    Available Physical Frames (RAM): ${frameCount}
    
    Logic to apply:
    1. Estimate the 'Working Set' size (number of unique pages accessed frequently in a window).
    2. If Working Set > Available Frames, risk is HIGH (Thrashing likely).
    3. If Working Set <= Available Frames, risk is LOW.
    
    Return JSON format:
    {
      "riskScore": (integer 0-100),
      "status": ("STABLE", "WARNING", or "CRITICAL"),
      "explanation": "Short reasoning (max 15 words)"
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            riskScore: { type: Type.INTEGER },
            status: { type: Type.STRING, enum: ["STABLE", "WARNING", "CRITICAL"] },
            explanation: { type: Type.STRING }
          }
        }
      }
    });
    
    const text = response.text;
    if (!text) throw new Error("No response");
    return JSON.parse(text) as StabilityAnalysis;
  } catch (e) {
    console.error("Stability Check Failed", e);
    return { riskScore: 0, status: 'STABLE', explanation: "Analysis failed." };
  }
};

export const getChatSession = (): Chat => {
  if (!apiKey) throw new Error("API Key missing");
  
  return ai.chats.create({
    model: 'gemini-3-flash-preview',
    config: {
      systemInstruction: "You are an expert Operating Systems Tutor specializing in Memory Management. You are embedded in a 'Virtual Memory Visualizer' app. You will receive context about the current simulation state (frames, page requests, algorithm) hidden in the user's message. Use this context to answer specific questions about why a page was evicted, how the algorithm works, or general OS concepts. Keep answers concise (under 80 words) unless asked to elaborate. Be encouraging and technical.",
    }
  });
};