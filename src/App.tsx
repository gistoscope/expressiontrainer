import React, { useState } from 'react';
import { Card } from './components/ui/card';
import { Label } from './components/ui/label';
import { MathRenderer } from './components/MathRenderer';
import { ASTNode, parseLatexToAst, convertAstToLatex, NodeId, OperatorNode, ParenthesizedNode } from './utils/mathParser';
import { simplifyAst } from './utils/mathSimplifier';
import { moveNode, applyDistributiveProperty, findNodeAndParent } from './utils/mathManipulator'; 
import { Alert, AlertDescription } from './components/ui/alert'; 
import { Toaster, toast } from './components/ui/sonner'; 

const DOUBLE_CLICK_TIME_THRESHOLD = 300; // milliseconds

export default function App() {
  const initialLatex = '\\frac{1}{2} + \\frac{1}{3}';
  const [latexExpressionInput, setLatexExpressionInput] = useState(initialLatex);
  const [ast, setAst] = useState<ASTNode>(parseLatexToAst(initialLatex));
  const [parsingError, setParsingError] = useState<string | null>(null); 
  const [selectedNodeId, setSelectedNodeId] = useState<NodeId | undefined>(undefined); 
  const [lastClickedNodeId, setLastClickedNodeId] = useState<NodeId | undefined>(undefined);
  const [lastClickTime, setLastClickTime] = useState<number>(0);
  const [distributiveCandidateId, setDistributiveCandidateId] = useState<NodeId | undefined>(undefined); // New state

  const handleLatexInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newLatex = e.target.value;
    setLatexExpressionInput(newLatex);
    try {
      const newAst = parseLatexToAst(newLatex);
      setAst(newAst);
      setParsingError(null); 
      setDistributiveCandidateId(undefined); // Clear candidate on new input
    } catch (error: any) {
      console.error("Error parsing LaTeX input:", error);
      setParsingError(error.message); 
      setDistributiveCandidateId(undefined); // Clear candidate on error
    }
  };

  const handleNodeClick = (nodeId: NodeId) => {
    const currentTime = Date.now();

    // Check for double-click for distributive property
    if (lastClickedNodeId === nodeId && (currentTime - lastClickTime) < DOUBLE_CLICK_TIME_THRESHOLD) {
      const clickedNodeInfo = findNodeAndParent(ast, nodeId);
      if (clickedNodeInfo && clickedNodeInfo.node.type === 'operator' && 
          ((clickedNodeInfo.node as OperatorNode).operator === '*' || (clickedNodeInfo.node as OperatorNode).operator === '\\cdot')) {
        const newAst = applyDistributiveProperty(ast, nodeId);
        if (newAst !== ast) {
          setAst(newAst);
          toast.success("Distributive property applied!");
        } else {
          toast.info("Distributive property not applicable here.");
        }
      } else {
        const newAst = simplifyAst(ast, nodeId);
        if (newAst !== ast) {
          setAst(newAst);
          toast.success("Expression simplified!");
        } else {
          toast.info("Cannot simplify further.");
        }
      }
      setSelectedNodeId(undefined); 
      setLastClickedNodeId(undefined); 
      setLastClickTime(0);
      setDistributiveCandidateId(undefined); // Clear candidate after action
    } else {
      // Single click behavior
      // Toggle selection
      setSelectedNodeId(nodeId === selectedNodeId ? undefined : nodeId);

      // Check if the clicked node is a distributive candidate
      const clickedNodeInfo = findNodeAndParent(ast, nodeId);
      if (clickedNodeInfo && clickedNodeInfo.node.type === 'operator' &&
          ((clickedNodeInfo.node as OperatorNode).operator === '*' || (clickedNodeInfo.node as OperatorNode).operator === '\\cdot')) {
        const opNode = clickedNodeInfo.node as OperatorNode;
        if ((opNode.left.type === 'parenthesized' && (opNode.left as ParenthesizedNode).expression.type === 'operator') ||
            (opNode.right.type === 'parenthesized' && (opNode.right as ParenthesizedNode).expression.type === 'operator')) {
          setDistributiveCandidateId(nodeId);
        } else {
          setDistributiveCandidateId(undefined);
        }
      } else {
        setDistributiveCandidateId(undefined);
      }

      setLastClickedNodeId(nodeId);
      setLastClickTime(currentTime);
    }
  };

  const handleNodeDrop = (draggedNodeId: NodeId, targetNodeId: NodeId) => {
    const newAst = moveNode(ast, draggedNodeId, targetNodeId);
    if (newAst !== ast) {
      setAst(newAst);
      toast.success("Node moved successfully!");
    } else {
      toast.error("Invalid move.");
    }
    setSelectedNodeId(undefined); 
    setLastClickedNodeId(undefined); 
    setLastClickTime(0);
    setDistributiveCandidateId(undefined); // Clear candidate after drop
  };

  return (
    <div className="flex flex-col items-center min-h-screen bg-gray-100 p-6 space-y-6">
      <Toaster /> 
      {/* Main formula display */}
      <Card className="w-full max-w-2xl p-6 shadow-lg rounded-xl bg-white">
        <MathRenderer 
          expression={ast} 
          onNodeClick={handleNodeClick} 
          onNodeDrop={handleNodeDrop} 
          selectedNodeId={selectedNodeId} 
          distributiveCandidateId={distributiveCandidateId} // Pass new prop
          className="text-3xl font-bold text-center" 
        />
      </Card>

      {/* Input area for manual LaTeX */}
      <Card className="w-full max-w-2xl p-6 shadow-md rounded-xl bg-gray-50">
        <Label htmlFor="latex-input" className="mb-2 block text-gray-700">
          Enter LaTeX expression here:
        </Label>
        <textarea
          id="latex-input"
          value={latexExpressionInput}
          onChange={handleLatexInput}
          placeholder="Enter LaTeX expression here"
          className="w-full h-24 p-4 border-2 border-gray-200 focus:outline-none transition-colors bg-gray-50 font-mono text-sm rounded-md"
        />
        {parsingError && (
          <Alert variant="destructive" className="mt-4">
            <AlertDescription>{parsingError}</AlertDescription>
          </Alert>
        )}
      </Card>
    </div>
  );
}
