import React, { useState } from 'react';
import { BlockMath, InlineMath } from 'react-katex';
import { ASTNode, NumberNode, VariableNode, OperatorNode, FractionNode, ParenthesizedNode, NodeId, convertAstToLatex } from '../utils/mathParser';

interface InteractiveMathNodeProps {
  node: ASTNode;
  onNodeClick: (nodeId: NodeId) => void;
  onNodeDrop: (draggedNodeId: NodeId, targetNodeId: NodeId) => void; 
  displayMode?: boolean; 
  selectedNodeId?: NodeId; 
  isDistributiveCandidate?: boolean; // New prop to indicate if it's a distributive candidate
}

const InteractiveMathNode: React.FC<InteractiveMathNodeProps> = ({ node, onNodeClick, onNodeDrop, displayMode, selectedNodeId, isDistributiveCandidate }) => {
  const isSelected = node.id === selectedNodeId;
  const [isDragOver, setIsDragOver] = useState(false);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onNodeClick(node.id);
  };

  const handleDragStart = (e: React.DragEvent) => {
    e.stopPropagation();
    e.dataTransfer.setData("text/plain", node.id);
    // Add a class to the dragged element itself for visual feedback
    e.currentTarget.classList.add('dragging');
  };

  const handleDragEnd = (e: React.DragEvent) => {
    e.currentTarget.classList.remove('dragging');
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); 
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    const draggedNodeId = e.dataTransfer.getData("text/plain");
    if (draggedNodeId && draggedNodeId !== node.id) {
      onNodeDrop(draggedNodeId, node.id);
    }
  };

  const renderChild = (childNode: ASTNode) => (
    <InteractiveMathNode
      node={childNode}
      onNodeClick={onNodeClick}
      onNodeDrop={onNodeDrop}
      displayMode={displayMode}
      selectedNodeId={selectedNodeId}
      isDistributiveCandidate={isDistributiveCandidate} // Pass down prop
    />
  );

  const renderContent = () => {
    switch (node.type) {
      case 'number':
        return <span className="math-node number-node">{(node as NumberNode).value}</span>;
      case 'variable':
        return <span className="math-node variable-node">{(node as VariableNode).name}</span>;
      case 'operator':
        const opNode = node as OperatorNode;
        return (
          <span className="math-node operator-node">
            {renderChild(opNode.left)}
            <span className="operator-symbol">{opNode.operator === '*' ? '\u00D7' : opNode.operator}</span>
            {renderChild(opNode.right)}
          </span>
        );
      case 'fraction':
        const fracNode = node as FractionNode;
        const fracLatex = convertAstToLatex(fracNode);
        return (
          displayMode ? (
            <BlockMath math={fracLatex} errorColor="#cc0000" />
          ) : (
            <InlineMath math={fracLatex} errorColor="#cc0000" />
          )
        );
      case 'parenthesized':
        const parenNode = node as ParenthesizedNode;
        return (
          <span className="math-node parenthesized-node">
            <span className="paren-symbol">(</span>
            {renderChild(parenNode.expression)}
            <span className="paren-symbol">)</span>
          </span>
        );
      default:
        return <span className="math-node">Error: Unknown node type</span>;
    }
  };

  const combinedClassName = `interactive-math-wrapper
    ${isSelected ? 'selected-node' : ''}
    ${isDragOver ? 'drag-over' : ''}
    ${isDistributiveCandidate ? 'distributive-candidate' : ''}
  `;

  return (
    <span
      data-node-id={node.id}
      className={combinedClassName.trim()}
      draggable={true}
      onClick={handleClick}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {renderContent()}
    </span>
  );
};

export default InteractiveMathNode;
