// Interface do analisador. A lógica de compilação fica em analisador.js.
const analyzer = window.FortranAnalyzer;
if (!analyzer) throw new Error('analisador.js não foi carregado. Verifique o caminho js/analisador.js.');
const { runPipeline } = analyzer;
const typeName = s => s.type === 'CHARACTER' ? `CHARACTER(${s.len ?? 1})` : s.type;

const EXAMPLE = `program calcular_media
    implicit none
    real :: nota1, nota2, media
    print *, "Digite as duas notas:"
    read *, nota1, nota2
    media = (nota1 + nota2) / 2.0
    print *, "Media:", media
end program calcular_media`;
const FULL = `program notas_turma
    implicit none
    integer :: i, n, aprovados
    real :: nota, soma, media
    character(len=20) :: situacao

    print *, "Quantos alunos?"
    read *, n
    soma = 0.0
    aprovados = 0

    do i = 1, n
        print *, "Nota do aluno", i
        read *, nota
        soma = soma + nota
        if (nota >= 7.0) aprovados = aprovados + 1
    end do

    media = soma / n
    if (media >= 7.0) then
        situacao = "Turma boa"
    else if (media >= 5.0) then
        situacao = "Turma regular"
    else
        situacao = "Turma fraca"
    end if

    print *, "Media: ", media, " - " // situacao
    print *, "Aprovados:", aprovados
end program notas_turma`;
const BAD = `program calcular_media
    implicit none
    real :: nota1, media
    read *, nota1, nota2
    media = (nota1 + nota2) @ 2.0
    print *, "Media:, media
end program outro_nome`;

function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function renderTable(el,headers,rows){el.innerHTML=`<table><thead><tr>${headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;}

function clearPanes(){['tokens','symbols'].forEach(id=>document.getElementById(id).innerHTML='');['tree','ir','errors'].forEach(id=>document.querySelector('#'+id+' pre').textContent='');}
function analyze(){
  const st=document.getElementById('status');
  try{
    const r=runPipeline(document.getElementById('source').value);
    renderTable(document.getElementById('tokens'),['#','Token','Lexema','Linha','Coluna'],r.lx.tokens.filter(x=>x.type!=='EOF').map((x,i)=>[i+1,x.type,x.lexeme,x.line,x.col]));
    renderTable(document.getElementById('symbols'),['Identificador','Tipo','Declaração','Usada'],r.sem.symbols.map(s=>[s.name,typeName(s),s.implicit?`implícita (linha ${s.line})`:`linha ${s.line}`,s.used?'sim':'não']));
    document.querySelector('#tree pre').textContent=r.tree.join('\n');
    document.querySelector('#ir pre').textContent=r.ir?r.ir.join('\n'):'Código intermediário não gerado: corrija os erros primeiro.';
    document.querySelector('#errors pre').textContent=r.all.length?r.all.map(e=>`[${e.kind}] linha ${e.line}, coluna ${e.col}: ${e.msg}`).join('\n'):'Nenhum erro ou aviso encontrado.';
    const w=r.warns.length?` e <b>${r.warns.length}</b> aviso(s)`:'';
    if(r.errs.length){st.className='status err';st.innerHTML=`Análise concluída com <b>${r.errs.length}</b> erro(s)${w}.`;}
    else if(r.warns.length){st.className='status warn';st.innerHTML=`Análise concluída sem erros, com <b>${r.warns.length}</b> aviso(s).`;}
    else{st.className='status ok';st.innerHTML='Análise concluída sem erros no subconjunto didático.';}
  }catch(e){
    console.error(e); clearPanes();
    st.className='status err'; st.innerHTML='Falha interna do analisador: '+esc(e.message);
  }
}
const sourceEl=document.getElementById('source');
document.getElementById('analyze').onclick=analyze;
document.getElementById('example').onclick=()=>{sourceEl.value=EXAMPLE;analyze();};
document.getElementById('fullexample').onclick=()=>{sourceEl.value=FULL;analyze();};
document.getElementById('badexample').onclick=()=>{sourceEl.value=BAD;analyze();};
document.getElementById('clear').onclick=()=>{sourceEl.value='';const st=document.getElementById('status');st.className='status';st.innerHTML='Clique em <b>Analisar</b> para iniciar.';clearPanes();};
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.remove('active'));document.querySelectorAll('.tabpane').forEach(x=>x.classList.remove('active'));b.classList.add('active');document.getElementById(b.dataset.tab).classList.add('active');});
sourceEl.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();analyze();}});
sourceEl.value=EXAMPLE;
