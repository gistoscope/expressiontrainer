import { ASTNode, NodeId, NumberNode, OperatorNode, FractionNode } from './mathParser';
import { v4 as uuid } from 'uuid';

/**
 * Recursively traverses the AST and simplifies the node identified by clickedNodeId.
 * Only simplifies operator nodes where both operands are numbers.
 * Returns a new AST with the simplified node, or the original AST if no simplification occurs.
 */
export function simplifyAst(ast: ASTNode, clickedNodeId: NodeId): ASTNode {
  // Helper function to create a new node (for immutability)
  const createNode = (originalNode: ASTNode, updates: Partial<ASTNode>): ASTNode => {
    return { ...originalNode, ...updates, id: uuid() }; // Generate new ID for modified node
  };

  const traverseAndSimplify = (node: ASTNode): ASTNode => {
    if (node.id === clickedNodeId && node.type === 'operator') {
      const operatorNode = node as OperatorNode;
      const left = operatorNode.left;
      const right = operatorNode.right;

      if (left.type === 'number' && right.type === 'number') {
        const leftValue = (left as NumberNode).value;
        const rightValue = (right as NumberNode).value;
        let result: number;

        switch (operatorNode.operator) {
          case '+':
            result = leftValue + rightValue;
            break;
          case '-':
            result = leftValue - rightValue;
            break;
          case '*':
          case '\\cdot':
            result = leftValue * rightValue;
            break;
          case '/':
            if (rightValue === 0) {
              // Handle division by zero error, for now, don't simplify
              return node; 
            }
            result = leftValue / rightValue;
            break;
          default:
            return node; // Unknown operator, don't simplify
        }
        return createNode(node, { type: 'number', value: result }) as NumberNode;
      }
      // For fractions, if both numerator and denominator are numbers, simplify it to a number if it is divisible otherwise return it as a fraction node
      else if (left.type === 'fraction' && right.type === 'fraction') {
        const leftFrac = left as FractionNode;
        const rightFrac = right as FractionNode;

        if (leftFrac.numerator.type === 'number' && leftFrac.denominator.type === 'number' &&
            rightFrac.numerator.type === 'number' && rightFrac.denominator.type === 'number') {
          const num1 = (leftFrac.numerator as NumberNode).value;
          const den1 = (leftFrac.denominator as NumberNode).value;
          const num2 = (rightFrac.numerator as NumberNode).value;
          const den2 = (rightFrac.denominator as NumberNode).value;

          let newNumerator: number;
          let newDenominator: number;

          switch (operatorNode.operator) {
            case '+':
              newNumerator = num1 * den2 + num2 * den1;
              newDenominator = den1 * den2;
              break;
            case '-':
              newNumerator = num1 * den2 - num2 * den1;
              newDenominator = den1 * den2;
              break;
            case '*':
            case '\\cdot':
              newNumerator = num1 * num2;
              newDenominator = den1 * den2;
              break;
            case '/':
              if (num2 === 0) return node; // Division by zero
              newNumerator = num1 * den2;
              newDenominator = den1 * num2;
              break;
            default:
              return node;
          }
          // Simplify the resulting fraction
          const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
          const commonDivisor = gcd(Math.abs(newNumerator), Math.abs(newDenominator));

          if (newDenominator / commonDivisor === 1) {
            return createNode(node, { type: 'number', value: newNumerator / commonDivisor }) as NumberNode;
          } else {
            return createNode(node, {
              type: 'fraction',
              numerator: createNode(left, { type: 'number', value: newNumerator / commonDivisor }) as NumberNode,
              denominator: createNode(right, { type: 'number', value: newDenominator / commonDivisor }) as NumberNode,
            }) as FractionNode;
          }
        }
      }
    }

    // Recursively simplify children
    switch (node.type) {
      case 'operator':
        return createNode(node, {
          left: traverseAndSimplify((node as OperatorNode).left),
          right: traverseAndSimplify((node as OperatorNode).right),
        }) as OperatorNode;
      case 'fraction':
        return createNode(node, {
          numerator: traverseAndSimplify((node as FractionNode).numerator),
          denominator: traverseAndSimplify((node as FractionNode).denominator),
        }) as FractionNode;
      case 'parenthesized':
        return createNode(node, {
          expression: traverseAndSimplify((node as ParenthesizedNode).expression),
        }) as ParenthesizedNode;
      default:
        return node; // Numbers and Variables are leaf nodes or not directly simplifiable this way
    }
  };

  return traverseAndSimplify(ast);
}
