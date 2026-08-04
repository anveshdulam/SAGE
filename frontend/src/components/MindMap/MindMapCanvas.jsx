import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Handle,
  Position,
  getNodesBounds,
  getViewportForBounds,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { X, Download, Loader2 } from 'lucide-react';
import { toPng } from 'html-to-image';
import * as dagre from 'dagre';
import toast from 'react-hot-toast';

// Custom Node for Premium Styling
const CustomNode = ({ data }) => {
  const isRoot = data.type === 'root';
  const isMain = data.type === 'main';
  
  return (
    <div className={`mindmap-node ${isRoot ? 'node-root' : isMain ? 'node-main' : 'node-sub'}`}>
      <Handle type="target" position={Position.Top} className="handle-top" />
      <div className="node-content">
        <strong>{data.label}</strong>
      </div>
      <Handle type="source" position={Position.Bottom} className="handle-bottom" />
    </div>
  );
};

export default function MindMapCanvas({ notebookId, onGenerate, mindmapData, isGenerating, theme }) {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedNodeDetails, setSelectedNodeDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const nodeTypes = useMemo(() => ({
    custom: CustomNode,
  }), []);

  const getLayoutedElements = (rawNodes, rawEdges, direction = 'TB') => {
    const dagreGraph = new dagre.graphlib.Graph();
    dagreGraph.setDefaultEdgeLabel(() => ({}));

    const nodeWidth = 200;
    const nodeHeight = 60;

    dagreGraph.setGraph({ rankdir: direction, nodesep: 100, edgesep: 50, ranksep: 100 });

    const newNodes = rawNodes.map((n, idx) => ({
      id: String(n.id ?? `node-${idx}`),
      type: 'custom',
      data: { label: String(n.label ?? ''), type: String(n.type ?? '') },
      position: { x: 0, y: 0 } // default, will be overwritten by dagre
    }));

    newNodes.forEach((node) => {
      dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
    });

    rawEdges.forEach((edge) => {
      dagreGraph.setEdge(edge.source, edge.target);
    });

    dagre.layout(dagreGraph);

    newNodes.forEach((node) => {
      const nodeWithPosition = dagreGraph.node(node.id);
      
      // Shift anchor to top left
      node.position = {
        x: nodeWithPosition.x - nodeWidth / 2,
        y: nodeWithPosition.y - nodeHeight / 2,
      };
    });

    return { nodes: newNodes, edges: rawEdges };
  };

  useEffect(() => {
    if (mindmapData && mindmapData.nodes && mindmapData.edges) {
      const mappedEdges = mindmapData.edges.map(e => ({
          id: String(e.id ?? `e-${e.source}-${e.target}`),
          source: String(e.source),
          target: String(e.target),
          label: e.label ? String(e.label) : undefined,
          type: 'smoothstep',
          animated: true,
          style: { stroke: 'var(--primary)', strokeWidth: 2 }
      }));

      try {
        const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(
          mindmapData.nodes,
          mappedEdges
        );

        setNodes(layoutedNodes);
        setEdges(layoutedEdges);
      } catch (err) {
        console.error("Dagre Layout Error:", err);
        toast.error("Failed to layout the mind map. The AI may have generated invalid connections.");
        // Set unlayouted nodes as fallback
        setNodes(mindmapData.nodes.map((n, i) => ({
          id: String(n.id || i),
          type: 'custom',
          data: { label: n.label, type: n.type },
          position: { x: i * 10, y: i * 10 }
        })));
        setEdges(mappedEdges);
      }
    }
  }, [mindmapData, setNodes, setEdges]);

  const onConnect = useCallback((params) => setEdges((eds) => addEdge(params, eds)), [setEdges]);

  const onNodeClick = async (event, node) => {
    setSelectedNodeDetails(null);
    setLoadingDetails(true);
    setShowModal(true);

    try {
      const nodeLabel = node.data?.label || '';
      const encodedLabel = encodeURIComponent(nodeLabel);
      const res = await fetch(`/api/notebooks/${notebookId}/mindmap/node-details?label=${encodedLabel}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedNodeDetails(data.details);
      } else {
        // Fallback to path endpoint
        const fallbackRes = await fetch(`/api/notebooks/${notebookId}/mindmap/node/${encodedLabel}`);
        if (fallbackRes.ok) {
          const fbData = await fallbackRes.json();
          setSelectedNodeDetails(fbData.details);
        } else {
          setSelectedNodeDetails("Failed to load details. Please try again.");
        }
      }
    } catch (err) {
      console.error("Error fetching node details:", err);
      setSelectedNodeDetails("Error loading details.");
    } finally {
      setLoadingDetails(false);
    }
  };

  if (!mindmapData && !isGenerating) {
    return (
      <div className="empty-state">
        <h3 className="page-subtitle">No Mind Map Generated</h3>
        <p className="dropzone-desc" style={{marginTop: '1rem', marginBottom: '2rem'}}>
          Visualize the concepts and relationships in your notes.
        </p>
        <button className="btn-primary" onClick={onGenerate}>
          Generate Mind Map
        </button>
      </div>
    );
  }

  if (isGenerating) {
    return (
      <div className="empty-state">
        <svg className="spinner" viewBox="0 0 50 50">
          <circle className="path" cx="25" cy="25" r="20" fill="none" strokeWidth="5"></circle>
        </svg>
        <p style={{marginTop: '1rem'}}>Analyzing document and building knowledge graph...</p>
      </div>
    );
  }

  const handleExportPNG = async () => {
    if (!nodes || nodes.length === 0) {
      toast.error('No mind map nodes available to export');
      return;
    }

    const viewportElem = document.querySelector('.react-flow__viewport');
    if (!viewportElem) {
      toast.error('Could not locate canvas viewport');
      return;
    }

    setIsExporting(true);
    try {
      // 1. Calculate the exact tight bounding box of ALL nodes across the entire mind map
      const nodesBounds = getNodesBounds(nodes);
      const padding = 48;
      const imageWidth = Math.ceil(nodesBounds.width + padding * 2);
      const imageHeight = Math.ceil(nodesBounds.height + padding * 2);

      // 2. Compute transform viewport to encompass every node completely and tightly
      const viewport = getViewportForBounds(
        nodesBounds,
        imageWidth,
        imageHeight,
        0.5,
        2.0,
        padding
      );

      // 3. Export the entire canvas with ultra clarity (3x pixel ratio)
      const dataUrl = await toPng(viewportElem, {
        backgroundColor: theme === 'dark' ? '#070b13' : '#ffffff',
        width: imageWidth,
        height: imageHeight,
        pixelRatio: 3,
        style: {
          width: `${imageWidth}px`,
          height: `${imageHeight}px`,
          transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
        },
      });

      const link = document.createElement('a');
      link.download = `sage_mindmap_${new Date().toISOString().slice(0, 10)}.png`;
      link.href = dataUrl;
      link.click();
      toast.success('Entire mind map exported as high-res PNG!');
    } catch (err) {
      console.error('Error exporting entire mind map PNG:', err);
      toast.error('Failed to export mind map');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div style={{ width: '100%', height: '100%', minHeight: '600px', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '1rem', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
          <button 
            className="btn-secondary cursor-pointer" 
            onClick={handleExportPNG} 
            disabled={isExporting}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            {isExporting ? (
              <>
                <Loader2 size={16} className="animate-spin text-primary" /> Exporting Full Map...
              </>
            ) : (
              <>
                <Download size={16} /> Export Full Mind Map (PNG)
              </>
            )}
          </button>
          <button className="btn-secondary cursor-pointer" onClick={onGenerate}>Regenerate</button>
      </div>
      <div style={{ flex: 1, borderRadius: 'var(--radius-lg)', overflow: 'hidden', border: '1px solid var(--border)', position: 'relative' }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeClick={onNodeClick}
          nodeTypes={nodeTypes}
          fitView
          colorMode={theme === 'light' ? 'light' : 'dark'}
        >
          <Controls />
          <MiniMap 
            nodeColor={(n) => {
                if (n.data?.type === 'root') return '#6366F1'; // primary
                if (n.data?.type === 'main') return '#A855F7'; // accent
                return '#9CA3AF'; // text-muted
            }} 
            maskColor={theme === 'light' ? 'rgba(255,255,255,0.8)' : 'rgba(11, 14, 20, 0.8)'}
          />
          <Background variant="dots" gap={12} size={1} color={theme === 'light' ? '#ccc' : 'rgba(255,255,255,0.1)'} />
        </ReactFlow>

        {/* Node Details Modal */}
        {showModal && (
          <div style={{
            position: 'absolute', inset: 0, zIndex: 1000, 
            background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <div className="tool-card" style={{ 
              width: '90%', maxWidth: '600px', maxHeight: '80%', overflowY: 'auto',
              background: 'var(--bg-surface)', border: '1px solid var(--border)',
              position: 'relative' 
            }}>
              <button 
                onClick={() => setShowModal(false)} 
                style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={24} />
              </button>
              
              {loadingDetails ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '3rem 1rem' }}>
                   <svg className="spinner" viewBox="0 0 50 50">
                    <circle className="path" cx="25" cy="25" r="20" fill="none" strokeWidth="5"></circle>
                  </svg>
                  <p style={{ marginTop: '1rem', color: 'var(--text-muted)' }}>Extracting definitions, formulas, and examples...</p>
                </div>
              ) : (
                <div className="prose prose-sm dark:prose-invert" style={{ maxWidth: '100%', paddingRight: '1rem' }}>
                  <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                    {selectedNodeDetails || "No details available."}
                  </ReactMarkdown>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
