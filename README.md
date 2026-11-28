# Analisador de Fortran - Trabalho de Compiladores

Projeto acadêmico da disciplina de **Compiladores - UFOPA (2026.2)**.

## O que foi implementado

A ferramenta recebe código-fonte escrito em um **recorte de Fortran 90 em formato livre** e executa:

- análise léxica;
- análise sintática;
- análise semântica;
- tabela de símbolos;
- tratamento de erros e avisos;
- árvore sintática simplificada;
- geração de representação intermediária em três endereços.

O objetivo é aplicar os conceitos estudados na disciplina. O projeto não pretende substituir um compilador Fortran completo, como o GNU Fortran.

## Linguagens utilizadas

- **Linguagem-fonte analisada:** Fortran 90, considerando o recorte definido para o trabalho.
- **Implementação do analisador:** JavaScript.
- **Interface:** HTML e CSS.

JavaScript foi escolhido para permitir que o protótipo seja executado diretamente no navegador, sem bibliotecas externas ou servidor.

## Como executar

### Pelo navegador

1. Baixe ou clone este repositório.
2. Abra `index.html` no Chrome, Edge ou Firefox.
3. O exemplo `calcular_media` será carregado automaticamente.
4. Clique em **Analisar**.
5. Consulte as abas **Tokens**, **Símbolos**, **Árvore**, **Código intermediário** e **Erros e avisos**.

Não é necessário instalar Node.js para usar a interface.

### Pelo GitHub Pages

Com o GitHub Pages ativado na branch `main` e pasta `/(root)`, a aplicação pode ser usada diretamente pelo endereço público do repositório.

### Executar os testes

Com Node.js instalado, execute na raiz do projeto:

```bash
node testes/testes.js
```

A saída esperada é:

```text
Todos os testes passaram.
```

Os testes incluem casos de análise válida, erros léxicos e semânticos e verificações de precedência, incluindo `-2**2`, `(-2)**2` e `2**3**2`.

## Estrutura do repositório

```text
compiladores-fortran-ufopa/
├── index.html
├── README.md
├── css/
│   └── style.css
├── js/
│   ├── analisador.js
│   └── app.js
├── exemplos/
│   ├── calcular_media.f90
│   ├── exemplo_if_do.f90
│   └── exemplo_com_erros.f90
└── testes/
    └── testes.js
```

## Escopo aceito pela versão atual

O protótipo cobre principalmente:

- `program` / `end program`;
- `implicit none`;
- declarações `integer`, `real` e `character(len=n)`;
- `read`, `print` e `write` com formato livre nos casos implementados;
- atribuições;
- expressões com `+`, `-`, `*`, `/` e `**`;
- concatenação de texto com `//`;
- operadores relacionais `==`, `/=`, `<`, `>`, `<=`, `>=` e as formas `.eq.`, `.ne.`, `.lt.`, `.le.`, `.gt.` e `.ge.`;
- `if / then / else if / else / end if`;
- `if` lógico de uma linha nos comandos implementados;
- `do / end do`, com passo opcional;
- `do while`;
- comentários iniciados por `!`;
- textos entre aspas simples ou duplas;
- números reais em notação exponencial, nos formatos reconhecidos pelo analisador;
- continuação de linha com `&`;
- `;` como separador de instruções.

### Precedência de potência

A implementação respeita a precedência adotada para a exponenciação: `**` é associativo à direita e tem precedência sobre o sinal unário inicial. Assim:

- `-2**2` é interpretado como `-(2**2)`;
- `(-2)**2` mantém o valor negativo dentro dos parênteses;
- `2**3**2` é interpretado como `2**(3**2)`.

## Limitações do recorte

Entre os recursos que não fazem parte da implementação estão módulos, subrotinas, funções, arrays e diversos recursos avançados da linguagem. Operadores e valores lógicos como `.and.`, `.or.`, `.not.`, `.true.` e `.false.` também são sinalizados como fora do recorte didático atual.

## Integrantes

- Elyon Oliveira dos Santos
- Paulo Vitor Loiola Palheta
- Carlos Henrique Guimarães Silva

**Docente:** Fellipe Augusto Santana Queiroz
