'use strict';

const EXAMPLE = `program calcular_media
    implicit none
    real :: nota1, nota2, media
    print *, "Digite as duas notas:"
    read *, nota1, nota2
    media = (nota1 + nota2) / 2.0
    print *, "Media:", media
end program calcular_media`;

const BAD_EXAMPLE = `program calcular_media
    implicit none
    real :: nota1, media
    read *, nota1, nota2
    media = (nota1 + nota2) @ 2.0
    print *, "Media:, media
end program outro_nome`;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
}

function renderTable(element, headers, rows) {
  element.innerHTML = `<table><thead><tr>${headers.map(h => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

function runAnalysis() {
  const source = document.getElementById('source').value;
  const result = FortranAnalyzer.analyze(source);

  renderTable(
    document.getElementById('tokens'),
    ['#', 'Token', 'Lexema', 'Linha', 'Coluna'],
    result.tokens.filter(t => t.type !== 'EOF').map((t, i) => [i + 1, t.type, t.lexeme, t.line, t.col])
  );

  renderTable(
    document.getElementById('symbols'),
    ['Identificador', 'Tipo', 'Linha de declaração'],
    result.symbols.map(s => [s.name, s.type, s.line])
  );

  document.querySelector('#tree pre').textContent = FortranAnalyzer.treeLines(result.ast).join('\n');
  document.querySelector('#ir pre').textContent = result.ir.join('\n');
  document.querySelector('#errors pre').textContent = result.errors.length
    ? result.errors.map(e => `[${e.kind}] linha ${e.line}, coluna ${e.col}: ${e.msg}`).join('\n')
    : 'Nenhum erro encontrado.';

  const status = document.getElementById('status');
  if (result.errors.length) {
    status.className = 'status err';
    status.innerHTML = `Análise concluída com <b>${result.errors.length}</b> erro(s).`;
  } else {
    status.className = 'status ok';
    status.textContent = 'Análise concluída sem erros no recorte implementado.';
  }
}

document.getElementById('analyze').addEventListener('click', runAnalysis);
document.getElementById('example').addEventListener('click', () => { document.getElementById('source').value = EXAMPLE; runAnalysis(); });
document.getElementById('badexample').addEventListener('click', () => { document.getElementById('source').value = BAD_EXAMPLE; runAnalysis(); });
document.getElementById('clear').addEventListener('click', () => {
  document.getElementById('source').value = '';
  const status = document.getElementById('status');
  status.className = 'status';
  status.textContent = 'Clique em Analisar para iniciar.';
  ['tokens', 'symbols'].forEach(id => { document.getElementById(id).innerHTML = ''; });
  ['tree', 'ir', 'errors'].forEach(id => { document.querySelector(`#${id} pre`).textContent = ''; });
});

document.querySelectorAll('.tab').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tabpane').forEach(p => p.classList.remove('active'));
    button.classList.add('active');
    document.getElementById(button.dataset.tab).classList.add('active');
  });
});

document.getElementById('source').value = EXAMPLE;
