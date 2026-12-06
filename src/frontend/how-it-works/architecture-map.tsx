"use client";

import {
  BaseEdge,
  Handle,
  Panel,
  Position,
  ReactFlow,
  ReactFlowProvider,
  getBezierPath,
  useNodesInitialized,
  useReactFlow,
  type Edge,
  type EdgeProps,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { useEffect, useMemo, useState } from "react";
import { LINKS, PARTS, PART_IDS, PLACES, VIEWS, type PartId, type View } from "./architecture";

type PartData = { part: PartId; lit: boolean; dim: boolean };
type PartNode = Node<PartData, "part">;
type FlowData = { active: boolean; dashed?: boolean; label?: string };
type FlowEdge = Edge<FlowData, "flow">;

// The handle each side of a link leaves from and arrives at.
const HANDLES = { right: ["right", "left"], up: ["up", "down"], down: ["down-out", "up-in"] } as const;

function PartCard({ data }: NodeProps<PartNode>) {
  const part = PARTS[data.part];
  return (
    <div className={["hw-part", data.lit && "is-lit", data.dim && "is-dim"].filter(Boolean).join(" ")}>
      <Handle type="target" position={Position.Left} id="left" />
      <Handle type="target" position={Position.Bottom} id="down" />
      <Handle type="target" position={Position.Top} id="up-in" />
      <span className="hw-part__icon" aria-hidden="true">
        {part.icon}
      </span>
      <span>
        <small>{part.where}</small>
        <b>{part.title}</b>
      </span>
      <Handle type="source" position={Position.Right} id="right" />
      <Handle type="source" position={Position.Top} id="up" />
      <Handle type="source" position={Position.Bottom} id="down-out" />
    </div>
  );
}

/** A link; while it carries something, a dot travels along it. */
function Flow({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data }: EdgeProps<FlowEdge>) {
  const [path, labelX, labelY] = getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition });
  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        className={["hw-link", data?.active && "is-active", data?.dashed && "is-dashed"].filter(Boolean).join(" ")}
      />
      {data?.active && (
        <circle r="5" className="hw-packet">
          <animateMotion
            dur="1.6s"
            repeatCount="indefinite"
            path={path}
            keyPoints="0;1"
            keyTimes="0;1"
            calcMode="linear"
          />
        </circle>
      )}
      {data?.label && (
        <text x={labelX} y={labelY - 8} className={data.active ? "hw-link__label is-active" : "hw-link__label"} textAnchor="middle">
          {data.label}
        </text>
      )}
    </>
  );
}

const nodeTypes = { part: PartCard };
const edgeTypes = { flow: Flow };

function Diagram({ view }: { view: View }) {
  const { fitView } = useReactFlow();
  const [picked, setPicked] = useState<PartId | null>(null);
  const everything = view.parts.length === PART_IDS.length;

  const nodes = useMemo<PartNode[]>(
    () =>
      PART_IDS.map((part) => ({
        id: part,
        type: "part",
        position: PLACES[part],
        ariaLabel: `${PARTS[part].title}: ${PARTS[part].where}`,
        selected: picked === part,
        data: { part, lit: !everything && view.parts.includes(part), dim: !view.parts.includes(part) },
      })),
    [view, everything, picked],
  );
  const edges = useMemo<FlowEdge[]>(
    () =>
      LINKS.map(({ id, from, to, side, label, dashed }) => ({
        id,
        source: from,
        target: to,
        sourceHandle: HANDLES[side][0],
        targetHandle: HANDLES[side][1],
        type: "flow",
        focusable: false,
        selectable: false,
        data: { active: view.links.includes(id), label, dashed },
      })),
    [view],
  );

  // Zoom to the view's parts once React Flow knows their sizes.
  const measured = useNodesInitialized();
  useEffect(() => {
    if (measured) fitView({ nodes: view.parts.map((id) => ({ id })), duration: 800, padding: 0.3, maxZoom: 1.2 });
  }, [view, measured, fitView]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      fitView
      minZoom={0.2}
      nodesDraggable={false}
      nodesConnectable={false}
      zoomOnScroll={false}
      preventScrolling={false}
      proOptions={{ hideAttribution: true }}
      onNodesChange={(changes) => {
        // A click, or Enter on a focused part, selects it; the nodes are ours, so only the pick is kept.
        const selects = changes.getByType("select");
        if (selects.length) setPicked((selects.find(({ selected }) => selected)?.id as PartId | undefined) ?? null);
      }}
      aria-label="Architecture diagram. Select a part to read what it does."
    >
      <Panel position="top-left" className="hw-map__chapter">
        {view.title}
      </Panel>
      {picked && (
        <Panel position="bottom-left" className="hw-map__detail" aria-live="polite">
          <small>{PARTS[picked].where}</small>
          <b>{PARTS[picked].title}</b>
          <p>{PARTS[picked].text}</p>
          <code>{PARTS[picked].files}</code>
        </Panel>
      )}
    </ReactFlow>
  );
}

/** The architecture diagram, with one view per layer of the system. */
export function ArchitectureMap() {
  const [current, setCurrent] = useState(0);

  return (
    <div className="hw-map">
      <div className="hw-map__stage">
        <ReactFlowProvider>
          <Diagram view={VIEWS[current]} />
        </ReactFlowProvider>
        <p className="hw-map__hint">Select any part to read what it does.</p>
      </div>
      <ol className="hw-map__views" aria-label="Views of the architecture">
        {VIEWS.map((view, index) => (
          <li key={view.id}>
            <button type="button" aria-pressed={index === current} onClick={() => setCurrent(index)}>
              <span className="hw-map__number">{index + 1}</span>
              <span>
                <b>{view.title}</b>
                <small>{view.text}</small>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
