// Analisador didático de um recorte de Fortran 90.
// Linguagem de implementação: JavaScript.
// Pode ser usado no navegador e também pelos testes em Node.js.

const KW = new Set(['PROGRAM','END','IMPLICIT','NONE','INTEGER','REAL','CHARACTER','READ','PRINT','WRITE','IF','THEN','ELSE','ELSEIF','ENDIF','DO','ENDDO']);
const REL_TYPES = ['IGUAL','DIFERENTE','MENOR','MAIOR','MENOR_IGUAL','MAIOR_IGUAL'];
const REL_SYM = {IGUAL:'==',DIFERENTE:'/=',MENOR:'<',MAIOR:'>',MENOR_IGUAL:'<=',MAIOR_IGUAL:'>='};

/* ===================== ANÁLISE LÉXICA ===================== */
function tok(type,lexeme,line,col){return {type,lexeme,line,col};}
function lexer(src){
  const tokens=[], errors=[]; let i=0,line=1,col=1;
  const add=(t,l,ln,cl)=>tokens.push(tok(t,l,ln,cl));
  const advance=()=>{const ch=src[i];i++;if(ch==='\n'){line++;col=1}else col++;};
  const advanceN=(n)=>{for(let k=0;k<n;k++)advance();};
  const err=(ln,cl,msg)=>errors.push({kind:'Léxico',line:ln,col:cl,msg});
  const isD=c=>c!==undefined&&c>='0'&&c<='9';
  const isL=c=>c!==undefined&&/[A-Za-z]/.test(c);
  const STOP=/[\s,()=+\-*\/<>!;&'"]/;
  const junk=()=>{let s='';while(i<src.length&&!STOP.test(src[i])){s+=src[i];advance();}return s;};
  const DOTOP=/^\.([A-Za-z]+)\./;
  while(i<src.length){
    const ch=src[i];
    if(ch===' '||ch==='\t'||ch==='\r'){advance();continue;}
    if(ch==='\n'||ch===';'){add('FIM_LINHA',ch==='\n'?'\\n':';',line,col);advance();continue;}
    if(ch==='!'){while(i<src.length&&src[i]!=='\n')advance();continue;}
    const sl=line, sc=col;
    // Continuação de linha com &
    if(ch==='&'){
      advance();
      while(i<src.length&&(src[i]===' '||src[i]==='\t'||src[i]==='\r'))advance();
      if(src[i]==='!'){while(i<src.length&&src[i]!=='\n')advance();}
      if(i>=src.length){err(sl,sc,"'&' de continuação no fim do arquivo, sem linha seguinte.");continue;}
      if(src[i]!=='\n'){err(sl,sc,"'&' de continuação deve ser o último caractere útil da linha.");continue;}
      advance();
      while(i<src.length&&(src[i]===' '||src[i]==='\t'||src[i]==='\r'))advance();
      if(src[i]==='&')advance();
      continue;
    }
    // Identificadores e palavras-chave
    if(isL(ch)){
      let s=''; while(i<src.length&&/[A-Za-z0-9_]/.test(src[i])){s+=src[i];advance();}
      if(s.length>31)err(sl,sc,`Nome '${s}' excede 31 caracteres (limite do Fortran 90).`);
      const u=s.toUpperCase(); add(KW.has(u)?u:'ID',s,sl,sc); continue;
    }
    // Operadores com ponto: .eq. .ne. .lt. .le. .gt. .ge. (e lógicos fora do escopo)
    if(ch==='.'){
      const m=DOTOP.exec(src.slice(i,i+8));
      if(m){
        const w=m[1].toUpperCase();
        const rel={EQ:'IGUAL',NE:'DIFERENTE',LT:'MENOR',LE:'MENOR_IGUAL',GT:'MAIOR',GE:'MAIOR_IGUAL'}[w];
        if(rel){add(rel,m[0],sl,sc);advanceN(m[0].length);continue;}
        if(['AND','OR','NOT','EQV','NEQV','TRUE','FALSE'].includes(w)){err(sl,sc,`Operador/valor lógico ${m[0].toUpperCase()} não faz parte do recorte didático.`);advanceN(m[0].length);continue;}
      }
    }
    // Números: 10, 1.5, 1., .5, 1.0e3, 2e-4, 1.5d0
    if(isD(ch)||(ch==='.'&&isD(src[i+1]))){
      let s='', real=false;
      while(isD(src[i])){s+=src[i];advance();}
      if(src[i]==='.'&&!DOTOP.test(src.slice(i,i+8))){real=true;s+='.';advance();while(isD(src[i])){s+=src[i];advance();}}
      if(/[eEdD]/.test(src[i]||'')&&(isD(src[i+1])||(/[+-]/.test(src[i+1]||'')&&isD(src[i+2])))){
        real=true;s+=src[i];advance();if(/[+-]/.test(src[i])){s+=src[i];advance();}while(isD(src[i])){s+=src[i];advance();}
      }
      if(/[A-Za-z_.]/.test(src[i]||'')){const j=junk();err(sl,sc,`Número malformado: '${s+j}'.`);s+=j;}
      add(real?'NUM_REAL':'NUM_INT',s,sl,sc); continue;
    }
    // Textos entre aspas simples ou duplas ('' ou "" escapam a aspa)
    if(ch==='"'||ch==="'"){
      const quote=ch; let s=quote; advance(); let closed=false;
      while(i<src.length&&src[i]!=='\n'){
        if(src[i]===quote){
          if(src[i+1]===quote){s+=quote+quote;advance();advance();continue;}
          s+=quote;advance();closed=true;break;
        }
        s+=src[i];advance();
      }
      if(!closed){err(sl,sc,'Texto não encerrado na mesma linha (falta a aspa de fechamento).');s+=quote;}
      add('TEXTO',s,sl,sc); continue;
    }
    const two=src.slice(i,i+2);
    const twoMap={'::':'DOIS_PONTOS_DUPLO','**':'POTENCIA','//':'CONCAT','>=':'MAIOR_IGUAL','<=':'MENOR_IGUAL','==':'IGUAL','/=':'DIFERENTE'};
    if(twoMap[two]){add(twoMap[two],two,sl,sc);advanceN(2);continue;}
    const oneMap={'=':'ATRIBUICAO','+':'MAIS','-':'MENOS','*':'ASTERISCO','/':'BARRA','>':'MAIOR','<':'MENOR','(':'ABRE_PARENTESE',')':'FECHA_PARENTESE',',':'VIRGULA'};
    if(oneMap[ch]){add(oneMap[ch],ch,sl,sc);advance();continue;}
    err(sl,sc,`Caractere '${ch}' não reconhecido.`); advance();
  }
  tokens.push(tok('EOF','',line,col)); return {tokens,errors};
}

/* ===================== ANÁLISE SINTÁTICA ===================== */
function desc(t){if(!t)return'?';if(t.type==='FIM_LINHA')return'fim da linha';if(t.type==='EOF')return'fim do arquivo';return`'${t.lexeme}'`;}
class Parser{
  constructor(tokens,lexLines=new Set()){this.t=tokens;this.i=0;this.errors=[];this.panic=false;this.lexLines=lexLines;this.blocks=[];}
  cur(){return this.t[Math.min(this.i,this.t.length-1)];}
  peek(k=1){return this.t[Math.min(this.i+k,this.t.length-1)];}
  prev(){return this.i>0?this.t[this.i-1]:null;}
  check(type){return this.cur().type===type;}
  next(){const t=this.cur();if(this.i<this.t.length-1)this.i++;return t;}
  match(...types){if(types.includes(this.cur().type))return this.next();return null;}
  atEOL(){return this.check('FIM_LINHA')||this.check('EOF');}
  // Modo pânico: só o primeiro erro de cada comando é registrado; linhas com erro léxico não geram erro sintático extra.
  error(msg,t=this.cur()){if(this.panic)return;this.panic=true;if(this.lexLines.has(t.line))return;this.errors.push({kind:'Sintático',line:t.line,col:t.col,msg});}
  expect(type,msg){if(this.check(type))return this.next();this.error(msg||`Esperado ${type}; encontrado ${desc(this.cur())}.`);return null;}
  skipNL(){while(this.match('FIM_LINHA'));}
  syncLine(){while(!this.atEOL())this.next();this.match('FIM_LINHA');}
  // Fim de linha de cabeçalho (PROGRAM, IF...THEN, DO, ELSE, END IF...): ressincroniza na hora
  headerEnd(name){if(!this.match('FIM_LINHA')&&!this.check('EOF')){this.error(`Esperada quebra de linha após ${name}; encontrado ${desc(this.cur())}.`);this.syncLine();}this.panic=false;}
  // Fim de comando simples: a ressincronização fica com statements()
  endStmt(name){if(this.match('FIM_LINHA')||this.check('EOF'))return;this.error(`Esperada quebra de linha após ${name}; encontrado ${desc(this.cur())}.`);}
  endKind(){const c=this.cur();if(c.type==='ENDIF')return'IF';if(c.type==='ENDDO')return'DO';if(c.type==='END'){const n=this.peek().type;if(n==='IF')return'IF';if(n==='DO')return'DO';if(n==='PROGRAM'||n==='FIM_LINHA'||n==='EOF')return'PROGRAM';return'?';}return null;}
  isStop(){
    const t=this.cur().type; if(t==='EOF')return true;
    const k=this.endKind();
    if(k==='PROGRAM')return true;
    if(k==='?'&&this.blocks.length===0)return true;
    if(k&&this.blocks.includes(k))return true;
    if((t==='ELSE'||t==='ELSEIF')&&this.blocks.includes('IF'))return true;
    return false;
  }
  closeBlock(kind,open){
    this.panic=false;
    if(this.endKind()===kind){const t=this.next();if(t.type==='END')this.next();this.headerEnd(`END ${kind}`);return;}
    this.error(`${kind} aberto na linha ${open.line} não foi fechado com END ${kind}.`);
    this.panic=false;
  }
  parse(){
    this.skipNL();
    if(this.check('EOF')){this.error('Código-fonte vazio: escreva um programa iniciando com PROGRAM <nome>.');return{kind:'Program',name:'',endName:'',implicit:true,decls:[],body:[],line:1,endLine:1};}
    const ast=this.program(); this.panic=false; this.skipNL();
    if(!this.check('EOF'))this.error(`Há código após END PROGRAM (${desc(this.cur())}).`);
    return ast;
  }
  program(){
    const start=this.cur(); let name=null;
    if(this.check('PROGRAM')){this.next();name=this.expect('ID','Esperado nome do programa após PROGRAM.');this.headerEnd('PROGRAM <nome>');}
    else{this.error('O programa deve iniciar com PROGRAM <nome>.');this.panic=false;}
    let implicit=false; const decls=[];
    for(;;){
      this.skipNL();
      if(this.check('IMPLICIT')){
        const it=this.next();
        if(decls.length)this.error('IMPLICIT NONE deve vir antes das declarações.',it);
        this.expect('NONE','Esperado NONE após IMPLICIT.');this.headerEnd('IMPLICIT NONE');implicit=true;continue;
      }
      if(['INTEGER','REAL','CHARACTER'].includes(this.cur().type)){decls.push(this.declaration());continue;}
      break;
    }
    const body=this.statements();
    this.panic=false; let endName='', endLine=this.cur().line;
    if(this.check('END')){
      this.next();
      if(this.match('PROGRAM')){const id=this.match('ID');if(id)endName=id.lexeme;}
      if(!this.atEOL())this.error(`Esperado END PROGRAM [nome]; encontrado ${desc(this.cur())}.`);
      this.syncLine();
    } else this.error('Esperado END PROGRAM no encerramento do programa.');
    return {kind:'Program',name:name?.lexeme||'',endName,implicit,decls,body,line:start.line,endLine};
  }
  declaration(){
    const ty=this.next(); let len=null;
    if(ty.type==='CHARACTER'){
      if(this.match('ABRE_PARENTESE')){
        if(this.check('ID')&&this.cur().lexeme.toLowerCase()==='len'){this.next();this.expect('ATRIBUICAO',"Esperado '=' após LEN.");}
        const n=this.expect('NUM_INT','Esperado comprimento inteiro em CHARACTER(LEN=n).'); if(n)len=parseInt(n.lexeme,10);
        this.expect('FECHA_PARENTESE','Esperado ) após o comprimento do CHARACTER.');
      } else if(this.match('ASTERISCO')){const n=this.expect('NUM_INT','Esperado comprimento após CHARACTER*.');if(n)len=parseInt(n.lexeme,10);}
      if(len===null)len=1;
    }
    this.match('DOIS_PONTOS_DUPLO'); // opcional em Fortran 90 quando não há inicialização
    const ids=[]; const first=this.expect('ID',`Esperado identificador na declaração; encontrado ${desc(this.cur())}.`); if(first)ids.push(first);
    while(this.match('VIRGULA')){const id=this.expect('ID','Esperado identificador após vírgula.'); if(id)ids.push(id);}
    if(this.check('ATRIBUICAO'))this.error('Inicialização na declaração não faz parte do recorte didático; atribua o valor depois.');
    this.headerEnd('declaração');
    return {kind:'Decl',type:ty.type,len,ids,line:ty.line};
  }
  statements(){
    const a=[]; this.skipNL();
    while(!this.isStop()){
      this.panic=false;
      const s=this.statement();
      if(s)a.push(s);
      if(!s)this.syncLine(); else if(this.panic&&this.prev()?.type!=='FIM_LINHA')this.syncLine();
      this.panic=false; this.skipNL();
    }
    return a;
  }
  statement(){
    const t=this.cur();
    switch(t.type){
      case'PRINT':return this.printStmt();
      case'WRITE':return this.writeStmt();
      case'READ':return this.readStmt();
      case'ID':return this.assignStmt();
      case'IF':return this.ifStmt();
      case'DO':return this.doStmt();
      case'INTEGER':case'REAL':case'CHARACTER':this.error('Declarações devem vir antes dos comandos executáveis.');return null;
      case'IMPLICIT':this.error('IMPLICIT NONE deve vir logo após PROGRAM, antes das declarações.');return null;
      case'ELSE':case'ELSEIF':this.error(`${t.lexeme.toUpperCase()} sem IF ... THEN correspondente.`);return null;
      case'ENDIF':case'ENDDO':case'END':{const k=this.endKind();this.error(k==='IF'?'END IF sem IF correspondente.':k==='DO'?'END DO sem DO correspondente.':`END inesperado (${desc(this.peek())}).`);return null;}
      default:this.error(`Início de comando inválido: ${desc(t)}.`);return null;
    }
  }
  ioControl(name){
    this.expect('ABRE_PARENTESE',`Esperado ( após ${name}.`);
    if(!this.match('ASTERISCO')&&!this.match('NUM_INT'))this.error(`Esperada unidade (* ou número) em ${name}(unidade, formato).`);
    this.expect('VIRGULA',`Esperada vírgula em ${name}(unidade, formato).`);
    if(!this.match('ASTERISCO'))this.error(`No recorte didático, ${name} aceita apenas formato livre: ${name}(*,*).`);
    this.expect('FECHA_PARENTESE',`Esperado ) em ${name}(*,*).`);
  }
  printStmt(){
    const t=this.next(); this.expect('ASTERISCO','Esperado * após PRINT (formato livre).');
    const items=[];
    if(this.match('VIRGULA')){items.push(this.expr());while(this.match('VIRGULA'))items.push(this.expr());}
    else if(!this.atEOL())this.error('Esperada vírgula após PRINT *.');
    this.endStmt('PRINT');
    return{kind:'Print',items,line:t.line};
  }
  writeStmt(){
    const t=this.next(); this.ioControl('WRITE');
    const items=[];
    if(!this.atEOL()){items.push(this.expr());while(this.match('VIRGULA'))items.push(this.expr());}
    this.endStmt('WRITE');
    return{kind:'Print',write:true,items,line:t.line};
  }
  readStmt(){
    const t=this.next();
    if(this.check('ABRE_PARENTESE'))this.ioControl('READ');
    else{this.expect('ASTERISCO','Esperado * ou (*,*) após READ.');this.expect('VIRGULA','Esperada vírgula após READ *.');}
    const ids=[]; const a=this.expect('ID','READ deve receber variáveis (identificadores).'); if(a)ids.push(a);
    while(this.match('VIRGULA')){const id=this.expect('ID','Esperado identificador após vírgula no READ.');if(id)ids.push(id);}
    this.endStmt('READ');
    return{kind:'Read',ids,line:t.line};
  }
  assignStmt(){
    const id=this.next();
    if(!this.check('ATRIBUICAO')){
      if(this.check('ABRE_PARENTESE'))this.error(`Arrays e chamadas de função/sub-rotina ('${id.lexeme}(...)') não fazem parte do recorte.`);
      else this.error(`Comando desconhecido '${id.lexeme}' ou atribuição sem '='.`);
      return {kind:'Assign',id,expr:{kind:'Error',line:id.line,col:id.col},line:id.line};
    }
    this.next(); const e=this.expr(); this.endStmt('atribuição');
    return{kind:'Assign',id,expr:e,line:id.line};
  }
  lineHasThen(){for(let k=this.i;k<this.t.length;k++){const ty=this.t[k].type;if(ty==='FIM_LINHA'||ty==='EOF')return false;if(ty==='THEN')return true;}return false;}
  ifStmt(){
    const t=this.next();
    this.expect('ABRE_PARENTESE','Esperado ( após IF.');
    const cond=this.condition();
    this.expect('FECHA_PARENTESE','Esperado ) após a condição do IF.');
    if(!this.check('THEN')){
      if(this.lineHasThen()){this.syncLine();this.panic=false;}
      else{
        // IF lógico de uma linha: if (cond) comando
        if(this.panic)return{kind:'If',cond,thenBody:[],elseBody:[],single:true,line:t.line};
        if(this.atEOL()){this.error('Esperado THEN (IF de bloco) ou um comando na mesma linha (IF de uma linha).');return{kind:'If',cond,thenBody:[],elseBody:[],single:true,line:t.line};}
        if(!['PRINT','WRITE','READ','ID'].includes(this.cur().type)){this.error('IF de uma linha aceita apenas atribuição, PRINT, WRITE ou READ.');return{kind:'If',cond,thenBody:[],elseBody:[],single:true,line:t.line};}
        const s=this.statement();
        return{kind:'If',cond,thenBody:s?[s]:[],elseBody:[],single:true,line:t.line};
      }
    } else {this.next();this.headerEnd('IF (...) THEN');}
    this.blocks.push('IF'); const node=this.ifRest(t,cond); this.blocks.pop();
    this.closeBlock('IF',t);
    return node;
  }
  ifRest(t,cond){
    const thenBody=this.statements(); let elseBody=[];
    if(this.check('ELSEIF')||(this.check('ELSE')&&this.peek().type==='IF')){
      const et=this.next(); if(et.type==='ELSE')this.next();
      this.expect('ABRE_PARENTESE','Esperado ( após ELSE IF.');
      const c2=this.condition();
      this.expect('FECHA_PARENTESE','Esperado ) após a condição do ELSE IF.');
      this.expect('THEN','Esperado THEN após ELSE IF (...).');
      this.headerEnd('ELSE IF (...) THEN');
      elseBody=[this.ifRest(et,c2)];
    } else if(this.match('ELSE')){
      this.headerEnd('ELSE'); elseBody=this.statements();
      while(this.check('ELSE')||this.check('ELSEIF')){this.panic=false;this.error('Depois de ELSE não pode haver outro ELSE ou ELSE IF.');this.syncLine();this.panic=false;elseBody.push(...this.statements());}
    }
    return{kind:'If',cond,thenBody,elseBody,line:t.line};
  }
  doStmt(){
    const t=this.next();
    // DO WHILE (cond)
    if(this.check('ID')&&this.cur().lexeme.toUpperCase()==='WHILE'&&this.peek().type==='ABRE_PARENTESE'){
      this.next();this.next();const cond=this.condition();
      this.expect('FECHA_PARENTESE','Esperado ) após a condição do DO WHILE.');this.headerEnd('DO WHILE (...)');
      this.blocks.push('DO');const body=this.statements();this.blocks.pop();this.closeBlock('DO',t);
      return{kind:'DoWhile',cond,body,line:t.line};
    }
    const id=this.expect('ID',this.atEOL()?'DO sem variável de controle (laço infinito com EXIT) não faz parte do recorte; use DO i = início, fim.':'Esperada variável de controle após DO (ex.: DO i = 1, 10).');
    let from=null,to=null,step=null;
    if(!id){this.syncLine();this.panic=false;}
    else{
      this.expect('ATRIBUICAO',"Esperado '=' após a variável de controle do DO.");
      from=this.expr();
      this.expect('VIRGULA','Esperada vírgula entre o início e o fim do DO.');
      to=this.expr();
      if(this.match('VIRGULA'))step=this.expr();
      this.headerEnd('DO');
    }
    this.blocks.push('DO');const body=this.statements();this.blocks.pop();
    this.closeBlock('DO',t);
    return{kind:'Do',id,from,to,step,body,line:t.line};
  }
  condition(){
    const left=this.expr();
    const op=this.match(...REL_TYPES);
    if(!op){this.error(`Esperado operador relacional (==, /=, <, <=, >, >=) na condição; encontrado ${desc(this.cur())}.`);return{kind:'Condition',left,op:null,right:null};}
    const right=this.expr();
    return{kind:'Condition',left,op,right};
  }
  // Precedência (menor → maior): //  |  + - (binário e unário)  |  * /  |  ** (associativo à direita)
  expr(){let n=this.arith();while(this.check('CONCAT')){const op=this.next();n={kind:'Binary',op,left:n,right:this.arith(),line:op.line,col:op.col};}return n;}
  arith(){
    let n;
    if(this.check('MAIS')||this.check('MENOS')){const op=this.next();n={kind:'Unary',op,expr:this.term(),line:op.line,col:op.col};}
    else n=this.term();
    while(this.check('MAIS')||this.check('MENOS')){const op=this.next();n={kind:'Binary',op,left:n,right:this.term(),line:op.line,col:op.col};}
    return n;
  }
  term(){let n=this.power();while(this.check('ASTERISCO')||this.check('BARRA')){const op=this.next();n={kind:'Binary',op,left:n,right:this.power(),line:op.line,col:op.col};}return n;}
  power(){const base=this.primary();if(this.check('POTENCIA')){const op=this.next();return{kind:'Binary',op,left:base,right:this.power(),line:op.line,col:op.col};}return base;}
  primary(){
    if(this.check('MAIS')||this.check('MENOS')){
      const op=this.cur();
      this.error(`Dois operadores seguidos não são permitidos em Fortran; use parênteses, ex.: a * (${op.lexeme}b).`);
      this.next(); return{kind:'Unary',op,expr:this.power(),line:op.line,col:op.col};
    }
    return this.factor();
  }
  factor(){
    const t=this.cur();
    if(this.match('ID')){
      if(this.check('ABRE_PARENTESE')){
        this.error(`Funções intrínsecas e arrays ('${t.lexeme}(...)') não fazem parte do recorte.`);
        let depth=0; do{const x=this.next();if(x.type==='ABRE_PARENTESE')depth++;else if(x.type==='FECHA_PARENTESE')depth--;}while(depth>0&&!this.atEOL());
        return{kind:'Error',line:t.line,col:t.col};
      }
      return{kind:'Id',token:t,line:t.line,col:t.col};
    }
    if(this.match('NUM_INT','NUM_REAL'))return{kind:'Num',type:t.type,value:t.lexeme,line:t.line,col:t.col};
    if(this.match('TEXTO'))return{kind:'String',value:t.lexeme,line:t.line,col:t.col};
    if(this.match('ABRE_PARENTESE')){const e=this.expr();this.expect('FECHA_PARENTESE','Esperado ) para fechar a expressão.');return e;}
    this.error(`Esperado valor (variável, número, texto ou expressão entre parênteses); encontrado ${desc(t)}.`);
    if(!['FIM_LINHA','EOF','FECHA_PARENTESE','VIRGULA','THEN'].includes(t.type))this.next();
    return{kind:'Error',line:t.line,col:t.col};
  }
}

/* ===================== ANÁLISE SEMÂNTICA ===================== */
function strLen(lexeme){const q=lexeme[0];return lexeme.slice(1,-1).split(q+q).join(q).length;}
function typeName(s){return s.type==='CHARACTER'?`CHARACTER(${s.len??1})`:s.type;}
function semantic(ast){
  const errors=[], symbols=new Map(), reported=new Set(), loopVars=[];
  const addErr=(line,col,msg)=>errors.push({kind:'Semântico',line,col,msg});
  const addWarn=(line,col,msg)=>errors.push({kind:'Aviso',line,col,msg});
  const progKey=(ast.name||'').toLowerCase();
  for(const d of ast.decls||[]){for(const t of d.ids){
    const k=t.lexeme.toLowerCase();
    if(symbols.has(k))addErr(t.line,t.col,`Identificador '${t.lexeme}' declarado mais de uma vez.`);
    else{
      if(k===progKey)addErr(t.line,t.col,`Variável '${t.lexeme}' tem o mesmo nome do programa.`);
      symbols.set(k,{name:t.lexeme,type:d.type,len:d.len,line:t.line,col:t.col,used:false});
    }
  }}
  if(ast.name&&ast.endName&&ast.name.toLowerCase()!==ast.endName.toLowerCase())addErr(ast.endLine||ast.line,1,`O nome em END PROGRAM (${ast.endName}) difere de PROGRAM (${ast.name}).`);
  const lookup=(token)=>{
    const k=token.lexeme.toLowerCase(); const s=symbols.get(k);
    if(s){s.used=true;return s;}
    if(!ast.implicit){
      const type=/^[i-n]/i.test(k)?'INTEGER':'REAL';
      const ns={name:token.lexeme,type,len:null,line:token.line,col:token.col,used:true,implicit:true};
      symbols.set(k,ns);
      addWarn(token.line,token.col,`'${token.lexeme}' não declarado: tipo implícito ${type} (regra I-N). Use IMPLICIT NONE para evitar isso.`);
      return ns;
    }
    if(!reported.has(k)){reported.add(k);addErr(token.line,token.col,`Identificador '${token.lexeme}' não declarado.`);}
    return null;
  };
  const idType=(token)=>{const s=lookup(token);return s?s.type:'ERRO';};
  const exprType=(e)=>{
    if(!e)return'ERRO';
    switch(e.kind){
      case'Num':return e.type==='NUM_REAL'?'REAL':'INTEGER';
      case'String':return'CHARACTER';
      case'Id':return idType(e.token);
      case'Unary':{const t=exprType(e.expr);if(t==='CHARACTER'){addErr(e.line,e.col,`Operador unário '${e.op.lexeme}' não pode ser aplicado a CHARACTER.`);return'ERRO';}return t;}
      case'Binary':{
        const a=exprType(e.left),b=exprType(e.right);
        if(a==='ERRO'||b==='ERRO')return'ERRO'; // erro já relatado: não propagar em cascata
        if(e.op.type==='CONCAT'){if(a==='CHARACTER'&&b==='CHARACTER')return'CHARACTER';addErr(e.line,e.col,'Concatenação (//) exige dois operandos CHARACTER.');return'ERRO';}
        if(a==='CHARACTER'||b==='CHARACTER'){addErr(e.line,e.col,`Operador '${e.op.lexeme}' não pode ser aplicado a CHARACTER.`);return'ERRO';}
        if(a==='REAL'||b==='REAL')return'REAL';
        if(e.op.type==='BARRA')addWarn(e.line,e.col,'Divisão entre INTEGERs é inteira: a parte fracionária é descartada (ex.: 7/2 = 3).');
        return'INTEGER';
      }
    }
    return'ERRO';
  };
  const checkLoopVar=(token,what)=>{const k=token.lexeme.toLowerCase();if(loopVars.includes(k))addErr(token.line,token.col,`A variável de controle '${token.lexeme}' não pode ser alterada (${what}) dentro do DO.`);};
  const condType=(c)=>{
    if(!c)return; const a=exprType(c.left); if(!c.op||!c.right)return; const b=exprType(c.right);
    if(a==='ERRO'||b==='ERRO')return;
    if((a==='CHARACTER')!==(b==='CHARACTER'))addErr(c.op.line,c.op.col,`Comparação inválida entre ${a} e ${b}.`);
  };
  const isZero=(e)=>e&&((e.kind==='Num'&&Number(e.value.replace(/[dD]/,'e'))===0)||(e.kind==='Unary'&&isZero(e.expr)));
  const walk=(list)=>{for(const s of list||[]){
    switch(s.kind){
      case'Assign':{
        const sym=lookup(s.id); const rt=exprType(s.expr);
        checkLoopVar(s.id,'atribuição');
        if(!sym||rt==='ERRO')break;
        const lt=sym.type;
        if((lt==='CHARACTER')!==(rt==='CHARACTER'))addErr(s.line,s.id.col,`Atribuição incompatível: '${sym.name}' é ${lt} e a expressão é ${rt}.`);
        else if(lt==='INTEGER'&&rt==='REAL')addWarn(s.line,s.id.col,`Valor REAL atribuído a INTEGER '${sym.name}': será truncado.`);
        else if(lt==='CHARACTER'&&s.expr.kind==='String'&&sym.len!=null&&strLen(s.expr.value)>sym.len)addWarn(s.line,s.id.col,`Texto com ${strLen(s.expr.value)} caracteres em '${sym.name}' (CHARACTER(${sym.len})): será cortado.`);
        break;}
      case'Read':s.ids.forEach(t=>{idType(t);checkLoopVar(t,'READ');});break;
      case'Print':s.items.forEach(exprType);break;
      case'If':condType(s.cond);walk(s.thenBody);walk(s.elseBody);break;
      case'DoWhile':condType(s.cond);walk(s.body);break;
      case'Do':{
        let k=null;
        if(s.id){
          const t=idType(s.id); k=s.id.lexeme.toLowerCase();
          if(t!=='INTEGER'&&t!=='ERRO')addErr(s.line,s.id.col,'No recorte didático, a variável de controle do DO deve ser INTEGER.');
          if(loopVars.includes(k))addErr(s.line,s.id.col,`'${s.id.lexeme}' já controla um DO externo.`);
        }
        for(const [e,nm] of [[s.from,'início'],[s.to,'fim'],[s.step,'passo']]){
          if(!e)continue; const t=exprType(e);
          if(t!=='INTEGER'&&t!=='ERRO')addErr(e.line,e.col,`O ${nm} do DO deve ser INTEGER no recorte didático (encontrado ${t}).`);
        }
        if(isZero(s.step))addErr(s.step.line,s.step.col,'O passo do DO não pode ser zero.');
        if(k)loopVars.push(k); walk(s.body); if(k)loopVars.pop();
        break;}
    }
  }};
  walk(ast.body);
  for(const s of symbols.values())if(!s.used&&!s.implicit)addWarn(s.line,s.col,`Variável '${s.name}' declarada mas nunca usada.`);
  return{errors,symbols:[...symbols.values()]};
}

/* ===================== ÁRVORE SINTÁTICA ===================== */
function treeLines(ast){
  const N=(label,kids=[])=>({label,kids:kids.filter(Boolean)});
  const conv=(n)=>{
    if(!n)return N('⚠ (ausente)');
    switch(n.kind){
      case'Program':return N(`Programa ${n.name||'?'}`,[n.decls.length?N('Declarações',n.decls.map(conv)):null,N('Comandos',n.body.map(conv))]);
      case'Decl':return N(`${n.type==='CHARACTER'?`CHARACTER(${n.len})`:n.type}: ${n.ids.map(x=>x.lexeme).join(', ')}`);
      case'Assign':return N(`Atribuição ${n.id.lexeme} =`,[conv(n.expr)]);
      case'Read':return N(`READ ${n.ids.map(x=>x.lexeme).join(', ')}`);
      case'Print':return N(n.write?'WRITE':'PRINT',n.items.map(conv));
      case'If':return N(n.single?'IF (uma linha)':'IF',[conv(n.cond),N('ENTÃO',n.thenBody.map(conv)),n.elseBody.length?N('SENÃO',n.elseBody.map(conv)):null]);
      case'Do':return N(`DO ${n.id?.lexeme||'?'}`,[N('Início',[conv(n.from)]),N('Fim',[conv(n.to)]),n.step?N('Passo',[conv(n.step)]):null,N('Corpo',n.body.map(conv))]);
      case'DoWhile':return N('DO WHILE',[conv(n.cond),N('Corpo',n.body.map(conv))]);
      case'Condition':return N(`Condição ${n.op?.lexeme||'?'}`,[conv(n.left),n.right?conv(n.right):null]);
      case'Binary':return N(`Operação ${n.op.lexeme}`,[conv(n.left),conv(n.right)]);
      case'Unary':return N(`Unário ${n.op.lexeme}`,[conv(n.expr)]);
      case'Id':return N(`ID ${n.token.lexeme}`);
      case'Num':return N(`${n.type} ${n.value}`);
      case'String':return N(`TEXTO ${n.value}`);
      default:return N('⚠ erro');
    }
  };
  const out=[];
  const draw=(t,prefix,isLast,root)=>{
    out.push(root?t.label:prefix+(isLast?'└─ ':'├─ ')+t.label);
    const p=root?'':prefix+(isLast?'   ':'│  ');
    t.kids.forEach((k,idx)=>draw(k,p,idx===t.kids.length-1,false));
  };
  draw(conv(ast),'',true,true);
  return out;
}

/* ===================== CÓDIGO INTERMEDIÁRIO (3 endereços) ===================== */
function generateIR(ast){
  let temp=0,label=0; const lines=[];
  const nt=()=>`t${++temp}`, nl=(p)=>`${p}${++label}`;
  const expr=(e)=>{
    switch(e.kind){
      case'Id':return e.token.lexeme;
      case'Num':case'String':return e.value;
      case'Unary':{const a=expr(e.expr);if(e.op.type==='MAIS')return a;const t=nt();lines.push(`${t} = -${a}`);return t;}
      case'Binary':{const a=expr(e.left),b=expr(e.right),t=nt();lines.push(`${t} = ${a} ${e.op.lexeme} ${b}`);return t;}
    }
    return'?';
  };
  const cond=(c)=>{const a=expr(c.left),b=expr(c.right);return`${a} ${REL_SYM[c.op.type]} ${b}`;};
  const constVal=(e)=>{if(!e)return 1;if(e.kind==='Num')return Number(e.value.replace(/[dD]/,'e'));if(e.kind==='Unary'&&e.expr.kind==='Num'){const v=Number(e.expr.value);return e.op.type==='MENOS'?-v:v;}return null;};
  const stmts=(ss)=>{for(const s of ss||[]){
    switch(s.kind){
      case'Assign':lines.push(`${s.id.lexeme} = ${expr(s.expr)}`);break;
      case'Read':lines.push(`READ ${s.ids.map(x=>x.lexeme).join(', ')}`);break;
      case'Print':lines.push(`PRINT ${s.items.map(expr).join(', ')}`.trimEnd());break;
      case'If':{
        const c=cond(s.cond);
        if(!s.elseBody.length){const lf=nl('FIM_IF');lines.push(`IF_FALSE ${c} GOTO ${lf}`);stmts(s.thenBody);lines.push(`${lf}:`);}
        else{const le=nl('SENAO'),lf=nl('FIM_IF');lines.push(`IF_FALSE ${c} GOTO ${le}`);stmts(s.thenBody);lines.push(`GOTO ${lf}`);lines.push(`${le}:`);stmts(s.elseBody);lines.push(`${lf}:`);}
        break;}
      case'DoWhile':{
        const ls=nl('ENQUANTO'),lf=nl('FIM_ENQUANTO');
        lines.push(`${ls}:`);lines.push(`IF_FALSE ${cond(s.cond)} GOTO ${lf}`);stmts(s.body);lines.push(`GOTO ${ls}`);lines.push(`${lf}:`);
        break;}
      case'Do':{
        // Em Fortran, início, fim e passo são avaliados UMA vez, antes do laço.
        const v=s.id.lexeme, start=nl('DO'), end=nl('FIM_DO');
        lines.push(`${v} = ${expr(s.from)}`);
        const tEnd=nt(); lines.push(`${tEnd} = ${expr(s.to)}`);
        const k=constVal(s.step);
        if(k!==null){
          lines.push(`${start}:`);
          lines.push(`IF ${v} ${k>0?'>':'<'} ${tEnd} GOTO ${end}`);
          stmts(s.body);
          lines.push(k>=0?`${v} = ${v} + ${k}`:`${v} = ${v} - ${-k}`);
        } else {
          // passo variável: usa a contagem de iterações do padrão, max((fim-início+passo)/passo, 0)
          const tStep=nt(); lines.push(`${tStep} = ${expr(s.step)}`);
          const a=nt(),b=nt(),cnt=nt();
          lines.push(`${a} = ${tEnd} - ${v}`);lines.push(`${b} = ${a} + ${tStep}`);lines.push(`${cnt} = ${b} / ${tStep}`);
          lines.push(`${start}:`);lines.push(`IF ${cnt} <= 0 GOTO ${end}`);
          stmts(s.body);
          lines.push(`${v} = ${v} + ${tStep}`);lines.push(`${cnt} = ${cnt} - 1`);
        }
        lines.push(`GOTO ${start}`);lines.push(`${end}:`);
        break;}
    }
  }};
  lines.push(`PROGRAM ${ast.name}`);stmts(ast.body);lines.push(`END PROGRAM ${ast.endName||ast.name}`);
  return lines;
}

function runPipeline(src){
  const lx=lexer(src);
  const p=new Parser(lx.tokens,new Set(lx.errors.map(e=>e.line)));
  const ast=p.parse();
  const sem=semantic(ast);
  const all=[...lx.errors,...p.errors,...sem.errors].sort((a,b)=>a.line-b.line||a.col-b.col);
  const errs=all.filter(e=>e.kind!=='Aviso'), warns=all.filter(e=>e.kind==='Aviso');
  const tree=treeLines(ast);
  const ir=errs.length?null:generateIR(ast);
  return{lx,ast,sem,all,errs,warns,tree,ir};
}

const FortranAnalyzer = { lexer, Parser, semantic, treeLines, generateIR, runPipeline, typeName };

if (typeof window !== 'undefined') window.FortranAnalyzer = FortranAnalyzer;
if (typeof module !== 'undefined' && module.exports) module.exports = FortranAnalyzer;
