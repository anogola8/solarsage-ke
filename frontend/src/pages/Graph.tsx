import { useEffect, useState } from "react";
import { ReactFlow, Background, Controls, MarkerType, Handle, Position } from "@xyflow/react";
import type { Node, Edge } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import api from "../api";

function ComponentNode({ data }: any) {
  return (
    <div className="relative px-4 py-3 rounded-xl border border-brand-500/50 bg-slate-900/90 text-white shadow-[0_0_15px_rgba(43,93,224,0.15)] backdrop-blur-md min-w-[200px]">
      <Handle type="target" position={Position.Top} className="!bg-brand-500 !w-2 !h-2" />
      <div className="text-[10px] font-semibold tracking-wider text-brand-400 uppercase mb-1">{data.type || "Component"}</div>
      <div className="font-medium text-sm">{data.label}</div>
      <Handle type="source" position={Position.Bottom} className="!bg-brand-500 !w-2 !h-2" />
      <Handle type="source" position={Position.Right} className="!bg-brand-500 !w-2 !h-2" />
    </div>
  );
}

function FaultNode({ data }: any) {
  const isCritical = data.severity === "critical";
  return (
    <div className={`relative px-4 py-3 rounded-xl border ${isCritical ? 'border-red-500/80 shadow-[0_0_20px_rgba(239,68,68,0.3)]' : 'border-red-500/30 shadow-[0_0_15px_rgba(239,68,68,0.1)]'} bg-slate-900/90 text-white backdrop-blur-md min-w-[220px]`}>
      <Handle type="target" position={Position.Left} className="!bg-red-500 !w-2 !h-2" />
      <div className={`text-[10px] font-semibold tracking-wider uppercase mb-1 ${isCritical ? 'text-red-400' : 'text-red-500/70'}`}>{isCritical ? "Critical Fault" : "Potential Fault"}</div>
      <div className="font-medium text-sm text-slate-200">{data.label}</div>
    </div>
  );
}

export default function Graph() {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get("/api/knowledge/relationships/"), api.get("/api/knowledge/faults/")]).then(([rRel, rFault]) => {
      // Handle both paginated {results: []} and raw [] formats
      const rels = rRel.data.results || rRel.data || [];
      const faults = rFault.data.results || rFault.data || [];
      
      const faultMap = Object.fromEntries(faults.map((f: any) => [f.key, f.severity]));
      const seenNodes = new Map<string, any>();
      const cols = { component: 0, fault: 0 };
      const newEdges: Edge[] = [];

      for (const rel of rels) {
        const fromId = `c-${rel.from_frame_name}`;
        seenNodes.set(fromId, { label: rel.from_frame_name, kind: "component", type: "System Component" });
        const toId = rel.to_fault_key ? `f-${rel.to_fault_key}` : `c-${rel.to_component_name}`;
        
        if (rel.to_fault_key) seenNodes.set(toId, { label: rel.to_fault_key.replace(/_/g, " "), kind: "fault", severity: faultMap[rel.to_fault_key] });
        else seenNodes.set(toId, { label: rel.to_component_name, kind: "component", type: "System Component" });

        const isMayCause = rel.relation === "may_cause";
        newEdges.push({
          id: `e-${rel.id}`, source: fromId, target: toId,
          label: isMayCause ? "MAY CAUSE" : "REGULATES", animated: isMayCause, type: "smoothstep",
          markerEnd: { type: MarkerType.ArrowClosed, color: isMayCause ? "#f97316" : "#3b82f6" },
          style: { stroke: isMayCause ? "#f97316" : "#3b82f6", strokeWidth: 2, strokeDasharray: isMayCause ? "5 5" : "none" },
          labelStyle: { fill: isMayCause ? "#f97316" : "#3b82f6", fontSize: 10, fontWeight: 700, letterSpacing: 1 },
          labelBgStyle: { fill: "#0f172a", fillOpacity: 0.8, rx: 4, ry: 4 },
        });
      }

      const newNodes: Node[] = [];
      for (const [id, info] of seenNodes) {
        const isFault = info.kind === "fault";
        newNodes.push({ id, type: info.kind, position: { x: isFault ? 550 : 50, y: cols[info.kind as "component" | "fault"]++ * 110 + 50 }, data: info });
      }
      setNodes(newNodes); setEdges(newEdges);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 text-slate-500">Loading graph...</div>;

  return (
    <div className="-m-8 h-[calc(100vh-4rem)] bg-slate-950 flex flex-col">
      <div className="p-6 pb-2 border-b border-slate-800">
        <h1 className="text-2xl font-bold text-white tracking-tight">Knowledge Graph</h1>
        <p className="text-sm text-slate-400 mt-1">Semantic network visualization of diagnostic pathways.</p>
      </div>
      <div className="flex-1 w-full h-full">
        <ReactFlow nodes={nodes} edges={edges} nodeTypes={{ component: ComponentNode, fault: FaultNode }} fitView className="bg-slate-950" minZoom={0.2}>
          <Background color="#1e293b" gap={24} size={2} />
          <Controls className="bg-slate-800 border-slate-700 fill-slate-300" />
        </ReactFlow>
      </div>
    </div>
  );
}
