import React, { useEffect, useRef, useState } from "react";
import { Loader } from "../../shared/Loader.jsx";
import { Network } from "vis-network";
import { DataSet } from "vis-data";
import i18n from "../../locales";
import { daysBetween, formatDate } from "../timeline/timeline";

const graphOptions = {
    interaction: {
        dragNodes: false,
    },
    edges: {
        color: "#000000",
        // Dynamic smooth edges (the default) add a hidden physics node per edge
        smooth: false,
    },
    layout: {
        // The default initial layout (Kamada-Kawai, with clustering above 150
        // nodes) takes many seconds for a few hundred nodes
        improvedLayout: false,
    },
    physics: {
        forceAtlas2Based: {
            // Nodes push each other away by their size, so they don't overlap
            avoidOverlap: 1,
            springLength: 120,
        },
        maxVelocity: 146,
        solver: "forceAtlas2Based",
        timestep: 0.5,
        stabilization: {
            enabled: true,
            iterations: 400,
            updateInterval: 50,
        },
    },
    autoResize: true,
    height: "100%",
    width: "100%",
};

// Colors used to fade nodes and edges outside the focused cluster
const fadedNode = { background: "#eceff1", border: "#cfd8dc" };
const fadedEdge = "#e0e4e8";
const nodeBorder = "#2B7CE9"; // vis-network default
const labelColor = "#343434"; // vis-network default

const noShadow = { enabled: false };

// Keeps the node's own border color and glow (the traced TEI) unless faded
const nodeStyle = (node, faded) => ({
    id: node.id,
    color: faded
        ? fadedNode
        : { background: node.color.background, border: node.color.border || nodeBorder },
    font: { color: faded ? "rgba(0,0,0,0)" : labelColor },
    shadow: faded ? noShadow : node.shadow || noShadow,
});

// Dashed guide circles of the trace layout, labelled with their hop count
const drawRings = (ctx, rings) => {
    ctx.save();
    ctx.strokeStyle = "#c5cdd6";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 8]);
    ctx.fillStyle = "#6e7a8a";
    ctx.font = "bold 16px Roboto, sans-serif";
    ctx.textAlign = "center";
    rings.forEach(({ level, radius, unreached }) => {
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, 2 * Math.PI);
        ctx.stroke();
        const label = unreached
            ? i18n.t("Not connected")
            : level === 1
                ? i18n.t("1 hop")
                : i18n.t("{{number}} hops", { number: level });
        // Left of the ring, where the first nodes (at the top) don't cover it
        ctx.fillText(label, -radius, -8);
    });
    ctx.restore();
};

const tickLabel = (date, stepDays) =>
    new Date(`${date}T00:00:00Z`).toLocaleDateString(undefined, {
        ...(stepDays < 30 && { day: "numeric" }),
        month: "short",
        ...(stepDays >= 30 && { year: "numeric" }),
        timeZone: "UTC",
    });

// Background of the timeline layout: shaded rows, a date grid with labels
// along the top, and a dashed line at the timeline slider's date
const drawTimelineAxis = (ctx, axis, currentDate) => {
    const { start, end, pxPerDay, rowHeight, rowCount, ticks, stepDays } = axis;
    const left = -80;
    const right = daysBetween(start, end) * pxPerDay + 80;
    const top = -rowHeight / 2;
    const bottom = (rowCount - 0.5) * rowHeight;
    ctx.save();
    ctx.fillStyle = "#f5f6f7";
    for (let row = 0; row < rowCount; row += 2) {
        ctx.fillRect(left, row * rowHeight - rowHeight / 2, right - left, rowHeight);
    }
    ctx.strokeStyle = "#e0e4e8";
    ctx.lineWidth = 1;
    ctx.fillStyle = "#4a5768";
    ctx.font = "14px Roboto, sans-serif";
    ctx.textAlign = "center";
    ticks.forEach(({ x, date }) => {
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.lineTo(x, bottom);
        ctx.stroke();
        ctx.fillText(tickLabel(date, stepDays), x, top - 12);
    });
    if (currentDate) {
        const x = daysBetween(start, currentDate) * pxPerDay;
        ctx.strokeStyle = "#2b61b3";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(x, top - 30);
        ctx.lineTo(x, bottom);
        ctx.stroke();
    }
    ctx.restore();
};

// Timeline layout: the node's date on a second line under its label
const withTimelineLabel = node =>
    node.timelineDate
        ? { ...node, label: [node.label, formatDate(node.timelineDate)].filter(Boolean).join("\n") }
        : node;

const edgeStyle = (edge, faded) => ({
    id: edge.id,
    color: { color: faded ? fadedEdge : edge.color },
});

