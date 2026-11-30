# Analisador de Fortran - Trabalho de Compiladores

Projeto acadêmico da disciplina de **Compiladores - UFOPA (2026.2)**.


A ferramenta recebe código-fonte escrito em um **recorte de Fortran 90 em formato livre** e executa:

- análise léxica;
- análise sintática;
- análise semântica;
- tabela de símbolos;
- tratamento de erros;
- árvore sintática simplificada;
- geração de representação intermediária simples.

O objetivo é aplicar os conceitos estudados na disciplina. O projeto não tenta substituir um compilador Fortran completo, como o GNU Fortran.

## Linguagens utilizadas

É importante separar a linguagem **analisada** da linguagem usada para **implementar** a ferramenta:

- **Linguagem-fonte analisada:** Fortran 90 (recorte definido no relatório).
- **Implementação do analisador:** JavaScript.
- **Interface:** HTML e CSS.

JavaScript foi escolhido para permitir que o protótipo rode diretamente no navegador, sem instalação de bibliotecas ou servidor.

## Como executar
### Forma 1
1. Acesse o link
https://paulovitorlp.github.io/compiladores-fortran-ufopa/

### Forma 2
1. Baixe ou clone este repositório.
2. Abra o arquivo `index.html` no Chrome, Edge ou Firefox.
3. O programa `calcular_media` já aparecerá na área de código.
4. Clique em **Analisar**.
5. Consulte as abas **Tokens**, **Símbolos**, **Árvore**, **Código intermediário** e **Erros**.

Não é necessário instalar Node.js para usar a interface.

### Executar os testes

Os testes não usam bibliotecas externas. Se o Node.js estiver instalado:

```bash
node testes/testes.js
```

A saída esperada é:

```text
Todos os testes passaram.
```

## Estrutura do repositório

```text
compiladores-fortran/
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
├── testes/
│   └── testes.js
└── docs/
    ├── Relatorio_Final_Fortran_Compiladores.docx
    └── Relatorio_Final_Fortran_Compiladores.pdf
```

## Escopo aceito

O protótipo cobre principalmente:

- `program` / `end program`;
- `implicit none`;
- declarações `integer`, `real` e `character` simples;
- `read` e `print` com formatação dirigida por lista (`*`);
- atribuições;
- expressões com `+`, `-`, `*`, `/` e `**`;
- operadores relacionais `==`, `/=`, `<`, `>`, `<=` e `>=`;
- `if / then / else / end if`;
- `do / end do`;
- comentários iniciados por `!`;
- textos entre aspas simples ou duplas.

Ficam fora do recorte recursos como continuação de linha com `&`, notação exponencial, módulos, funções, subrotinas, arrays e vários recursos avançados da linguagem.

## Integrantes

- Elyon Oliveira dos Santos
- Paulo Vitor Loiola Palheta

**Docente:** Fellipe Augusto Santana Queiroz
