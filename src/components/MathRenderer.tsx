// src/components/MathRenderer.tsx
import React from 'react';
import 'katex/dist/katex.min.css';
import { ASTNode, NodeId } from '../utils/mathParser';
import InteractiveMathNode from './InteractiveMathNode';

interface MathRendererProps {
  expression: ASTNode; 
  className?: string;
  /** render in display (block) mode by default; pass displayMode={false} to render inline */
  displayMode?: boolean;
  onNodeClick: (nodeId: NodeId) => void; 
  onNodeDrop: (draggedNodeId: NodeId, targetNodeId: NodeId) => void; 
  selectedNodeId?: NodeId; 
  distributiveCandidateId?: NodeId; // New prop for distributive candidate
}

export function MathRenderer({
  expression,
  className = '',
  displayMode = true,
  onNodeClick,
  onNodeDrop, 
  selectedNodeId, 
  distributiveCandidateId, // Destructure new prop
}: MathRendererProps) {
  if (!expression) {
    return <div className={`math-placeholder ${className}`}>Enter LaTeX expression</div>;
  }

  return (
    <div className={`math-renderer ${className}`} aria-live="polite">
      <InteractiveMathNode 
        node={expression} 
        onNodeClick={onNodeClick} 
        onNodeDrop={onNodeDrop} 
        displayMode={displayMode} 
        selectedNodeId={selectedNodeId} 
        isDistributiveCandidate={expression.id === distributiveCandidateId} // Pass down prop
      />
    </div>
  );
}

export default MathRenderer;

