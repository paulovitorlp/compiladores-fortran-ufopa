const assert = require('assert');
const { runPipeline } = require('../js/analisador.js');

function analisar(codigo) {
  return runPipeline(codigo);
}

function semErros(nome, codigo) {
  const r = analisar(codigo);
  assert.strictEqual(r.errs.length, 0, `${nome}: esperava 0 erros, recebeu ${r.errs.length}\n${r.errs.map(e => e.msg).join('\n')}`);
  return r;
}

// 1. Programa básico usado no trabalho.
semErros('calcular_media', `program calcular_media
  implicit none
  real :: nota1, nota2, media
  read *, nota1, nota2
  media = (nota1 + nota2) / 2.0
  print *, "Media:", media
end program calcular_media`);

// 2. Precedência corrigida do Fortran: -2**2 = -(2**2).
{
  const r = semErros('precedência -2**2', `program teste
  implicit none
  integer :: x
  x = -2**2
end program teste`);
  const ir = r.ir.join('\n');
  assert(ir.includes('t1 = 2 ** 2'), 'A potência deve ser calculada antes do sinal unário.');
  assert(ir.includes('t2 = -t1'), 'O sinal negativo deve ser aplicado depois da potência.');
  assert(ir.includes('x = t2'), 'A atribuição final deveria usar o temporário negativo.');
}

// 3. Parênteses mudam a ordem: (-2)**2.
{
  const r = semErros('precedência (-2)**2', `program teste
  implicit none
  integer :: x
  x = (-2)**2
end program teste`);
  const ir = r.ir.join('\n');
  assert(ir.includes('t1 = -2'), 'Dentro dos parênteses, -2 deve ser formado primeiro.');
  assert(ir.includes('t2 = t1 ** 2'), 'Depois, a potência deve usar o valor entre parênteses.');
}

// 4. Exponenciação é associativa à direita: 2**3**2 = 2**(3**2).
{
  const r = semErros('associatividade da potência', `program teste
  implicit none
  integer :: x
  x = 2**3**2
end program teste`);
  const ir = r.ir.join('\n');
  assert(ir.includes('t1 = 3 ** 2'), '3**2 deve ser formado primeiro.');
  assert(ir.includes('t2 = 2 ** t1'), '2 deve ser elevado ao resultado de 3**2.');
}

// 5. Variável não declarada com IMPLICIT NONE deve produzir erro semântico.
{
  const r = analisar(`program teste
  implicit none
  integer :: x
  x = y + 1
end program teste`);
  assert(r.errs.some(e => e.kind === 'Semântico' && /não declarado/i.test(e.msg)), 'Esperava erro para variável não declarada.');
}

// 6. Caractere inválido deve produzir erro léxico.
{
  const r = analisar(`program teste
  implicit none
  integer :: x
  x = 1 @ 2
end program teste`);
  assert(r.errs.some(e => e.kind === 'Léxico'), 'Esperava erro léxico para @.');
}

// 7. Recursos ampliados da versão atual: DO, IF de uma linha e concatenação.
semErros('recursos ampliados', `program notas
  implicit none
  integer :: i, aprovados
  real :: nota
  character(len=20) :: situacao
  aprovados = 0
  do i = 1, 3
    nota = 7.0
    if (nota >= 7.0) aprovados = aprovados + 1
  end do
  situacao = "OK"
  print *, "Situacao: " // situacao
end program notas`);

console.log('Todos os testes passaram.');
