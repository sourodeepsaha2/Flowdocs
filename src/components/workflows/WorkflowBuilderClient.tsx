"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ReactFlow,
  ReactFlowProvider,
  addEdge,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  MarkerType,
  useNodesState,
  useEdgesState,
  useReactFlow,
  type Connection,
  type Edge,
  type NodeTypes,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  GitBranch,
  GripVertical,
  LayoutGrid,
  Loader2,
  Play,
  Plus,
  Redo2,
  Rocket,
  Save,
  Settings2,
  Terminal,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import { useFlowDocsStore } from "@/store/useFlowDocsStore";
import {
  WorkflowNode,
  WORKFLOW_NODE_META,
  type FlowDocsNode,
} from "@/components/workflows/WorkflowNode";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { cn } from "@/lib/utils";
import type {
  RoleType,
  SerializedWorkflowEdge,
  SerializedWorkflowNode,
  WorkflowNodeData,
  WorkflowNodeKind,
} from "@/types";

const PALETTE_KINDS: WorkflowNodeKind[] = [
  "document_upload",
  "data_validation",
  "condition_check",
  "ai_review",
  "manager_approval",
  "final_approval",
  "document_rejection",
  "notification",
];

interface HistorySnapshot {
  nodes: FlowDocsNode[];
  edges: Edge[];
}

interface TestLogItem {
  id: string;
  time: string;
  nodeLabel: string;
  message: string;
  status: "running" | "success" | "info";
}

function hydrateEdges(serialized: SerializedWorkflowEdge[]): Edge[] {
  return serialized.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    sourceHandle: e.sourceHandle ?? undefined,
    targetHandle: e.targetHandle ?? undefined,
    label: e.label,
    animated: e.animated ?? true,
    type: "smoothstep",
    style: { stroke: "#2563EB", strokeWidth: 2 },
    labelStyle: { fill: "#1E293B", fontWeight: 600, fontSize: 11 },
    labelBgStyle: { fill: "#EFF6FF", stroke: "#BFDBFE", strokeWidth: 1 },
    labelBgPadding: [6, 3] as [number, number],
    labelBgBorderRadius: 6,
    markerEnd: {
      type: MarkerType.ArrowClosed,
      color: "#2563EB",
      width: 18,
      height: 18,
    },
  }));
}

function hydrateNodes(serialized: SerializedWorkflowNode[]): FlowDocsNode[] {
  return serialized.map((n) => ({
    id: n.id,
    type: "workflowNode",
    position: { ...n.position },
    data: { ...n.data, executionState: "idle" },
  }));
}

