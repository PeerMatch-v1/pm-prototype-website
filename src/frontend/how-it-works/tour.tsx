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
import { useEffect, useMemo, useRef, useState } from "react";
import { LINKS, PARTS, PART_IDS, PLACES, TOUR, type PartId, type Stop } from "./architecture";

type PartData = { part: PartId; lit: boolean; dim: boolean };
type PartNode = Node<PartData, "part">;
type FlowData = { active: boolean; back?: boolean; dashed?: boolean; label?: string };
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
            keyPoints={data.back ? "1;0" : "0;1"}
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

function Diagram({ stop }: { stop: Stop }) {
  const { fitView } = useReactFlow();
  const [picked, setPicked] = useState<PartId | null>(null);
  const everything = stop.parts.length === PART_IDS.length;

  const nodes = useMemo<PartNode[]>(
    () =>
      PART_IDS.map((part) => ({
        id: part,
        type: "part",
        position: PLACES[part],
        ariaLabel: `${PARTS[part].title}: ${PARTS[part].where}`,
        selected: picked === part,
        data: { part, lit: !everything && stop.parts.includes(part), dim: !stop.parts.includes(part) },
      })),
    [stop, everything, picked],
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
        data: { active: stop.links.includes(id), back: stop.back, label, dashed },
      })),
    [stop],
  );

  // Zoom to the stop's parts once React Flow knows their sizes.
  const measured = useNodesInitialized();
  useEffect(() => {
    if (measured) fitView({ nodes: stop.parts.map((id) => ({ id })), duration: 800, padding: 0.3, maxZoom: 1.2 });
  }, [stop, measured, fitView]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      fitView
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
      <Panel position="top-left" className="hw-tour__chapter">
        {stop.chapter}
      </Panel>
      {picked && (
        <Panel position="bottom-left" className="hw-tour__detail" aria-live="polite">
          <small>{PARTS[picked].where}</small>
          <b>{PARTS[picked].title}</b>
          <p>{PARTS[picked].text}</p>
          <code>{PARTS[picked].files}</code>
        </Panel>
      )}
    </ReactFlow>
  );
}

/** The architecture diagram stays on screen while the story scrolls beside it. */
export function Tour() {
  const [current, setCurrent] = useState(0);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const items = [...(list.current?.children ?? [])];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setCurrent(items.indexOf(entry.target));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  return (
    <section className="hw-tour" aria-label="Tour of the architecture">
      <div className="hw-tour__stage">
        <ReactFlowProvider>
          <Diagram stop={TOUR[current]} />
        </ReactFlowProvider>
        <p className="hw-tour__hint">Select any part to read what it does.</p>
      </div>
      <ol ref={list} className="hw-tour__steps">
        {TOUR.map((stop, index) => (
          <li key={stop.id} className={index === current ? "is-current" : undefined}>
            {(index === 0 || TOUR[index - 1].chapter !== stop.chapter) && <p className="hw-kicker">{stop.chapter}</p>}
            <h3>{stop.title}</h3>
            <p>{stop.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
