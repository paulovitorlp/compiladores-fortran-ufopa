# Como publicar este trabalho no GitHub

A entrega pede um **repositório público** com as implementações organizadas e documentadas.

## Opção 1 - Pelo site do GitHub

1. Entre em https://github.com/ e faça login.
2. Clique em **New repository**.
3. Nome sugerido: `compiladores-fortran-ufopa`.
4. Marque o repositório como **Public**.
5. Não é necessário adicionar README pelo GitHub, pois este projeto já possui `README.md`.
6. Clique em **Create repository**.
7. Na página do novo repositório, escolha **uploading an existing file**.
8. Envie o conteúdo desta pasta mantendo as pastas `css`, `js`, `exemplos`, `testes` e `docs`.
9. Faça o commit dos arquivos.
10. Copie o endereço público do repositório e envie junto com o relatório no SIGAA.

Exemplo de endereço final:

```text
https://github.com/SEU_USUARIO/compiladores-fortran-ufopa
```

## Opção 2 - Pelo Git no terminal

Depois de criar um repositório público vazio no GitHub, abra o terminal dentro desta pasta e execute:

```bash
git init
git add .
git commit -m "Entrega do trabalho de Compiladores - Fortran"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/compiladores-fortran-ufopa.git
git push -u origin main
```

Troque `SEU_USUARIO` pelo nome da conta do GitHub.

## Antes de enviar o link

Confira na página pública do GitHub se aparecem:

- `README.md`;
- `index.html`;
- pasta `js` com o código do analisador;
- pasta `exemplos` com os arquivos Fortran;
- pasta `testes`;
- pasta `docs` com o relatório em PDF.

Abra o README pelo próprio GitHub e confirme que as instruções estão legíveis.