function WorkflowBuilderInner() {
  const searchParams = useSearchParams();
  const requestedId = searchParams.get("id");

  const workflows = useFlowDocsStore((s) => s.workflows);
  const saveWorkflowGraph = useFlowDocsStore((s) => s.saveWorkflowGraph);
  const addToast = useFlowDocsStore((s) => s.addToast);

  const initialWorkflow = useMemo(() => {
    if (requestedId) {
      const found = workflows.find((w) => w.id === requestedId);
      if (found) return found;
    }
    return workflows[0];
  }, [requestedId, workflows]);

  const [activeWorkflowId, setActiveWorkflowId] = useState<string>(
    initialWorkflow?.id ?? "wf-custom"
  );
  const [workflowName, setWorkflowName] = useState<string>(
    initialWorkflow?.name ?? "New Automation Workflow"
  );

  const [nodes, setNodes, onNodesChange] = useNodesState<FlowDocsNode>(
    initialWorkflow ? hydrateNodes(initialWorkflow.nodes) : []
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(
    initialWorkflow ? hydrateEdges(initialWorkflow.edges) : []
  );

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [undoStack, setUndoStack] = useState<HistorySnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<HistorySnapshot[]>([]);
  const [isTesting, setIsTesting] = useState(false);
  const [testLogs, setTestLogs] = useState<TestLogItem[]>([]);
  const [showConsole, setShowConsole] = useState(false);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const { screenToFlowPosition, fitView } = useReactFlow();

  const nodeTypes: NodeTypes = useMemo(() => ({ workflowNode: WorkflowNode }), []);

  // Load selected workflow when switching workflow via query or dropdown
  const loadWorkflow = useCallback(
    (wfId: string) => {
      const wf = workflows.find((w) => w.id === wfId);
      if (!wf) return;
      setActiveWorkflowId(wf.id);
      setWorkflowName(wf.name);
      setNodes(hydrateNodes(wf.nodes));
      setEdges(hydrateEdges(wf.edges));
      setSelectedNodeId(null);
      setUndoStack([]);
      setRedoStack([]);
      setTestLogs([]);
      setTimeout(() => fitView({ padding: 0.18, duration: 250 }), 60);
    },
    [workflows, setNodes, setEdges, fitView]
  );

  useEffect(() => {
    if (requestedId && requestedId !== activeWorkflowId) {
      const exists = workflows.find((w) => w.id === requestedId);
      if (exists) {
        loadWorkflow(exists.id);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestedId]);

  const pushHistory = useCallback(() => {
    setUndoStack((prev) => [
      ...prev.slice(-24),
      {
        nodes: nodes.map((n) => ({ ...n, data: { ...n.data } })),
        edges: edges.map((e) => ({ ...e })),
      },
    ]);
    setRedoStack([]);
  }, [nodes, edges]);

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, { nodes, edges }]);
    setUndoStack((u) => u.slice(0, -1));
    setNodes(previous.nodes);
    setEdges(previous.edges);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, { nodes, edges }]);
    setRedoStack((r) => r.slice(0, -1));
    setNodes(next.nodes);
    setEdges(next.edges);
  };

  const onConnect = useCallback(
    (connection: Connection) => {
      pushHistory();
      const label =
        connection.sourceHandle === "true"
          ? "True"
          : connection.sourceHandle === "false"
          ? "False"
          : undefined;

      const edgeColor =
        connection.sourceHandle === "true"
          ? "#16A34A"
          : connection.sourceHandle === "false"
          ? "#64748B"
          : "#2563EB";

      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            id: `e-${connection.source}-${connection.target}-${Date.now()}`,
            type: "smoothstep",
            animated: true,
            label,
            style: { stroke: edgeColor, strokeWidth: 2 },
            labelStyle: { fill: "#1E293B", fontWeight: 600, fontSize: 11 },
            labelBgStyle: { fill: "#EFF6FF", stroke: "#BFDBFE", strokeWidth: 1 },
            labelBgPadding: [6, 3],
            labelBgBorderRadius: 6,
            markerEnd: {
              type: MarkerType.ArrowClosed,
              color: edgeColor,
              width: 18,
              height: 18,
            },
          },
          eds
        )
      );
    },
    [pushHistory, setEdges]
  );

  const createNodeObject = (kind: WorkflowNodeKind, position: { x: number; y: number }): FlowDocsNode => {
    const meta = WORKFLOW_NODE_META[kind];
    const defaults: WorkflowNodeData = {
      label: meta.title,
      kind,
      description: meta.defaultDescription,
      executionState: "idle",
      ...(kind === "data_validation" ? { validationProfile: "Enterprise Standard", slaHours: 1 } : {}),
      ...(kind === "condition_check" ? { conditionExpression: "document.value > 25000" } : {}),
      ...(kind === "ai_review" ? { aiConfidenceThreshold: 92 } : {}),
      ...(kind === "manager_approval"
        ? { assigneeRole: "Manager" as RoleType, slaHours: 8, autoEscalate: true }
        : {}),
      ...(kind === "final_approval"
        ? { assigneeRole: "Administrator" as RoleType, slaHours: 4 }
        : {}),
      ...(kind === "document_rejection" ? { assigneeRole: "Reviewer" as RoleType } : {}),
      ...(kind === "notification" ? { notificationChannel: "Email" as const } : {}),
    };

    return {
      id: `node-${Date.now().toString(36)}-${Math.floor(Math.random() * 100)}`,
      type: "workflowNode",
      position,
      data: defaults,
    };
  };

  const handleAddNodeClick = (kind: WorkflowNodeKind) => {
    pushHistory();
    const rightmostX = nodes.reduce((max, n) => Math.max(max, n.position.x), 40);
    const avgY =
      nodes.length > 0
        ? Math.round(nodes.reduce((sum, n) => sum + n.position.y, 0) / nodes.length)
        : 160;
    const newNode = createNodeObject(kind, { x: rightmostX + 280, y: avgY });
    setNodes((nds) => [...nds, newNode]);
    setSelectedNodeId(newNode.id);
    setTimeout(() => fitView({ padding: 0.2, duration: 220 }), 40);
  };

  const onDragStart = (event: React.DragEvent, kind: WorkflowNodeKind) => {
    event.dataTransfer.setData("application/flowdocs-node", kind);
    event.dataTransfer.effectAllowed = "move";
  };

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const kind = event.dataTransfer.getData("application/flowdocs-node") as WorkflowNodeKind;
      if (!kind || !WORKFLOW_NODE_META[kind]) return;

      pushHistory();
      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      const newNode = createNodeObject(kind, {
        x: Math.round(position.x - 115),
        y: Math.round(position.y - 45),
      });
      setNodes((nds) => [...nds, newNode]);
      setSelectedNodeId(newNode.id);
    },
    [pushHistory, screenToFlowPosition, setNodes]
  );

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId]
  );

  const updateSelectedNodeData = (patch: Partial<WorkflowNodeData>) => {
    if (!selectedNodeId) return;
    setNodes((nds) =>
      nds.map((node) =>
        node.id === selectedNodeId ? { ...node, data: { ...node.data, ...patch } } : node
      )
    );
  };

  const handleDeleteNode = (nodeId: string) => {
    pushHistory();
    setNodes((nds) => nds.filter((n) => n.id !== nodeId));
    setEdges((eds) => eds.filter((e) => e.source !== nodeId && e.target !== nodeId));
    if (selectedNodeId === nodeId) setSelectedNodeId(null);
  };

  const handleAddConditionalBranch = (branch: "true" | "false") => {
    if (!selectedNode) return;
    pushHistory();
    const targetKind: WorkflowNodeKind =
      branch === "true" ? "manager_approval" : "final_approval";
    const offsetY = branch === "true" ? -110 : 110;
    const branchNode = createNodeObject(targetKind, {
      x: selectedNode.position.x + 300,
      y: selectedNode.position.y + offsetY,
    });
    const edgeColor = branch === "true" ? "#16A34A" : "#64748B";
    const newEdge: Edge = {
      id: `e-${selectedNode.id}-${branchNode.id}`,
      source: selectedNode.id,
      sourceHandle: branch,
      target: branchNode.id,
      type: "smoothstep",
      animated: true,
      label: branch === "true" ? "True Branch" : "False Branch",
      style: { stroke: edgeColor, strokeWidth: 2 },
      labelStyle: { fill: "#1E293B", fontWeight: 600, fontSize: 11 },
      labelBgStyle: { fill: "#EFF6FF", stroke: "#BFDBFE", strokeWidth: 1 },
      labelBgPadding: [6, 3],
      labelBgBorderRadius: 6,
      markerEnd: { type: MarkerType.ArrowClosed, color: edgeColor, width: 18, height: 18 },
    };

    setNodes((nds) => [...nds, branchNode]);
    setEdges((eds) => [...eds, newEdge]);
    setSelectedNodeId(branchNode.id);
    addToast(
      `Added ${branch === "true" ? "True" : "False"} branch`,
      `Connected ${selectedNode.data.label} → ${branchNode.data.label}.`,
      "info"
    );
  };

  const serializeAndSave = (publish: boolean) => {
    const serializedNodes: SerializedWorkflowNode[] = nodes.map((n) => ({
      id: n.id,
      type: "workflowNode",
      position: { x: Math.round(n.position.x), y: Math.round(n.position.y) },
      data: { ...n.data, executionState: "idle" },
    }));
    const serializedEdges: SerializedWorkflowEdge[] = edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      sourceHandle: e.sourceHandle ?? null,
      targetHandle: e.targetHandle ?? null,
      label: typeof e.label === "string" ? e.label : undefined,
      animated: e.animated,
    }));

    saveWorkflowGraph(activeWorkflowId, {
      name: workflowName.trim() || "Untitled Workflow",
      nodes: serializedNodes,
      edges: serializedEdges,
      publish,
    });
  };

  const handleTestWorkflow = async () => {
    if (isTesting || nodes.length === 0) return;
    setIsTesting(true);
    setShowConsole(true);
    setTestLogs([]);

    // Reset all nodes to idle
    setNodes((nds) => nds.map((n) => ({ ...n, data: { ...n.data, executionState: "idle" } })));

    // Compute topological / BFS execution order starting from nodes with no incoming edges
    const inDegree = new Map<string, number>();
    nodes.forEach((n) => inDegree.set(n.id, 0));
    edges.forEach((e) => inDegree.set(e.target, (inDegree.get(e.target) ?? 0) + 1));

    const queue = nodes
      .filter((n) => (inDegree.get(n.id) ?? 0) === 0)
      .sort((a, b) => a.position.x - b.position.x)
      .map((n) => n.id);

    if (queue.length === 0) queue.push(nodes[0].id);

    const visited = new Set<string>();
    const order: string[] = [];

    while (queue.length > 0) {
      const curr = queue.shift()!;
      if (visited.has(curr)) continue;
      visited.add(curr);
      order.push(curr);
      edges
        .filter((e) => e.source === curr)
        .forEach((e) => {
          if (!visited.has(e.target)) queue.push(e.target);
        });
    }

    // Add any disconnected nodes so simulation covers them too
    nodes.forEach((n) => {
      if (!visited.has(n.id)) order.push(n.id);
    });

    const nowTime = () =>
      new Date().toLocaleTimeString("en-US", {
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });

    for (const nodeId of order) {
      const targetNode = nodes.find((n) => n.id === nodeId);
      if (!targetNode) continue;

      setNodes((nds) =>
        nds.map((n) => (n.id === nodeId ? { ...n, data: { ...n.data, executionState: "running" } } : n))
      );

      setTestLogs((prev) => [
        ...prev,
        {
          id: `${nodeId}-start-${Date.now()}`,
          time: nowTime(),
          nodeLabel: targetNode.data.label,
          message: `Executing ${WORKFLOW_NODE_META[targetNode.data.kind].title} stage...`,
          status: "running",
        },
      ]);

      await new Promise((r) => setTimeout(r, 520));

      setNodes((nds) =>
        nds.map((n) =>
          n.id === nodeId ? { ...n, data: { ...n.data, executionState: "completed" } } : n
        )
      );

      setTestLogs((prev) => [
        ...prev,
        {
          id: `${nodeId}-done-${Date.now()}`,
          time: nowTime(),
          nodeLabel: targetNode.data.label,
          message:
            targetNode.data.kind === "condition_check"
              ? `Evaluated "${targetNode.data.conditionExpression ?? "rule"}" → Routed branch cleanly`
              : targetNode.data.kind === "ai_review"
              ? `AI confidence score 97.4% (threshold ≥ ${targetNode.data.aiConfidenceThreshold ?? 90}%)`
              : `Stage passed validation in 184ms`,
          status: "success",
        },
      ]);
    }

    setIsTesting(false);
    addToast(
      "Simulation passed",
      `All ${order.length} workflow stages executed with zero errors.`,
      "success"
    );
  };

  const activeWorkflowRecord = workflows.find((w) => w.id === activeWorkflowId);

  const handleAutoLayout = useCallback(() => {
    if (nodes.length === 0) return;
    pushHistory();

    const inDegree = new Map<string, number>();
    nodes.forEach((n) => inDegree.set(n.id, 0));
    edges.forEach((e) => inDegree.set(e.target, (inDegree.get(e.target) ?? 0) + 1));

    const levelById = new Map<string, number>();
    const queue = nodes
      .filter((n) => (inDegree.get(n.id) ?? 0) === 0)
      .map((n) => n.id);
    if (queue.length === 0) queue.push(nodes[0].id);

    queue.forEach((id) => levelById.set(id, 0));

    let head = 0;
    while (head < queue.length) {
      const current = queue[head++];
      const currLevel = levelById.get(current) ?? 0;
      edges
        .filter((e) => e.source === current)
        .forEach((e) => {
          const nextLevel = currLevel + 1;
          if (!levelById.has(e.target) || (levelById.get(e.target) ?? 0) < nextLevel) {
            levelById.set(e.target, nextLevel);
            queue.push(e.target);
          }
        });
    }

    nodes.forEach((n) => {
      if (!levelById.has(n.id)) levelById.set(n.id, 0);
    });

    const columns = new Map<number, string[]>();
    nodes.forEach((n) => {
      const lvl = levelById.get(n.id) ?? 0;
      const list = columns.get(lvl) ?? [];
      list.push(n.id);
      columns.set(lvl, list);
    });

    const horizontalSpacing = 300;
    const verticalSpacing = 195;

    setNodes((prev) =>
      prev.map((node) => {
        const lvl = levelById.get(node.id) ?? 0;
        const colNodes = columns.get(lvl) ?? [node.id];
        const rowIndex = colNodes.indexOf(node.id);
        const totalHeight = (colNodes.length - 1) * verticalSpacing;
        const y = Math.round(180 - totalHeight / 2 + rowIndex * verticalSpacing);
        const x = Math.round(40 + lvl * horizontalSpacing);
        return { ...node, position: { x, y } };
      })
    );

    setTimeout(() => fitView({ padding: 0.28, duration: 280 }), 40);
    addToast("Auto-layout applied", "Aligned workflow stages cleanly left to right.", "info");
  }, [nodes, edges, pushHistory, setNodes, fitView, addToast]);

  const handleExportJson = useCallback(() => {
    const payload = {
      id: activeWorkflowId,
      name: workflowName,
      exportedAt: new Date().toISOString(),
      nodes: nodes.map((n) => ({
        id: n.id,
        position: n.position,
        data: { ...n.data, executionState: "idle" },
      })),
      edges: edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle ?? null,
        label: e.label ?? null,
      })),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const slug = workflowName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    link.href = url;
    link.download = `${slug || "flowdocs-workflow"}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    addToast("Workflow JSON exported", `Downloaded ${slug || "flowdocs-workflow"}.json`, "success");
  }, [activeWorkflowId, workflowName, nodes, edges, addToast]);

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col bg-[#F8FAFC]">
      {/* Professional Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] bg-white px-4 py-2.5">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <Link
            href="/workflows"
            title="Back to Workflows"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#475569] transition-colors hover:bg-slate-50 hover:text-[#0F172A]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>

          <div className="min-w-0 flex-1 max-w-xs">
            <input
              type="text"
              value={workflowName}
              onChange={(e) => setWorkflowName(e.target.value)}
              aria-label="Workflow name"
              className="w-full truncate rounded-lg border border-transparent px-2 py-1 text-sm font-semibold text-[#0F172A] hover:border-[#E2E8F0] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={activeWorkflowId}
            onChange={(e) => loadWorkflow(e.target.value)}
            aria-label="Switch workflow"
            className="hidden h-8 max-w-[220px] shrink-0 truncate rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-xs font-medium text-[#334155] focus:border-[#2563EB] focus:outline-none md:block"
          >
            {workflows.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>

          {activeWorkflowRecord && (
            <div className="hidden xl:flex items-center gap-2">
              <StatusBadge status={activeWorkflowRecord.status} />
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-[#475569]">
                {activeWorkflowRecord.version}
              </span>
            </div>
          )}
        </div>

        {/* Right Toolbar Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-[#E2E8F0] bg-white p-0.5">
            <button
              type="button"
              disabled={undoStack.length === 0}
              onClick={handleUndo}
              title="Undo"
              className="rounded-md p-1.5 text-[#475569] hover:bg-slate-100 disabled:opacity-35"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={redoStack.length === 0}
              onClick={handleRedo}
              title="Redo"
              className="rounded-md p-1.5 text-[#475569] hover:bg-slate-100 disabled:opacity-35"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleAutoLayout}
            title="Auto-arrange nodes cleanly"
            className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#334155] transition-colors hover:bg-slate-50"
          >
            <LayoutGrid className="h-3.5 w-3.5 text-[#64748B]" />
            Auto-Layout
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            title="Export workflow schema as JSON"
            className="hidden xl:inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#334155] transition-colors hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5 text-[#64748B]" />
            Export JSON
          </button>

          <button
            type="button"
            onClick={() => serializeAndSave(false)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#334155] transition-colors hover:bg-slate-50"
          >
            <Save className="h-3.5 w-3.5 text-[#2563EB]" />
            Save
          </button>

          <button
            type="button"
            disabled={isTesting}
            onClick={handleTestWorkflow}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3 text-xs font-semibold text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE] disabled:opacity-60"
          >
            {isTesting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            {isTesting ? "Testing..." : "Test Workflow"}
          </button>

          <button
            type="button"
            onClick={() => serializeAndSave(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#1D4ED8]"
          >
            <Rocket className="h-3.5 w-3.5" />
            Publish
          </button>
        </div>
      </div>

      {/* Main Builder Area: Left Palette + Center Canvas + Right Inspector */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Node Palette */}
        <aside className="hidden w-[256px] shrink-0 flex-col border-r border-[#E2E8F0] bg-white md:flex">
          <div className="border-b border-[#E2E8F0] px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
              Workflow Nodes
            </p>
            <p className="mt-0.5 text-[11px] text-[#64748B]">
              Drag onto canvas or click + to add
            </p>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto p-3">
            {PALETTE_KINDS.map((kind) => {
              const meta = WORKFLOW_NODE_META[kind];
              const Icon = meta.icon;
              return (
                <div
                  key={kind}
                  draggable
                  onDragStart={(e) => onDragStart(e, kind)}
                  className="group flex cursor-grab items-center justify-between gap-2 rounded-control border border-[#E2E8F0] bg-white p-2.5 transition-all hover:border-[#3B82F6] hover:bg-[#EFF6FF]/40 hover:shadow-sm active:cursor-grabbing"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <GripVertical className="h-3.5 w-3.5 shrink-0 text-[#CBD5E1] group-hover:text-[#94A3B8]" />
                    <div
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                        meta.accentBg,
                        meta.accentText
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#0F172A]">{meta.title}</p>
                      <p className="truncate text-[10px] text-[#64748B]">{meta.category}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddNodeClick(kind)}
                    title={`Add ${meta.title}`}
                    className="rounded p-1 text-[#94A3B8] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-[11px] text-[#64748B]">
            <p className="font-semibold text-[#334155]">Canvas Shortcuts</p>
            <p className="mt-1">Connect right dot → left dot to link stages. Click a node to configure.</p>
          </div>
        </aside>

        {/* Center React Flow Canvas */}
        <div ref={wrapperRef} className="relative flex-1 bg-[#F8FAFC]">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onDrop={onDrop}
            onDragOver={onDragOver}
            onNodeClick={(_, node) => setSelectedNodeId(node.id)}
            onPaneClick={() => setSelectedNodeId(null)}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.28 }}
            deleteKeyCode={["Backspace", "Delete"]}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={18}
              size={1.2}
              color="#CBD5E1"
            />
            <Controls position="bottom-left" />
            <MiniMap
              position="bottom-right"
              nodeStrokeColor="#2563EB"
              nodeColor="#EFF6FF"
              maskColor="rgba(248, 250, 252, 0.72)"
            />
          </ReactFlow>

          {/* Mobile quick-add strip */}
          <div className="absolute left-3 top-3 z-10 flex max-w-[calc(100%-24px)] gap-1.5 overflow-x-auto rounded-control border border-[#E2E8F0] bg-white/95 p-1.5 shadow-sm md:hidden">
            {PALETTE_KINDS.map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => handleAddNodeClick(kind)}
                className="whitespace-nowrap rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-[11px] font-medium text-[#334155]"
              >
                + {WORKFLOW_NODE_META[kind].title}
              </button>
            ))}
          </div>

          {/* Live Simulation Trace Console */}
          {showConsole && (
            <div className="absolute bottom-4 left-14 right-56 z-20 hidden max-h-48 flex-col overflow-hidden rounded-card border border-[#E2E8F0] bg-white shadow-dropdown lg:flex">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                  <Terminal className="h-3.5 w-3.5 text-[#2563EB]" />
                  Workflow Test Run Trace ({testLogs.length} events)
                </span>
                <button
                  type="button"
                  onClick={() => setShowConsole(false)}
                  className="rounded p-0.5 text-[#64748B] hover:bg-slate-200/70 hover:text-[#0F172A]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex-1 space-y-1.5 overflow-y-auto p-3 font-mono text-[11px]">
                {testLogs.map((log) => (
                  <div key={log.id} className="flex items-start gap-2">
                    <span className="text-[#94A3B8] shrink-0">[{log.time}]</span>
                    {log.status === "success" ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
                    ) : (
                      <Loader2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563EB]" />
                    )}
                    <span className="font-semibold text-[#0F172A] shrink-0">{log.nodeLabel}:</span>
                    <span className="text-[#475569]">{log.message}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Node Configuration Inspector Panel */}
        <aside
          className={cn(
            "w-80 shrink-0 border-l border-[#E2E8F0] bg-white overflow-y-auto flex-col",
            selectedNode
              ? "fixed inset-y-16 right-0 z-30 flex shadow-2xl lg:static lg:inset-auto lg:z-auto lg:shadow-none"
              : "hidden lg:flex"
          )}
        >
          <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
            <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
              <Settings2 className="h-3.5 w-3.5 text-[#2563EB]" />
              Node Inspector
            </span>
            {selectedNode && (
              <button
                type="button"
                onClick={() => setSelectedNodeId(null)}
                className="rounded p-1 text-[#94A3B8] hover:bg-slate-100 hover:text-[#0F172A]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {!selectedNode ? (
            <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                <GitBranch className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[#0F172A]">Select a Node</p>
              <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                Click any node on the canvas to configure routing conditions, SLA timers, AI
                thresholds, assignees, or conditional branches.
              </p>
              <div className="mt-6 w-full rounded-control border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-left text-xs">
                <p className="font-semibold text-[#0F172A]">Graph Summary</p>
                <div className="mt-2 space-y-1 text-[#475569]">
                  <p>Total Stages: <strong>{nodes.length}</strong></p>
                  <p>Active Connections: <strong>{edges.length}</strong></p>
                  <p>
                    Condition Gates:{" "}
                    <strong>
                      {nodes.filter((n) => n.data.kind === "condition_check").length}
                    </strong>
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 space-y-4 p-4">
              <div className="rounded-control border border-[#BFDBFE] bg-[#EFF6FF]/60 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">
                  {WORKFLOW_NODE_META[selectedNode.data.kind].category}
                </p>
                <p className="text-sm font-semibold text-[#0F172A]">
                  {WORKFLOW_NODE_META[selectedNode.data.kind].title}
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#334155]">
                  Stage Label
                </label>
                <input
                  type="text"
                  value={selectedNode.data.label}
                  onChange={(e) => updateSelectedNodeData({ label: e.target.value })}
                  className="h-9 w-full rounded-control border border-[#E2E8F0] px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#334155]">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={selectedNode.data.description}
                  onChange={(e) => updateSelectedNodeData({ description: e.target.value })}
                  className="w-full rounded-control border border-[#E2E8F0] p-2.5 text-xs leading-relaxed text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
                />
              </div>

              {/* Kind-specific configurations */}
              {selectedNode.data.kind === "condition_check" && (
                <div className="space-y-3 border-t border-[#E2E8F0] pt-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#334155]">
                      Condition Expression
                    </label>
                    <input
                      type="text"
                      value={selectedNode.data.conditionExpression ?? ""}
                      onChange={(e) =>
                        updateSelectedNodeData({ conditionExpression: e.target.value })
                      }
                      placeholder="e.g. claim.amount > 50000"
                      className="h-9 w-full rounded-control border border-[#E2E8F0] px-3 font-mono text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#334155]">Quick Conditional Branch</p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleAddConditionalBranch("true")}
                        className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-xs font-semibold text-[#16A34A] hover:bg-emerald-100"
                      >
                        + True Branch
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddConditionalBranch("false")}
                        className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-xs font-semibold text-[#334155] hover:bg-slate-100"
                      >
                        + False Branch
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {selectedNode.data.kind === "ai_review" && (
                <div className="space-y-2 border-t border-[#E2E8F0] pt-4">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-semibold text-[#334155]">
                      AI Confidence Threshold
                    </label>
                    <span className="font-semibold text-[#2563EB] tabular-nums">
                      {selectedNode.data.aiConfidenceThreshold ?? 90}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={70}
                    max={99}
                    value={selectedNode.data.aiConfidenceThreshold ?? 90}
                    onChange={(e) =>
                      updateSelectedNodeData({ aiConfidenceThreshold: Number(e.target.value) })
                    }
                    className="w-full accent-[#2563EB]"
                  />
                </div>
              )}

              {(selectedNode.data.kind === "data_validation" ||
                selectedNode.data.kind === "document_upload") && (
                <div className="border-t border-[#E2E8F0] pt-4">
                  <label className="mb-1 block text-xs font-semibold text-[#334155]">
                    Validation Profile
                  </label>
                  <input
                    type="text"
                    value={selectedNode.data.validationProfile ?? ""}
                    onChange={(e) => updateSelectedNodeData({ validationProfile: e.target.value })}
                    placeholder="e.g. ISO-20022 / ACORD"
                    className="h-9 w-full rounded-control border border-[#E2E8F0] px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
              )}

              {(selectedNode.data.kind === "manager_approval" ||
                selectedNode.data.kind === "final_approval" ||
                selectedNode.data.kind === "document_rejection") && (
                <div className="space-y-3 border-t border-[#E2E8F0] pt-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#334155]">
                      Assigned Role
                    </label>
                    <select
                      value={selectedNode.data.assigneeRole ?? "Manager"}
                      onChange={(e) =>
                        updateSelectedNodeData({ assigneeRole: e.target.value as RoleType })
                      }
                      className="h-9 w-full rounded-control border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                    >
                      <option value="Administrator">Administrator</option>
                      <option value="Manager">Manager</option>
                      <option value="Reviewer">Reviewer</option>
                      <option value="Employee">Employee</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#334155]">
                      SLA Target (Hours)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={168}
                      value={selectedNode.data.slaHours ?? 8}
                      onChange={(e) =>
                        updateSelectedNodeData({ slaHours: Math.max(1, Number(e.target.value)) })
                      }
                      className="h-9 w-full rounded-control border border-[#E2E8F0] px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>

                  <label className="flex items-center gap-2 text-xs text-[#334155]">
                    <input
                      type="checkbox"
                      checked={Boolean(selectedNode.data.autoEscalate)}
                      onChange={(e) => updateSelectedNodeData({ autoEscalate: e.target.checked })}
                      className="h-4 w-4 rounded border-[#CBD5E1] text-[#2563EB] focus:ring-[#2563EB]"
                    />
                    Auto-escalate on SLA breach
                  </label>
                </div>
              )}

              {selectedNode.data.kind === "notification" && (
                <div className="border-t border-[#E2E8F0] pt-4">
                  <label className="mb-1 block text-xs font-semibold text-[#334155]">
                    Delivery Channel
                  </label>
                  <select
                    value={selectedNode.data.notificationChannel ?? "Email"}
                    onChange={(e) =>
                      updateSelectedNodeData({
                        notificationChannel: e.target.value as "Email" | "Slack" | "Webhook" | "In-App",
                      })
                    }
                    className="h-9 w-full rounded-control border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                  >
                    <option value="Email">Email</option>
                    <option value="Slack">Slack</option>
                    <option value="Webhook">Webhook</option>
                    <option value="In-App">In-App</option>
                  </select>
                </div>
              )}

              <div className="border-t border-[#E2E8F0] pt-4">
                <button
                  type="button"
                  onClick={() => handleDeleteNode(selectedNode.id)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-control border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-[#DC2626] transition-colors hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete Node
                </button>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

export function WorkflowBuilderClient() {
  return (
    <ReactFlowProvider>
      <WorkflowBuilderInner />
    </ReactFlowProvider>
  );
}
