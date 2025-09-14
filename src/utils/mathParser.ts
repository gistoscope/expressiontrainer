import { v4 as uuid } from 'uuid';

export type NodeId = string;

export interface BaseNode {
  id: NodeId;
  type: string;
}

export interface NumberNode extends BaseNode {
  type: 'number';
  value: number;
}

export interface VariableNode extends BaseNode {
  type: 'variable';
  name: string;
}

export interface OperatorNode extends BaseNode {
  type: 'operator';
  operator: string;
  left: ASTNode;
  right: ASTNode;
}

export interface FractionNode extends BaseNode {
  type: 'fraction';
  numerator: ASTNode;
  denominator: ASTNode;
}

export interface ParenthesizedNode extends BaseNode {
  type: 'parenthesized';
  expression: ASTNode;
}

export type ASTNode =
  | NumberNode
  | VariableNode
  | OperatorNode
  | FractionNode
  | ParenthesizedNode;

export enum TokenType {
  NUMBER = 'NUMBER',
  VARIABLE = 'VARIABLE',
  PLUS = 'PLUS',
  MINUS = 'MINUS',
  MULTIPLY = 'MULTIPLY',
  DIVIDE = 'DIVIDE',
  FRACTION = 'FRACTION',
  LPAREN = 'LPAREN',
  RPAREN = 'RPAREN',
  LBRACE = 'LBRACE',
  RBRACE = 'RBRACE',
  EOF = 'EOF',
}

export interface Token {
  type: TokenType;
  value?: string;
}

export class Tokenizer {
  private input: string;
  private pos: number;
  private tokens: Token[];

  constructor(input: string) {
    this.input = input;
    this.pos = 0;
    this.tokens = [];
  }

  tokenize(): Token[] {
    while (this.pos < this.input.length) {
      const char = this.input[this.pos];

      if (/\s/.test(char)) {
        this.pos++;
        continue;
      }

      if (/\d/.test(char)) {
        this.tokens.push(this.readNumber());
        continue;
      }

      if (/[a-zA-Z]/.test(char)) {
        this.tokens.push(this.readVariable());
        continue;
      }

      switch (char) {
        case '+':
          this.tokens.push({ type: TokenType.PLUS, value: '+' });
          this.pos++;
          break;
        case '-':
          this.tokens.push({ type: TokenType.MINUS, value: '-' });
          this.pos++;
          break;
        case '*':
          this.tokens.push({ type: TokenType.MULTIPLY, value: '*' });
          this.pos++;
          break;
        case '/':
          this.tokens.push({ type: TokenType.DIVIDE, value: '/' });
          this.pos++;
          break;
        case '(':
          this.tokens.push({ type: TokenType.LPAREN, value: '(' });
          this.pos++;
          break;
        case ')':
          this.tokens.push({ type: TokenType.RPAREN, value: ')' });
          this.pos++;
          break;
        case '{':
          this.tokens.push({ type: TokenType.LBRACE, value: '{' });
          this.pos++;
          break;
        case '}':
          this.tokens.push({ type: TokenType.RBRACE, value: '}' });
          this.pos++;
          break;
        case '\\':
          if (this.input.substring(this.pos, this.pos + 5) === '\\frac') {
            this.tokens.push({ type: TokenType.FRACTION, value: '\\frac' });
            this.pos += 5;
          } else if (this.input.substring(this.pos, this.pos + 5) === '\\cdot') {
            this.tokens.push({ type: TokenType.MULTIPLY, value: '\\cdot' });
            this.pos += 5;
          } else {
            throw new Error(`Unknown LaTeX command at position ${this.pos}`);
          }
          break;
        default:
          throw new Error(`Unexpected character: ${char} at position ${this.pos}`);
      }
    }
    this.tokens.push({ type: TokenType.EOF });
    return this.tokens;
  }

  private readNumber(): Token {
    let start = this.pos;
    while (this.pos < this.input.length && /\d/.test(this.input[this.pos])) {
      this.pos++;
    }
    if (this.input[this.pos] === '.') {
      this.pos++;
      while (this.pos < this.input.length && /\d/.test(this.input[this.pos])) {
        this.pos++;
      }
    }
    return { type: TokenType.NUMBER, value: this.input.substring(start, this.pos) };
  }

  private readVariable(): Token {
    let start = this.pos;
    while (this.pos < this.input.length && /[a-zA-Z]/.test(this.input[this.pos])) {
      this.pos++;
    }
    return { type: TokenType.VARIABLE, value: this.input.substring(start, this.pos) };
  }
}

export class Parser {
  private tokens: Token[];
  private currentTokenIndex: number;

  constructor(tokens: Token[]) {
    this.tokens = tokens;
    this.currentTokenIndex = 0;
  }

  private get currentToken(): Token {
    return this.tokens[this.currentTokenIndex];
  }

  private advance(): void {
    this.currentTokenIndex++;
  }

