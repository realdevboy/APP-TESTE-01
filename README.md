# PFO — dinheiro com destino

Aplicativo web responsivo para organização financeira pessoal. Pode ser instalado como PWA e funciona sem servidor de aplicação.

## Acessar

Após habilitar o GitHub Pages, o app ficará disponível em:

https://realdevboy.github.io/APP-TESTE-01/

## Executar localmente

Abra `index.html` em um navegador moderno ou inicie um servidor local:

```bash
python3 -m http.server 8080
```

Acesse `http://localhost:8080`.

## Dados e privacidade

- Os registros ficam no armazenamento local (`localStorage`) do navegador.
- Não há backend, autenticação ou sincronização entre dispositivos nesta versão.
- Limpar os dados/cache do navegador pode apagar os registros. Use a opção de exportação/backup do aplicativo regularmente.

## Publicação

O GitHub Actions publica automaticamente a branch `main` no GitHub Pages por meio do workflow em `.github/workflows/deploy-pages.yml`.

## Observações

Valores iniciais do app são exemplos editáveis. Confirme obrigações fiscais com um profissional contábil.
