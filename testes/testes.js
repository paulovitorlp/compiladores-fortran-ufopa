const assert = require('assert');
const A = require('../js/analisador.js');

const ok = `program calcular_media
    implicit none
    real :: nota1, nota2, media
    read *, nota1, nota2
    media = (nota1 + nota2) / 2.0
    print *, "Media:", media
end program calcular_media`;

let r = A.analyze(ok);
assert.strictEqual(r.errors.length, 0, `Programa válido deveria ter 0 erros: ${JSON.stringify(r.errors)}`);
assert.ok(r.tokens.some(t => t.type === 'NUM_REAL' && t.lexeme === '2.0'));
assert.deepStrictEqual(r.symbols.map(s => s.name), ['nota1', 'nota2', 'media']);
assert.ok(r.ir.some(line => line.includes('nota1 + nota2')));

r = A.analyze(`program x
implicit none
real :: a
a = 1.0 @ 2.0
end program x`);
assert.ok(r.errors.some(e => e.kind === 'Léxico'));

r = A.analyze(`program x
implicit none
real a
end program x`);
assert.ok(r.errors.some(e => e.kind === 'Sintático'));

r = A.analyze(`program x
implicit none
real :: a
a = b + 1.0
end program x`);
assert.ok(r.errors.some(e => e.kind === 'Semântico' && e.msg.includes("'b'")));

r = A.analyze(`program x
implicit none
integer :: i
real :: media
media = 7.0
if (media >= 7.0) then
print *, "Aprovado"
else
print *, "Reprovado"
end if
do i = 1, 3
print *, i
end do
end program x`);
assert.strictEqual(r.errors.length, 0, `IF/DO válido deveria ter 0 erros: ${JSON.stringify(r.errors)}`);

r = A.analyze(`program x
implicit none
character :: nome
nome = "A"
print *, nome
end program x`);
assert.strictEqual(r.errors.length, 0, `Atribuição CHARACTER deveria ser aceita: ${JSON.stringify(r.errors)}`);

// Precedência da exponenciação em Fortran: ** antes do sinal unário.
r = A.analyze(`program x
implicit none
integer :: a
a = -2**2
end program x`);
assert.strictEqual(r.errors.length, 0, `-2**2 deveria ser aceito: ${JSON.stringify(r.errors)}`);
assert.ok(r.ir.some(line => line === 't1 = 2 ** 2'), `IR deveria calcular a potência antes do sinal: ${JSON.stringify(r.ir)}`);
assert.ok(r.ir.some(line => line === 't2 = -t1'), `IR deveria aplicar o sinal depois da potência: ${JSON.stringify(r.ir)}`);

r = A.analyze(`program x
implicit none
integer :: a
a = (-2)**2
end program x`);
assert.strictEqual(r.errors.length, 0, `(-2)**2 deveria ser aceito: ${JSON.stringify(r.errors)}`);
assert.ok(r.ir.some(line => line === 't1 = -2'), `IR deveria manter -2 dentro dos parênteses: ${JSON.stringify(r.ir)}`);
assert.ok(r.ir.some(line => line === 't2 = t1 ** 2'), `IR deveria elevar (-2) ao quadrado: ${JSON.stringify(r.ir)}`);

r = A.analyze(`program x
implicit none
integer :: a
a = 2**3**2
end program x`);
assert.strictEqual(r.errors.length, 0, `2**3**2 deveria ser aceito: ${JSON.stringify(r.errors)}`);
assert.ok(r.ir.some(line => line === 't1 = 3 ** 2'), `** deve ser associativo à direita: ${JSON.stringify(r.ir)}`);
assert.ok(r.ir.some(line => line === 't2 = 2 ** t1'), `IR deveria representar 2**(3**2): ${JSON.stringify(r.ir)}`);

console.log('Todos os testes passaram.');
