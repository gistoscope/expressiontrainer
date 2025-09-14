import { ASTNode, NodeId, NumberNode, OperatorNode, VariableNode, FractionNode, ParenthesizedNode } from './mathParser';
import { v4 as uuid } from 'uuid';

export interface NodeInfo {
  node: ASTNode;
  parent: ASTNode | null; // Parent can be any ASTNode type now
  parentKey: 'left' | 'right' | 'numerator' | 'denominator' | 'expression' | null;
}

/**
 * Recursively finds a node and its direct parent in the AST.
 * @param ast The current AST or sub-tree to search.
 * @param targetNodeId The ID of the node to find.
 * @param parent The parent node of the current AST/sub-tree.
 * @param parentKey The key by which the current AST/sub-tree is held by its parent.
 * @returns An object containing the found node, its parent, and the parentKey, or null if not found.
 */
export function findNodeAndParent(ast: ASTNode, targetNodeId: NodeId, parent: ASTNode | null = null, parentKey: NodeInfo["parentKey"] = null): NodeInfo | null {
  if (ast.id === targetNodeId) {
    return { node: ast, parent, parentKey };
  }

  switch (ast.type) {
    case 'operator':
      const opNode = ast as OperatorNode;
      let result = findNodeAndParent(opNode.left, targetNodeId, opNode, 'left');
      if (result) return result;
      result = findNodeAndParent(opNode.right, targetNodeId, opNode, 'right');
      if (result) return result;
      break;
    case 'fraction':
      const fracNode = ast as FractionNode;
      result = findNodeAndParent(fracNode.numerator, targetNodeId, fracNode, 'numerator');
      if (result) return result;
      result = findNodeAndParent(fracNode.denominator, targetNodeId, fracNode, 'denominator');
      if (result) return result;
      break;
    case 'parenthesized':
      const parenNode = ast as ParenthesizedNode;
      result = findNodeAndParent(parenNode.expression, targetNodeId, parenNode, 'expression');
      if (result) return result;
      break;
  }
  return null;
}

/**
 * Recursively creates a deep copy of the AST, allowing for updates at specific nodes.
 * Only generates new IDs for nodes that are directly updated or are ancestors of an updated node.
 * @param node The current node to clone.
 * @param updateId The ID of the node to update.
 * @param newNode The new node to replace the updated node.
 * @returns A new ASTNode with the specified update.
 */
function cloneAndUpdate(node: ASTNode, updateId: NodeId, newNode: ASTNode): ASTNode {
  if (node.id === updateId) {
    return newNode;
  }

  let clonedNode: ASTNode = { ...node }; // Start with a shallow copy
  let childrenChanged = false;

  switch (clonedNode.type) {
    case 'operator':
      const opNode = clonedNode as OperatorNode;
      const newLeft = cloneAndUpdate(opNode.left, updateId, newNode);
      const newRight = cloneAndUpdate(opNode.right, updateId, newNode);
      if (newLeft.id !== opNode.left.id || newRight.id !== opNode.right.id) {
        (clonedNode as OperatorNode).left = newLeft;
        (clonedNode as OperatorNode).right = newRight;
        childrenChanged = true;
      }
      break;
    case 'fraction':
      const fracNode = clonedNode as FractionNode;
      const newNumerator = cloneAndUpdate(fracNode.numerator, updateId, newNode);
      const newDenominator = cloneAndUpdate(fracNode.denominator, updateId, newNode);
      if (newNumerator.id !== fracNode.numerator.id || newDenominator.id !== fracNode.denominator.id) {
        (clonedNode as FractionNode).numerator = newNumerator;
        (clonedNode as FractionNode).denominator = newDenominator;
        childrenChanged = true;
      }
      break;
    case 'parenthesized':
      const parenNode = clonedNode as ParenthesizedNode;
      const newExpression = cloneAndUpdate(parenNode.expression, updateId, newNode);
      if (newExpression.id !== parenNode.expression.id) {
        (clonedNode as ParenthesizedNode).expression = newExpression;
        childrenChanged = true;
      }
      break;
  }

  // If any child was updated, or if this node is the one being updated directly, generate a new ID
  if (childrenChanged || clonedNode.id === updateId) {
    clonedNode = { ...clonedNode, id: uuid() };
  }

  return clonedNode;
}