// focus: { id, cluster: Set } of the focused node, or undefined. Nodes and
// edges outside the cluster are faded in place, without a new layout.
// zoomRequest: { ids } of nodes to fit on screen. Pass a new object each
// time, so the same request zooms again.
// onNodeClick: called with the clicked node id, or null for empty space.
// canvasRef: a ref that is given a function returning the graph's canvas.
// rings: [{ level, radius, unreached }] in trace mode. Nodes then have fixed
// x/y positions (no physics) and a dashed circle is drawn for each ring.
// timelineAxis: trace mode's timeline layout (see graph/timelineLayout.js);
// nodes have fixed positions and the date grid is drawn behind them.
// currentDate: the timeline slider's date, drawn as a dashed line on the axis.
// visibleIds: Set of node ids to show (timeline), or undefined to show all.
// Other nodes and their edges are hidden in place, the layout doesn't change.
// onLayoutDone: called with `nodes` once their positions are final.
export const NetworkGraph = ({
    nodes, edges, onNodeClick, focus, zoomRequest, canvasRef,
    rings, timelineAxis, currentDate, visibleIds, onLayoutDone,
}) => {
    const containerRef = useRef(null);
    const networkRef = useRef(null);
    const dataRef = useRef(null);
    const onNodeClickRef = useRef(onNodeClick);

    const [stabilizing, setStabilizing] = useState(true);
    // Node ids currently hidden by the timeline
    const hiddenRef = useRef(new Set());

    const onLayoutDoneRef = useRef(onLayoutDone);
    const currentDateRef = useRef(currentDate);
    currentDateRef.current = currentDate;
    onNodeClickRef.current = onNodeClick;
    onLayoutDoneRef.current = onLayoutDone;
    if (canvasRef) {
        canvasRef.current = () => containerRef.current?.querySelector("canvas");
    }

    useEffect(() => {
        if (!containerRef.current) return;

        const data = { nodes: new DataSet(nodes.map(withTimelineLabel)), edges: new DataSet(edges) };
        setStabilizing(true);
        const fixedLayout = !!(rings || timelineAxis);
        const options = fixedLayout ? { ...graphOptions, physics: false } : graphOptions;
        const network = new Network(containerRef.current, data, options);
        networkRef.current = network;
        hiddenRef.current = new Set();
        dataRef.current = data;

        network.on("click", ({ nodes: clicked }) => {
            onNodeClickRef.current(clicked.length > 0 ? clicked[0] : null);
        });

        if (fixedLayout) {
            if (rings) {
                network.on("beforeDrawing", ctx => drawRings(ctx, rings));
            } else {
                network.on("beforeDrawing", ctx => drawTimelineAxis(ctx, timelineAxis, currentDateRef.current));
            }
            network.fit();
            setStabilizing(false);
            onLayoutDoneRef.current?.(nodes);
        } else {
            network.on("stabilizationIterationsDone", () => {
                // Freeze the layout so the graph stops using CPU once it is drawn
                network.setOptions({ physics: false });
                network.fit();
                setStabilizing(false);
                onLayoutDoneRef.current?.(nodes);
            });
        }

        return () => network.destroy();
    }, [nodes, edges, rings, timelineAxis]);

    // Move the dashed date line with the timeline slider
    useEffect(() => {
        if (timelineAxis) {
            networkRef.current?.redraw();
        }
    }, [currentDate, timelineAxis]);

    useEffect(() => {
        const network = networkRef.current;
        const data = dataRef.current;
        if (!network || !data) return;
        const faded = id => !!focus && !focus.cluster.has(id);
        data.nodes.update(nodes.map(node => nodeStyle(node, faded(node.id))));
        data.edges.update(edges.map(edge => edgeStyle(edge, faded(edge.from))));
        if (focus) {
            network.selectNodes([focus.id]);
        } else {
            network.unselectAll();
        }
    }, [focus, nodes, edges]);

    // Only update what changed, the timeline moves step by step
    useEffect(() => {
        const data = dataRef.current;
        if (!data) return;
        const hidden = new Set(
            visibleIds ? nodes.filter(node => !visibleIds.has(node.id)).map(node => node.id) : []
        );
        const previous = hiddenRef.current;
        const changedNodes = nodes.filter(node => hidden.has(node.id) !== previous.has(node.id));
        data.nodes.update(changedNodes.map(node => ({ id: node.id, hidden: hidden.has(node.id) })));
        const edgeHidden = (set, edge) => set.has(edge.from) || set.has(edge.to);
        const changedEdges = edges.filter(edge => edgeHidden(hidden, edge) !== edgeHidden(previous, edge));
        data.edges.update(changedEdges.map(edge => ({ id: edge.id, hidden: edgeHidden(hidden, edge) })));
        hiddenRef.current = hidden;
    }, [visibleIds, nodes, edges]);

    useEffect(() => {
        const network = networkRef.current;
        const data = dataRef.current;
        if (!network || !data || !zoomRequest) return;
        const ids = zoomRequest.ids.filter(id => data.nodes.get(id));
        if (!ids.length) return;
        const animation = { duration: 500, easingFunction: "easeInOutQuad" };
        if (ids.length === 1) {
            network.focus(ids[0], { scale: Math.max(network.getScale(), 1.2), animation });
        } else {
            network.fit({ nodes: ids, animation });
        }
    }, [zoomRequest]);

    return (
        <>
            {stabilizing && <Loader message={i18n.t("Building relationship graph...")} />}
            <div ref={containerRef} style={{ width: "100%", height: "100%" }} />
        </>
    );
};
