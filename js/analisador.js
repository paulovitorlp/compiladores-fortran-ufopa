(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.FortranAnalyzer = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const KEYWORDS = new Set([
    'PROGRAM', 'END', 'IMPLICIT', 'NONE', 'INTEGER', 'REAL', 'CHARACTER',
    'READ', 'PRINT', 'IF', 'THEN', 'ELSE', 'DO'
  ]);

  function token(type, lexeme, line, col) {
    return { type, lexeme, line, col };
  }

  function lexer(source) {
    const tokens = [];
    const errors = [];
    let i = 0;
    let line = 1;
    let col = 1;

    const add = (type, lexeme, ln = line, cl = col) => tokens.push(token(type, lexeme, ln, cl));
    const advance = (ch) => {
      i += 1;
      if (ch === '\n') { line += 1; col = 1; }
      else col += 1;
    };

    while (i < source.length) {
      const ch = source[i];

      if (ch === ' ' || ch === '\t' || ch === '\r') { advance(ch); continue; }
      if (ch === '\n') { add('FIM_LINHA', '\\n'); advance(ch); continue; }

      // Comentários Fortran começam com ! fora de texto e seguem até o fim da linha.
      if (ch === '!') {
        while (i < source.length && source[i] !== '\n') advance(source[i]);
        continue;
      }

      const startLine = line;
      const startCol = col;

      // Identificadores e palavras-chave.
      if (/[A-Za-z]/.test(ch)) {
        let value = '';
        while (i < source.length && /[A-Za-z0-9_]/.test(source[i])) {
          value += source[i];
          advance(source[i]);
        }
        if (value.length > 31) {
          errors.push({ kind: 'Léxico', line: startLine, col: startCol, msg: `Nome '${value}' excede 31 caracteres no recorte adotado.` });
          continue;
        }
        const upper = value.toUpperCase();
        add(KEYWORDS.has(upper) ? upper : 'ID', value, startLine, startCol);
        continue;
      }

      // Números do recorte: inteiros ou reais com dígitos antes e depois do ponto.
      if (/[0-9]/.test(ch)) {
        let value = '';
        while (i < source.length && /[0-9]/.test(source[i])) {
          value += source[i];
          advance(source[i]);
        }

        if (source[i] === '.') {
          value += '.';
          advance('.');
          if (i >= source.length || !/[0-9]/.test(source[i])) {
            while (i < source.length && !/[\s,()=+\-*\/<>]/.test(source[i])) {
              value += source[i];
              advance(source[i]);
            }
            errors.push({ kind: 'Léxico', line: startLine, col: startCol, msg: `Número real malformado: ${value}` });
            continue;
          }
          while (i < source.length && /[0-9]/.test(source[i])) {
            value += source[i];
            advance(source[i]);
          }
          if (source[i] === '.' || /[A-Za-z_]/.test(source[i] || '')) {
            while (i < source.length && !/[\s,()=+\-*\/<>]/.test(source[i])) {
              value += source[i];
              advance(source[i]);
            }
            errors.push({ kind: 'Léxico', line: startLine, col: startCol, msg: `Sequência numérica não aceita: ${value}` });
            continue;
          }
          add('NUM_REAL', value, startLine, startCol);
        } else {
          if (/[A-Za-z_]/.test(source[i] || '')) {
            while (i < source.length && !/[\s,()=+\-*\/<>]/.test(source[i])) {
              value += source[i];
              advance(source[i]);
            }
            errors.push({ kind: 'Léxico', line: startLine, col: startCol, msg: `Sequência iniciada por número não aceita: ${value}` });
            continue;
          }
          add('NUM_INT', value, startLine, startCol);
        }
        continue;
      }

      // Textos entre aspas simples ou duplas. Aspa duplicada é tratada como conteúdo.
      if (ch === '"' || ch === "'") {
        const quote = ch;
        let value = quote;
        advance(ch);
        let closed = false;

        while (i < source.length && source[i] !== '\n') {
          if (source[i] === quote) {
            if (source[i + 1] === quote) {
              value += quote + quote;
              advance(quote);
              advance(quote);
              continue;
            }
            value += quote;
            advance(quote);
            closed = true;
            break;
          }
          value += source[i];
          advance(source[i]);
        }

        if (!closed) errors.push({ kind: 'Léxico', line: startLine, col: startCol, msg: 'Texto não encerrado na mesma linha.' });
        else add('TEXTO', value, startLine, startCol);
        continue;
      }

      const two = source.slice(i, i + 2);
      const twoMap = {
        '::': 'DOIS_PONTOS_DUPLO', '**': 'POTENCIA', '>=': 'MAIOR_IGUAL',
        '<=': 'MENOR_IGUAL', '==': 'IGUAL', '/=': 'DIFERENTE'
      };
      if (twoMap[two]) {
        add(twoMap[two], two, startLine, startCol);
        advance(source[i]); advance(source[i]);
        continue;
      }

      const oneMap = {
        '=': 'ATRIBUICAO', '+': 'MAIS', '-': 'MENOS', '*': 'ASTERISCO',
        '/': 'BARRA', '>': 'MAIOR', '<': 'MENOR', '(': 'ABRE_PARENTESE',
        ')': 'FECHA_PARENTESE', ',': 'VIRGULA'
      };
      if (oneMap[ch]) {
        add(oneMap[ch], ch, startLine, startCol);
        advance(ch);
        continue;
      }

      errors.push({ kind: 'Léxico', line: startLine, col: startCol, msg: `Caractere '${ch}' não reconhecido.` });
      advance(ch);
    }

    tokens.push(token('EOF', '', line, col));
    return { tokens, errors };
  }

  class Parser {
    constructor(tokens) { this.tokens = tokens; this.i = 0; this.errors = []; }
    cur() { return this.tokens[this.i] || this.tokens[this.tokens.length - 1]; }
    check(type) { return this.cur().type === type; }
    next() { return this.tokens[this.i++]; }
    match(...types) { return types.includes(this.cur().type) ? this.next() : null; }
    error(msg, t = this.cur()) { this.errors.push({ kind: 'Sintático', line: t.line, col: t.col, msg }); }
    expect(type, msg) {
      if (this.check(type)) return this.next();
      this.error(msg || `Esperado ${type}, encontrado ${this.cur().type}.`);
      return null;
    }
    skipNL() { while (this.match('FIM_LINHA')) {} }
    syncLine() {
      while (!this.check('FIM_LINHA') && !this.check('EOF')) this.next();
      this.match('FIM_LINHA');
    }

    parse() {
      this.skipNL();
      const ast = this.program();
      this.skipNL();
      if (!this.check('EOF')) this.error('Há tokens após o fim do programa.');
      return ast;
    }

    program() {
      const start = this.expect('PROGRAM', 'O programa deve iniciar com PROGRAM.');
      const name = this.expect('ID', 'Esperado nome do programa.');
      this.expect('FIM_LINHA', 'Esperada quebra de linha após PROGRAM.');
      this.skipNL();

      let implicitNone = false;
      if (this.match('IMPLICIT')) {
        this.expect('NONE', 'Esperado NONE após IMPLICIT.');
        this.expect('FIM_LINHA', 'Esperada quebra de linha após IMPLICIT NONE.');
        implicitNone = true;
        this.skipNL();
      }

      const decls = [];
      while (['INTEGER', 'REAL', 'CHARACTER'].includes(this.cur().type)) {
        decls.push(this.declaration());
        this.skipNL();
      }

      const body = this.statements(new Set(['END']));
      this.expect('END', 'Esperado END no encerramento do programa.');
      this.expect('PROGRAM', 'Esperado PROGRAM após END.');
      const endName = this.expect('ID', 'Esperado nome após END PROGRAM.');
      this.match('FIM_LINHA');

      return {
        kind: 'Program',
        name: name?.lexeme || '',
        endName: endName?.lexeme || '',
        implicitNone,
        decls,
        body,
        line: start?.line || 1
      };
    }

    declaration() {
      const type = this.next();
      this.expect('DOIS_PONTOS_DUPLO', 'Esperado :: na declaração.');
      const ids = [];
      const first = this.expect('ID', 'Esperado identificador na declaração.');
      if (first) ids.push(first);
      while (this.match('VIRGULA')) {
        const id = this.expect('ID', 'Esperado identificador após vírgula.');
        if (id) ids.push(id);
      }
      this.expect('FIM_LINHA', 'Esperada quebra de linha após declaração.');
      return { kind: 'Decl', type: type.type, ids, line: type.line };
    }

    statements(stoppers) {
      const list = [];
      this.skipNL();
      while (!this.check('EOF') && !stoppers.has(this.cur().type)) {
        const stmt = this.statement();
        if (stmt) list.push(stmt); else this.syncLine();
        this.skipNL();
      }
      return list;
    }

    statement() {
      switch (this.cur().type) {
        case 'PRINT': return this.printStmt();
        case 'READ': return this.readStmt();
        case 'ID': return this.assignStmt();
        case 'IF': return this.ifStmt();
        case 'DO': return this.doStmt();
        default:
          this.error(`Início de comando inválido: ${this.cur().type}.`);
          return null;
      }
    }

    printStmt() {
      const start = this.next();
      this.expect('ASTERISCO', 'Esperado * após PRINT.');
      this.expect('VIRGULA', 'Esperada vírgula após PRINT *.');
      const items = [this.printItem()];
      while (this.match('VIRGULA')) items.push(this.printItem());
      this.expect('FIM_LINHA', 'Esperada quebra de linha após PRINT.');
      return { kind: 'Print', items, line: start.line };
    }

    printItem() {
      if (this.check('TEXTO')) {
        const t = this.next();
        return { kind: 'String', value: t.lexeme, line: t.line };
      }
      return this.expr();
    }

    readStmt() {
      const start = this.next();
      this.expect('ASTERISCO', 'Esperado * após READ.');
      this.expect('VIRGULA', 'Esperada vírgula após READ *.');
      const ids = [];
      const first = this.expect('ID', 'Esperado identificador após READ *,');
      if (first) ids.push(first);
      while (this.match('VIRGULA')) {
        const id = this.expect('ID', 'Esperado identificador após vírgula.');
        if (id) ids.push(id);
      }
      this.expect('FIM_LINHA', 'Esperada quebra de linha após READ.');
      return { kind: 'Read', ids, line: start.line };
    }

    assignStmt() {
      const id = this.next();
      this.expect('ATRIBUICAO', 'Esperado = em uma atribuição.');
      let expr;
      if (this.check('TEXTO')) {
        const t = this.next();
        expr = { kind: 'String', value: t.lexeme, token: t, line: t.line };
      } else {
        expr = this.expr();
      }
      this.expect('FIM_LINHA', 'Esperada quebra de linha após atribuição.');
      return { kind: 'Assign', id, expr, line: id.line };
    }

    ifStmt() {
      const start = this.next();
      this.expect('ABRE_PARENTESE', 'Esperado ( após IF.');
      const cond = this.condition();
      this.expect('FECHA_PARENTESE', 'Esperado ) após condição.');
      this.expect('THEN', 'Esperado THEN.');
      this.expect('FIM_LINHA', 'Esperada quebra de linha após THEN.');
      const thenBody = this.statements(new Set(['ELSE', 'END']));
      let elseBody = [];
      if (this.match('ELSE')) {
        this.expect('FIM_LINHA', 'Esperada quebra de linha após ELSE.');
        elseBody = this.statements(new Set(['END']));
      }
      this.expect('END', 'Esperado END IF.');
      this.expect('IF', 'Esperado IF após END.');
      this.expect('FIM_LINHA', 'Esperada quebra de linha após END IF.');
      return { kind: 'If', cond, thenBody, elseBody, line: start.line };
    }

    doStmt() {
      const start = this.next();
      const id = this.expect('ID', 'Esperado variável de controle após DO.');
      this.expect('ATRIBUICAO', 'Esperado = no DO.');
      const from = this.expr();
      this.expect('VIRGULA', 'Esperada vírgula no DO.');
      const to = this.expr();
      this.expect('FIM_LINHA', 'Esperada quebra de linha após DO.');
      const body = this.statements(new Set(['END']));
      this.expect('END', 'Esperado END DO.');
      this.expect('DO', 'Esperado DO após END.');
      this.expect('FIM_LINHA', 'Esperada quebra de linha após END DO.');
      return { kind: 'Do', id, from, to, body, line: start.line };
    }

    condition() {
      const left = this.expr();
      const op = this.match('IGUAL', 'DIFERENTE', 'MENOR', 'MAIOR', 'MENOR_IGUAL', 'MAIOR_IGUAL');
      if (!op) {
        this.error('Esperado operador relacional na condição.');
        return { kind: 'Condition', left, op: null, right: { kind: 'Num', type: 'NUM_INT', value: '0' } };
      }
      const right = this.expr();
      return { kind: 'Condition', left, op, right };
    }

    // Precedência (menor → maior): + - (binário e unário) | * / | **.
    // Em Fortran, ** tem precedência maior que o sinal unário:
    // -2**2 é interpretado como -(2**2), enquanto (-2)**2 mantém o sinal dentro dos parênteses.
    expr() {
      let node;
      if (this.check('MAIS') || this.check('MENOS')) {
        const op = this.next();
        node = { kind: 'Unary', op, expr: this.term(), line: op.line };
      } else {
        node = this.term();
      }

      while (this.check('MAIS') || this.check('MENOS')) {
        const op = this.next();
        node = { kind: 'Binary', op, left: node, right: this.term(), line: op.line };
      }
      return node;
    }

    term() {
      let node = this.power();
      while (this.check('ASTERISCO') || this.check('BARRA')) {
        const op = this.next();
        node = { kind: 'Binary', op, left: node, right: this.power(), line: op.line };
      }
      return node;
    }

    // A chamada recursiva no operando da direita torna ** associativo à direita.
    power() {
      let node = this.factor();
      if (this.check('POTENCIA')) {
        const op = this.next();
        node = { kind: 'Binary', op, left: node, right: this.power(), line: op.line };
      }
      return node;
    }

    factor() {
      const t = this.cur();
      if (this.match('ID')) return { kind: 'Id', token: t, line: t.line };
      if (this.match('NUM_INT', 'NUM_REAL')) return { kind: 'Num', type: t.type, value: t.lexeme, line: t.line };
      if (this.match('ABRE_PARENTESE')) {
        const expr = this.expr();
        this.expect('FECHA_PARENTESE', 'Esperado ).');
        return expr;
      }
      this.error(`Esperado identificador, número ou expressão entre parênteses; encontrado ${t.type}.`);
      if (!this.check('EOF')) this.next();
      return { kind: 'Error', line: t.line };
    }
  }

  function semantic(ast) {
    const errors = [];
    const symbols = new Map();
    const addError = (line, col, msg) => errors.push({ kind: 'Semântico', line, col, msg });

    for (const decl of ast.decls || []) {
      for (const id of decl.ids) {
        const key = id.lexeme.toLowerCase();
        if (symbols.has(key)) addError(id.line, id.col, `Identificador '${id.lexeme}' declarado mais de uma vez.`);
        else symbols.set(key, { name: id.lexeme, type: decl.type, line: id.line });
      }
    }

    if (ast.name && ast.endName && ast.name.toLowerCase() !== ast.endName.toLowerCase()) {
      addError(ast.line, 1, `O nome em END PROGRAM (${ast.endName}) difere de PROGRAM (${ast.name}).`);
    }

    const idType = (tok) => {
      if (!tok) return 'ERRO';
      const symbol = symbols.get(tok.lexeme.toLowerCase());
      if (!symbol) {
        addError(tok.line, tok.col, `Identificador '${tok.lexeme}' não declarado.`);
        return 'ERRO';
      }
      return symbol.type;
    };

    const exprType = (expr) => {
      if (!expr) return 'ERRO';
      if (expr.kind === 'String') return 'CHARACTER';
      if (expr.kind === 'Num') return expr.type === 'NUM_REAL' ? 'REAL' : 'INTEGER';
      if (expr.kind === 'Id') return idType(expr.token);
      if (expr.kind === 'Unary') return exprType(expr.expr);
      if (expr.kind === 'Binary') {
        const left = exprType(expr.left);
        const right = exprType(expr.right);
        if (['INTEGER', 'REAL'].includes(left) && ['INTEGER', 'REAL'].includes(right)) {
          if (expr.op.type === 'BARRA' || left === 'REAL' || right === 'REAL') return 'REAL';
          return 'INTEGER';
        }
        addError(expr.line || 1, 1, 'Expressão aritmética contém valor não numérico.');
        return 'ERRO';
      }
      return 'ERRO';
    };

    const walk = (list) => {
      for (const stmt of list || []) {
        if (stmt.kind === 'Assign') {
          const left = idType(stmt.id);
          const right = exprType(stmt.expr);
          if (left === 'CHARACTER' && right !== 'CHARACTER' && right !== 'ERRO') {
            addError(stmt.line, stmt.id.col, 'Atribuição incompatível para variável CHARACTER.');
          }
          if (['INTEGER', 'REAL'].includes(left) && right === 'CHARACTER') {
            addError(stmt.line, stmt.id.col, 'Texto não pode ser atribuído a variável numérica.');
          }
        } else if (stmt.kind === 'Read') {
          stmt.ids.forEach(idType);
        } else if (stmt.kind === 'Print') {
          for (const item of stmt.items) if (item.kind !== 'String') exprType(item);
        } else if (stmt.kind === 'If') {
          exprType(stmt.cond.left); exprType(stmt.cond.right);
          walk(stmt.thenBody); walk(stmt.elseBody);
        } else if (stmt.kind === 'Do') {
          const type = idType(stmt.id);
          if (type !== 'INTEGER' && type !== 'ERRO') {
            addError(stmt.line, stmt.id.col, 'No recorte adotado, a variável de controle do DO deve ser INTEGER.');
          }
          exprType(stmt.from); exprType(stmt.to); walk(stmt.body);
        }
      }
    };

    walk(ast.body);
    return { errors, symbols: [...symbols.values()] };
  }

  function treeLines(node, indent = '') {
    if (!node) return [];
    const out = [];
    const label = (n) => {
      switch (n.kind) {
        case 'Program': return `Programa ${n.name}`;
        case 'Decl': return `Declaração ${n.type}: ${n.ids.map(x => x.lexeme).join(', ')}`;
        case 'Assign': return `Atribuição ${n.id.lexeme}`;
        case 'Read': return `READ ${n.ids.map(x => x.lexeme).join(', ')}`;
        case 'Print': return 'PRINT';
        case 'If': return 'IF';
        case 'Do': return `DO ${n.id?.lexeme || ''}`;
        case 'Condition': return `Condição ${n.op?.lexeme || '?'}`;
        case 'Binary': return `Operação ${n.op.lexeme}`;
        case 'Unary': return `Unário ${n.op.lexeme}`;
        case 'Id': return `ID ${n.token.lexeme}`;
        case 'Num': return `${n.type} ${n.value}`;
        case 'String': return `TEXTO ${n.value}`;
        default: return n.kind || '?';
      }
    };
    out.push(indent + label(node));
    const kids = [];
    if (node.kind === 'Program') kids.push(...node.decls, ...node.body);
    if (node.kind === 'Assign') kids.push(node.expr);
    if (node.kind === 'Print') kids.push(...node.items);
    if (node.kind === 'If') kids.push(node.cond, ...node.thenBody, ...node.elseBody);
    if (node.kind === 'Do') kids.push(node.from, node.to, ...node.body);
    if (node.kind === 'Condition') kids.push(node.left, node.right);
    if (node.kind === 'Binary') kids.push(node.left, node.right);
    if (node.kind === 'Unary') kids.push(node.expr);
    kids.forEach((kid, idx) => out.push(...treeLines(kid, indent + (idx === kids.length - 1 ? '  └─ ' : '  ├─ '))));
    return out;
  }

  function generateIR(ast) {
    let temp = 0;
    let label = 0;
    const lines = [];
    const nextTemp = () => `t${++temp}`;
    const nextLabel = (prefix = 'L') => `${prefix}${++label}`;

    const expr = (e) => {
      if (e.kind === 'Id') return e.token.lexeme;
      if (e.kind === 'Num') return e.value;
      if (e.kind === 'String') return e.value;
      if (e.kind === 'Unary') {
        const a = expr(e.expr); const t = nextTemp();
        lines.push(`${t} = ${e.op.lexeme}${a}`); return t;
      }
      if (e.kind === 'Binary') {
        const a = expr(e.left); const b = expr(e.right); const t = nextTemp();
        lines.push(`${t} = ${a} ${e.op.lexeme} ${b}`); return t;
      }
      return '?';
    };

    const statements = (list) => {
      for (const stmt of list || []) {
        if (stmt.kind === 'Assign') {
          lines.push(`${stmt.id.lexeme} = ${expr(stmt.expr)}`);
        } else if (stmt.kind === 'Read') {
          lines.push(`READ ${stmt.ids.map(x => x.lexeme).join(', ')}`);
        } else if (stmt.kind === 'Print') {
          lines.push(`PRINT ${stmt.items.map(x => x.kind === 'String' ? x.value : expr(x)).join(', ')}`);
        } else if (stmt.kind === 'If') {
          const a = expr(stmt.cond.left); const b = expr(stmt.cond.right);
          const elseLabel = nextLabel('ELSE'); const endLabel = nextLabel('FIM_IF');
          lines.push(`IF_FALSE ${a} ${stmt.cond.op?.lexeme || '?'} ${b} GOTO ${elseLabel}`);
          statements(stmt.thenBody);
          lines.push(`GOTO ${endLabel}`);
          lines.push(`${elseLabel}:`);
          statements(stmt.elseBody);
          lines.push(`${endLabel}:`);
        } else if (stmt.kind === 'Do') {
          const startLabel = nextLabel('DO'); const endLabel = nextLabel('FIM_DO');
          lines.push(`${stmt.id.lexeme} = ${expr(stmt.from)}`);
          lines.push(`${startLabel}:`);
          lines.push(`IF ${stmt.id.lexeme} > ${expr(stmt.to)} GOTO ${endLabel}`);
          statements(stmt.body);
          lines.push(`${stmt.id.lexeme} = ${stmt.id.lexeme} + 1`);
          lines.push(`GOTO ${startLabel}`);
          lines.push(`${endLabel}:`);
        }
      }
    };

    lines.push(`PROGRAM ${ast.name}`);
    statements(ast.body);
    lines.push(`END PROGRAM ${ast.endName}`);
    return lines;
  }

  function analyze(source) {
    const lex = lexer(source);
    const parser = new Parser(lex.tokens);
    let ast;
    try {
      ast = parser.parse();
    } catch (e) {
      const t = parser.cur();
      parser.errors.push({ kind: 'Sintático', line: t.line, col: t.col, msg: `Falha interna do parser: ${e.message}` });
      ast = { kind: 'Program', name: '', endName: '', decls: [], body: [] };
    }
    const sem = semantic(ast);
    return {
      tokens: lex.tokens,
      ast,
      symbols: sem.symbols,
      ir: generateIR(ast),
      errors: [...lex.errors, ...parser.errors, ...sem.errors]
    };
  }

  return { KEYWORDS, lexer, Parser, semantic, treeLines, generateIR, analyze };
});
