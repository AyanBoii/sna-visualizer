import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, RefreshCw, StepForward, Info, Shuffle } from 'lucide-react';

/**
 * A simplified Graph Partitioning Visualizer based on Kernighan-Lin concepts.
 * * Core Logic:
 * 1. Generate a random graph.
 * 2. Randomly assign nodes to Partition A or Partition B.
 * 3. Calculate "Cut Cost" (edges between A and B).
 * 4. Iteratively swap nodes that result in the highest reduction of Cut Cost (Gain).
 */

const GraphPartitioningApp = () => {
  // --- State ---
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [partitionA, setPartitionA] = useState(new Set());
  const [partitionB, setPartitionB] = useState(new Set());
  const [cutCost, setCutCost] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [log, setLog] = useState(["Ready to start."]);
  
  // Canvas refs
  const canvasRef = useRef(null);
  const requestRef = useRef(null);
  // Ref to hold the latest version of the swap function
  const solverRef = useRef(null);

  // --- Constants ---
  const NODE_COUNT = 20;
  const EDGE_PROBABILITY = 0.25;
  const CANVAS_WIDTH = 800;
  const CANVAS_HEIGHT = 500;
  const RADIUS = 12;

  // --- Initialization ---

  const generateGraph = useCallback(() => {
    const newNodes = [];
    const newEdges = [];
    const pA = new Set();
    const pB = new Set();

    // 1. Create Nodes
    for (let i = 0; i < NODE_COUNT; i++) {
      newNodes.push({
        id: i,
        x: Math.random() * (CANVAS_WIDTH - 100) + 50,
        y: Math.random() * (CANVAS_HEIGHT - 100) + 50,
        vx: 0,
        vy: 0,
      });
      // Random initial partition
      if (Math.random() > 0.5) pA.add(i);
      else pB.add(i);
    }

    // Ensure partitions aren't empty (edge case)
    if (pA.size === 0) pA.add(0);
    if (pB.size === 0) pB.add(0);

    // 2. Create Edges (Random G(n,p))
    for (let i = 0; i < NODE_COUNT; i++) {
      for (let j = i + 1; j < NODE_COUNT; j++) {
        if (Math.random() < EDGE_PROBABILITY) {
          newEdges.push({ source: i, target: j });
        }
      }
    }

    setNodes(newNodes);
    setEdges(newEdges);
    setPartitionA(pA);
    setPartitionB(pB);
    setIsRunning(false);
    setLog(["Graph generated. Initial partitions assigned randomly."]);
  }, []);

  // Calculate Cut Cost on any partition change
  useEffect(() => {
    if (nodes.length === 0) return;
    
    let cost = 0;
    edges.forEach(edge => {
      const sourceInA = partitionA.has(edge.source);
      const targetInA = partitionA.has(edge.target);
      // If one is in A and the other is NOT in A (meaning it's in B), it's a cut edge
      if (sourceInA !== targetInA) {
        cost++;
      }
    });
    setCutCost(cost);
  }, [partitionA, partitionB, edges, nodes]);

  // Initial Load
  useEffect(() => {
    generateGraph();
  }, [generateGraph]);


  // --- Algorithm Logic (Kernighan-Lin Step) ---

  const performSwapStep = () => {
    // simplified KL-style greedy swap for visualization
    let bestGain = -Infinity;
    let bestMove = null; // { type: 'move', nodeId: x, to: 'A'/'B' }
    
    nodes.forEach(node => {
      const id = node.id;
      const isContainerA = partitionA.has(id);
      
      let internalEdges = 0;
      let externalEdges = 0;

      // Find connected edges
      edges.forEach(e => {
        if (e.source === id || e.target === id) {
          const neighborId = e.source === id ? e.target : e.source;
          const neighborInA = partitionA.has(neighborId);
          
          if (isContainerA === neighborInA) {
            internalEdges++;
          } else {
            externalEdges++;
          }
        }
      });

      const gain = externalEdges - internalEdges;

      if (gain > bestGain) {
        bestGain = gain;
        bestMove = { nodeId: id, to: isContainerA ? 'B' : 'A' };
      }
    });

    if (bestGain > 0 && bestMove) {
      const newPA = new Set(partitionA);
      const newPB = new Set(partitionB);

      if (bestMove.to === 'A') {
        newPB.delete(bestMove.nodeId);
        newPA.add(bestMove.nodeId);
        // Reduced log slice to 2 to keep it cleaner
        setLog(prev => [`Moved Node ${bestMove.nodeId} to Group A (Cut reduced by ${bestGain})`, ...prev.slice(0, 2)]);
      } else {
        newPA.delete(bestMove.nodeId);
        newPB.add(bestMove.nodeId);
        // Reduced log slice to 2 to keep it cleaner
        setLog(prev => [`Moved Node ${bestMove.nodeId} to Group B (Cut reduced by ${bestGain})`, ...prev.slice(0, 2)]);
      }

      setPartitionA(newPA);
      setPartitionB(newPB);
      return true; // improvement made
    } else {
      setLog(prev => ["Local minimum reached. No single node move reduces the cut.", ...prev.slice(0, 2)]);
      setIsRunning(false);
      return false; // no improvement
    }
  };

  // Always keep the ref updated with the latest function closure
  // This allows the interval to run without being reset by renders
  useEffect(() => {
    solverRef.current = performSwapStep;
  });

  // Auto-runner
  useEffect(() => {
    if (!isRunning) return;

    const tick = () => {
      if (solverRef.current) {
        const improved = solverRef.current();
        if (!improved) setIsRunning(false);
      }
    };

    // Run every 800ms
    const intervalId = setInterval(tick, 800);
    
    return () => clearInterval(intervalId);
  }, [isRunning]); // Only restart interval if start/stop is clicked


  // --- Physics / Rendering Loop ---
  
  const updatePhysics = useCallback(() => {
    setNodes(prevNodes => {
      const nextNodes = prevNodes.map(n => ({ ...n }));
      
      // Forces
      const k = 0.05; // repulsion
      const spring = 0.005; // attraction
      const centerForce = 0.002; // gravity to center

      // 1. Repulsion (Coulomb)
      for (let i = 0; i < nextNodes.length; i++) {
        for (let j = i + 1; j < nextNodes.length; j++) {
          const dx = nextNodes[i].x - nextNodes[j].x;
          const dy = nextNodes[i].y - nextNodes[j].y;
          const distSq = dx * dx + dy * dy;
          const dist = Math.sqrt(distSq) || 1;
          
          if (dist < 200) {
             const force = (k * 2000) / distSq;
             const fx = (dx / dist) * force;
             const fy = (dy / dist) * force;

             nextNodes[i].vx += fx;
             nextNodes[i].vy += fy;
             nextNodes[j].vx -= fx;
             nextNodes[j].vy -= fy;
          }
        }
      }

      // 2. Attraction (Spring)
      edges.forEach(e => {
        const u = nextNodes[e.source];
        const v = nextNodes[e.target];
        if (!u || !v) return;

        const dx = v.x - u.x;
        const dy = v.y - u.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        
        const force = (dist - 100) * spring;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;

        u.vx += fx;
        u.vy += fy;
        v.vx -= fx;
        v.vy -= fy;
      });

      // 3. Group Gravity (Pull A left, Pull B right) - To help visual separation
      nextNodes.forEach(n => {
        const inA = partitionA.has(n.id);
        const targetX = inA ? CANVAS_WIDTH * 0.25 : CANVAS_WIDTH * 0.75;
        const targetY = CANVAS_HEIGHT / 2;

        n.vx += (targetX - n.x) * centerForce * 2; // Stronger pull to group center
        n.vy += (targetY - n.y) * centerForce;

        // Damping
        n.vx *= 0.90;
        n.vy *= 0.90;

        // Update Position
        n.x += n.vx;
        n.y += n.vy;

        // Boundaries
        n.x = Math.max(RADIUS, Math.min(CANVAS_WIDTH - RADIUS, n.x));
        n.y = Math.max(RADIUS, Math.min(CANVAS_HEIGHT - RADIUS, n.y));
      });

      return nextNodes;
    });
  }, [edges, partitionA]); // Re-create loop if partition changes (to update group gravity)

  // Animation Loop
  useEffect(() => {
    const animate = () => {
      updatePhysics();
      requestRef.current = requestAnimationFrame(animate);
    };
    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, [updatePhysics]);


  // --- Canvas Rendering ---

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    // Clear
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw Partition Zones (Background)
    ctx.fillStyle = '#f0f9ff'; // Light Blue B
    ctx.fillRect(CANVAS_WIDTH/2, 0, CANVAS_WIDTH/2, CANVAS_HEIGHT);
    ctx.fillStyle = '#fff0f0'; // Light Red A
    ctx.fillRect(0, 0, CANVAS_WIDTH/2, CANVAS_HEIGHT);
    
    // Separator Line
    ctx.strokeStyle = '#cbd5e1';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(CANVAS_WIDTH/2, 0);
    ctx.lineTo(CANVAS_WIDTH/2, CANVAS_HEIGHT);
    ctx.stroke();
    ctx.setLineDash([]);

    // Labels
    ctx.font = 'bold 24px sans-serif';
    ctx.fillStyle = '#ef4444';
    // Changed X position from 20 to 60 to avoid clipping
    ctx.fillText("Group A", 60, 40);
    ctx.fillStyle = '#3b82f6';
    // Changed X position from 120 to 160 to match
    ctx.fillText("Group B", CANVAS_WIDTH - 160, 40);

    // Draw Edges
    edges.forEach(e => {
      const u = nodes[e.source];
      const v = nodes[e.target];
      if (!u || !v) return;

      const inA_u = partitionA.has(e.source);
      const inA_v = partitionA.has(e.target);
      
      const isCutEdge = inA_u !== inA_v;

      ctx.beginPath();
      ctx.moveTo(u.x, u.y);
      ctx.lineTo(v.x, v.y);
      
      if (isCutEdge) {
        ctx.strokeStyle = '#ef4444'; // Red for cut
        ctx.lineWidth = 2;
      } else {
        ctx.strokeStyle = '#94a3b8'; // Gray for internal
        ctx.lineWidth = 1;
      }
      ctx.stroke();
    });

    // Draw Nodes
    nodes.forEach(n => {
      const inA = partitionA.has(n.id);
      
      ctx.beginPath();
      ctx.arc(n.x, n.y, RADIUS, 0, 2 * Math.PI);
      ctx.fillStyle = inA ? '#fee2e2' : '#dbeafe'; // Light red or light blue fill
      ctx.fill();
      ctx.strokeStyle = inA ? '#dc2626' : '#2563eb'; // Darker border
      ctx.lineWidth = 2;
      ctx.stroke();

      // Node ID
      ctx.fillStyle = inA ? '#dc2626' : '#2563eb';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(n.id, n.x, n.y);
    });

  }, [nodes, edges, partitionA, partitionB]);


  return (
    <div className="flex flex-col items-center bg-slate-50 min-h-screen p-8 font-sans text-slate-800">
      <div className="max-w-4xl w-full bg-white rounded-xl shadow-lg overflow-hidden">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              SNA Visualizer: Partitioning
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              Algorithm: Greedy Kernighan-Lin (Iterative Improvement)
            </p>
          </div>
          <div className="flex items-center gap-4 bg-slate-100 px-4 py-2 rounded-lg">
            <span className="text-sm font-medium text-slate-600">Current Cut Cost:</span>
            <span className="text-2xl font-bold text-rose-500">{cutCost}</span>
          </div>
        </div>

        {/* Controls */}
        <div className="p-4 bg-slate-50 border-b border-slate-100 flex flex-wrap gap-4 justify-center">
          
          <button 
            onClick={generateGraph}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded hover:bg-slate-50 transition shadow-sm"
          >
            <RefreshCw size={18} /> Generate New Graph
          </button>

          <button 
            onClick={() => {
               // Shuffle Partitions only
               const pA = new Set();
               const pB = new Set();
               nodes.forEach(n => {
                 if(Math.random() > 0.5) pA.add(n.id);
                 else pB.add(n.id);
               });
               // Safety check
               if(pA.size === 0) pA.add(nodes[0].id);
               if(pB.size === 0) pB.add(nodes[0].id);
               
               setPartitionA(pA);
               setPartitionB(pB);
               setLog(prev => ["Partitions shuffled randomly.", ...prev.slice(0, 2)]);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded hover:bg-slate-50 transition shadow-sm"
          >
            <Shuffle size={18} /> Shuffle Partitions
          </button>

          <div className="w-px h-10 bg-slate-300 mx-2"></div>

          <button 
            onClick={() => setIsRunning(!isRunning)}
            className={`flex items-center gap-2 px-6 py-2 rounded font-medium text-white transition shadow-md ${
              isRunning ? 'bg-amber-500 hover:bg-amber-600' : 'bg-indigo-600 hover:bg-indigo-700'
            }`}
          >
            {isRunning ? <><Pause size={18} /> Pause</> : <><Play size={18} /> Auto Solve</>}
          </button>

          <button 
            onClick={() => {setIsRunning(false); performSwapStep();}}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded hover:bg-emerald-700 transition shadow-md"
          >
            <StepForward size={18} /> Single Step
          </button>
        </div>

        {/* Main Visualization Area */}
        <div className="relative bg-slate-100 border-b border-slate-200">
          <canvas 
            ref={canvasRef} 
            width={CANVAS_WIDTH} 
            height={CANVAS_HEIGHT}
            // Added w-full max-w-[800px] for responsiveness
            className="mx-auto cursor-crosshair block w-full max-w-[800px]"
          />
          
          {/* Log Overlay */}
          <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm p-4 rounded-lg shadow-lg border border-slate-200 max-w-xs">
            <h3 className="text-xs font-bold uppercase text-slate-400 mb-2 tracking-wider">Algorithm Log</h3>
            <ul className="space-y-1">
              {log.map((entry, i) => (
                <li key={i} className={`text-xs ${i===0 ? 'text-slate-800 font-semibold' : 'text-slate-500'}`}>
                  {i===0 ? '> ' : ''}{entry}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Explainer Footer */}
        <div className="p-6 bg-white">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-indigo-100 text-indigo-600 rounded-full mt-1">
              <Info size={20} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 mb-1">How It Works (Kernighan-Lin Style)</h3>
              <p className="text-slate-600 text-sm leading-relaxed">
                This tool simulates community detection. The goal is to separate the nodes into two distinct groups (Red and Blue) such that the number of connections between them (Red edges) is minimized.
                <br/><br/>
                1. <strong>Initialization:</strong> Nodes are randomly assigned to Group A or Group B.<br/>
                2. <strong>Calculation:</strong> The algorithm calculates the "Gain" for every node—how many cut edges would be removed if that node switched sides?<br/>
                3. <strong>Optimization:</strong> The node with the highest positive gain swaps sides. This repeats until no single move can reduce the cut further (local minimum).
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default GraphPartitioningApp;