  private consume(type: TokenType, errorMessage?: string): Token {
    const token = this.currentToken;
    if (token.type === type) {
      this.advance();
      return token;
    }
    throw new Error(errorMessage || `Expected token type ${type}, but got ${token.type}`);
  }

  private peek(offset: number = 0): Token {
    return this.tokens[this.currentTokenIndex + offset];
  }

  parse(): ASTNode {
    const node = this.expression();
    this.consume(TokenType.EOF, "Unexpected tokens at the end of the expression.");
    return node;
  }

  // Handles addition and subtraction
  private expression(): ASTNode {
    let node = this.term();

    while (this.currentToken.type === TokenType.PLUS || this.currentToken.type === TokenType.MINUS) {
      const operatorToken = this.currentToken;
      this.advance();
      const right = this.term();
      node = {
        id: uuid(),
        type: 'operator',
        operator: operatorToken.value!,
        left: node,
        right: right,
      } as OperatorNode;
    }
    return node;
  }

  // Handles multiplication and division
  private term(): ASTNode {
    let node = this.factor();

    while (this.currentToken.type === TokenType.MULTIPLY || this.currentToken.type === TokenType.DIVIDE) {
      const operatorToken = this.currentToken;
      this.advance();
      const right = this.factor();
      node = {
        id: uuid(),
        type: 'operator',
        operator: operatorToken.value!,
        left: node,
        right: right,
      } as OperatorNode;
    }
    return node;
  }

  // Handles numbers, variables, parenthesized expressions, and fractions
  private factor(): ASTNode {
    const token = this.currentToken;

    if (token.type === TokenType.NUMBER) {
      this.consume(TokenType.NUMBER);
      return { id: uuid(), type: 'number', value: parseFloat(token.value!) } as NumberNode;
    }

    if (token.type === TokenType.VARIABLE) {
      this.consume(TokenType.VARIABLE);
      return { id: uuid(), type: 'variable', name: token.value! } as VariableNode;
    }

    if (token.type === TokenType.LPAREN) {
      this.consume(TokenType.LPAREN);
      const expression = this.expression();
      this.consume(TokenType.RPAREN, "Expected ')' after parenthesized expression.");
      return { id: uuid(), type: 'parenthesized', expression: expression } as ParenthesizedNode;
    }

    if (token.type === TokenType.FRACTION) {
      this.consume(TokenType.FRACTION); // Consume '\frac'
      this.consume(TokenType.LBRACE, "Expected '{' for numerator of fraction.");
      const numerator = this.expression();
      this.consume(TokenType.RBRACE, "Expected '}' after numerator of fraction.");
      this.consume(TokenType.LBRACE, "Expected '{' for denominator of fraction.");
      const denominator = this.expression();
      this.consume(TokenType.RBRACE, "Expected '}' after denominator of fraction.");
      return { id: uuid(), type: 'fraction', numerator, denominator } as FractionNode;
    }

    throw new Error(`Unexpected token type: ${token.type} with value ${token.value} at index ${this.currentTokenIndex}`);
  }
}

export function parseLatexToAst(latex: string): ASTNode {
  const tokenizer = new Tokenizer(latex);
  const tokens = tokenizer.tokenize();
  const parser = new Parser(tokens);
  return parser.parse();
}

export function convertAstToLatex(node: ASTNode): string {
  switch (node.type) {
    case 'number':
      return (node as NumberNode).value.toString();
    case 'variable':
      return (node as VariableNode).name;
    case 'operator':
      const operatorNode = node as OperatorNode;
      const leftLatex = convertAstToLatex(operatorNode.left);
      const rightLatex = convertAstToLatex(operatorNode.right);
      // Add parentheses around operands of lower precedence to maintain mathematical correctness
      const needsLeftParen = operatorNode.left.type === 'operator' && 
                             getPrecedence((operatorNode.left as OperatorNode).operator) < getPrecedence(operatorNode.operator);
      const needsRightParen = operatorNode.right.type === 'operator' && 
                              getPrecedence((operatorNode.right as OperatorNode).operator) < getPrecedence(operatorNode.operator);

      const op = operatorNode.operator === '*' ? '\\cdot' : operatorNode.operator;

      return `${needsLeftParen ? `(${leftLatex})` : leftLatex} ${op} ${needsRightParen ? `(${rightLatex})` : rightLatex}`;
    case 'fraction':
      const fractionNode = node as FractionNode;
      const numeratorLatex = convertAstToLatex(fractionNode.numerator);
      const denominatorLatex = convertAstToLatex(fractionNode.denominator);
      return `\\frac{${numeratorLatex}}{${denominatorLatex}}`;
    case 'parenthesized':
      return `(${convertAstToLatex((node as ParenthesizedNode).expression)})`;
    default:
      throw new Error(`Unknown AST node type: ${node.type}`);
  }
}

// Helper to define operator precedence
function getPrecedence(operator: string): number {
  switch (operator) {
    case '+':
    case '-':
      return 1;
    case '*':
    case '/':
    case '\\cdot':
      return 2;
    default:
      return 0;
  }
}