/**
 * Moves a dragged node to a target node's position within the AST.
 * @param ast The original AST.
 * @param draggedNodeId The ID of the node being dragged.
 * @param targetNodeId The ID of the node to drop onto.
 * @returns A new AST with the moved node, or the original AST if the move is invalid or not supported.
 */
export function moveNode(ast: ASTNode, draggedNodeId: NodeId, targetNodeId: NodeId): ASTNode {
  if (draggedNodeId === targetNodeId) return ast; // Cannot drag onto itself

  const draggedInfo = findNodeAndParent(ast, draggedNodeId);
  const targetInfo = findNodeAndParent(ast, targetNodeId);

  if (!draggedInfo || !targetInfo) return ast; // Nodes not found

  const draggedNode = draggedInfo.node;
  const draggedParent = draggedInfo.parent;

  // --- Legality Checks ---
  // Basic check: prevent an operator from being dropped onto a simple number/variable directly
  if ((targetInfo.node.type === 'number' || targetInfo.node.type === 'variable') && 
      (draggedNode.type === 'operator' || draggedNode.type === 'fraction' || draggedNode.type === 'parenthesized')) {
    // Allow replacement of number/variable by complex expression only if it's the entire number/variable
    // For now, let's be strict and disallow this to simplify.
    return ast; 
  }

  // Step 1: Remove the dragged node from its original position
  let astAfterRemoval = ast;
  if (draggedParent) {
    // Replace the dragged node with a neutral element or restructure if necessary
    // For now, let's replace with a placeholder '0' and then enhance this.
    const placeholderNode: NumberNode = { id: uuid(), type: 'number', value: 0 };
    astAfterRemoval = cloneAndUpdate(ast, draggedNode.id, placeholderNode);
  } else if (ast.id === draggedNode.id) {
    // If the dragged node is the root itself, replace with a placeholder for now.
    // The new root will be set in Step 2.
    astAfterRemoval = { id: uuid(), type: 'number', value: 0 } as NumberNode;
  }

  // Step 2: Insert the dragged node into the target node's position
  const newAst = cloneAndUpdate(astAfterRemoval, targetNode.id, draggedNode);

  return newAst;
}

export function applyDistributiveProperty(ast: ASTNode, operatorNodeId: NodeId): ASTNode {
    const opInfo = findNodeAndParent(ast, operatorNodeId);

    if (!opInfo || opInfo.node.type !== 'operator' ||
        (opInfo.node as OperatorNode).operator !== '*' && (opInfo.node as OperatorNode).operator !== '\\cdot') {
        return ast; // Not a multiplication operator
    }

    const multOpNode = opInfo.node as OperatorNode;
    let multiplier: ASTNode | undefined;
    let parenthesizedExpression: ParenthesizedNode | undefined;

    if (multOpNode.left.type === 'parenthesized') {
        parenthesizedExpression = multOpNode.left as ParenthesizedNode;
        multiplier = multOpNode.right;
    } else if (multOpNode.right.type === 'parenthesized') {
        parenthesizedExpression = multOpNode.right as ParenthesizedNode;
        multiplier = multOpNode.left;
    }

    if (!multiplier || !parenthesizedExpression || parenthesizedExpression.expression.type !== 'operator') {
        return ast; // Distributive property not applicable
    }

    const innerOpNode = parenthesizedExpression.expression as OperatorNode;

    // Only distribute over addition or subtraction for now
    if (innerOpNode.operator !== '+' && innerOpNode.operator !== '-') {
        return ast;
    }

    // Create new distributed terms
    const distributedLeft: OperatorNode = {
        id: uuid(),
        type: 'operator',
        operator: multOpNode.operator,
        left: { ...multiplier, id: uuid() }, // Clone multiplier
        right: { ...innerOpNode.left, id: uuid() }, // Clone inner left
    };

    const distributedRight: OperatorNode = {
        id: uuid(),
        type: 'operator',
        operator: multOpNode.operator,
        left: { ...multiplier, id: uuid() }, // Clone multiplier
        right: { ...innerOpNode.right, id: uuid() }, // Clone inner right
    };

    // Construct the new expression: (multiplier * innerLeft) + (multiplier * innerRight)
    const newExpression: OperatorNode = {
        id: uuid(),
        type: 'operator',
        operator: innerOpNode.operator,
        left: distributedLeft,
        right: distributedRight,
    };

    return cloneAndUpdate(ast, multOpNode.id, newExpression);
}
