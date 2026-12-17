# Missão PC Acre · Oficial Investigador

Aplicativo estático em português do Brasil. O pacote está pronto para servir a partir da raiz de um repositório ou de um subdiretório. Não há instalação nem compilação para publicar.

## Publicação no GitHub Pages

1. Extraia o ZIP no computador. Copie o **conteúdo extraído** para o repositório, mantendo `index.html`, `.nojekyll`, os módulos, `fonts/` e `voz/` no mesmo nível. O arquivo ZIP sozinho não abre o aplicativo no Pages.
2. Envie os arquivos para a branch `main`. Em uma instalação existente, preserve as demais pastas do repositório e substitua apenas os arquivos do app.
3. Em **Settings → Pages → Build and deployment**, escolha **Deploy from a branch**. Selecione **main**, **/(root)** e **Save**.
4. Aguarde a conclusão da publicação e use o endereço mostrado pelo GitHub Pages. Para um projeto chamado `missao-pc-acre`, o endereço usual termina em `/missao-pc-acre/`.
5. Abra **Montar treino**, selecione uma matéria e resolva uma questão. Verifique também **Ouvir**, **Revisão** e **Simulado**.

[Guia do GitHub Pages](https://docs.github.com/pt/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Uso e dados

- O caderno contém 3.589 exercícios autorais de cinco alternativas em 14 matérias, com variações de modelos e 259 itens de estudo. Há 934 exercícios com referência a 91 questões anteriores. As referências do Qconcursos são links externos e podem pedir login. A questão de treino tem enunciado e gabarito próprios.
- **Treinar agora** abre uma rodada de até dez questões do bloco selecionado. Em **Montar treino**, filtre situação, órgão ou banca e quantidade. A opção de um exercício por modelo reduz a repetição de variações.
- **Provas anteriores** permite consultar o original de cada referência. **Revisão** organiza as respostas, os erros e os itens salvos. O simulado usa 100 questões e 160 pontos. Distribuir as 60 específicas em dez por matéria é uma escolha de treino.
- O navegador guarda o progresso e os marcadores em armazenamento local. Dados da sessão atual não são exportados aqui. Trocar o domínio, trocar o navegador ou limpar os dados do site não transfere o histórico.
- A **Leitura automática** vem ligada. Sempre que você abre ou troca de questão, o Cadu lê o enunciado. Nos treinos, o **Modo professor** acrescenta a explicação do que a questão pede. No simulado, o Cadu lê apenas o enunciado. As cinco alternativas ficam na tela. A correção em áudio está disponível sob demanda.
- Use o botão **Leitura automática** na questão ou em **Voz e leitura** para ligar ou desligar. O navegador guarda a sua escolha. **Parar** interrompe apenas a leitura atual. Para repetir a leitura, toque em **Ouvir**. Se o navegador não liberar o áudio ao recarregar a página, toque em **Ouvir** uma vez.
- **Voz e leitura → Testar voz** traz uma questão de português com explicação. A amostra em MP3 tem cerca de 225 KB. Desmarque **Modo professor nos treinos** para manter a leitura direta. As preferências são salvas no navegador.
- O Cadu é um sintetizador de voz masculina em português brasileiro. **Voz e leitura** permite escutar uma amostra e ajustar velocidade e leitura automática. A primeira leitura do texto baixa aproximadamente 43 MB de arquivos da própria hospedagem. Use Wi-Fi. O processamento ocorre no navegador. Se o aparelho não conseguir executar o modelo, o app tenta a voz do sistema.
- O conteúdo foi organizado para o edital S02 de 2026. Confira o edital e as retificações em **Edital e fontes**. Use os exercícios como material independente de estudo.

## Código e manutenção

- `index.html`, `style.css` e `app.mjs` formam a interface.
- `core.mjs` cuida de sorteios, distribuição e pontuação.
- `programa.mjs` contém o programa de estudos, os bizus e os 160 exercícios da primeira versão. `banco.mjs` contém os exercícios adicionais e as referências. `extras.mjs` traz os ícones adicionais da interface. Os módulos são o próprio código-fonte.
- Nos dados, `a[0]` é a alternativa correta. A ordem visível é sorteada em cada rodada. Preserve os identificadores de questões já distribuídas para manter a compatibilidade dos históricos.
- `guias.mjs` contém 1.307 explicações para os 3.589 exercícios. Variações numéricas podem usar a mesma orientação. O identificador da questão tem prioridade sobre o do modelo. `narracao.mjs` define a sequência de leitura, o ritmo das pausas e a preparação de números, siglas, símbolos e palavras para a voz.
- `voz/leitor.js` executa o modelo Cadu em um Web Worker. Os quatro arquivos `cadu-*.bin` contêm os pesos e o grafo em formato compacto, com índice em `indice.json`. `falas.bin` contém as sequências fonéticas. Mantenha os nomes e subdiretórios.
- As pastas `ferramentas/` e `tests/` são auxiliares para manutenção. As dependências de desenvolvimento não são necessárias no GitHub Pages.
- Para testar localmente, na raiz extraída rode `python3 -m http.server 8000` e abra http://localhost:8000/ . Um servidor HTTP é necessário para módulos e áudio.
- Com Node.js 20 ou posterior, rode `node tests/verificar.mjs` para conferir o banco. Rode `node tests/fluxo.mjs` para testar a troca de questões e as preferências de leitura em memória.
- Se alterar textos do banco, rode `python3 ferramentas/atualizar_voz.py` a partir da raiz, em ambiente com Node, FFmpeg e os pacotes de `ferramentas/requirements.txt` instalados. Ao publicar, atualize a versão de `falas.bin` no leitor, a do leitor e a da amostra em `app.mjs` e as de recursos em `index.html` para renovar o cache. Rode os testes depois de gerar as falas.
- Os arquivos de implantação não incluem credenciais, histórico de Git ou configurações privadas da plataforma de origem.

## Créditos

O modelo [Piper pt_BR Cadu](https://huggingface.co/rhasspy/piper-voices/tree/main/pt/pt_BR/cadu/medium) está descrito em `voz/cadu.md`. O executor ONNX Runtime Web 1.22.0 tem licença MIT em `voz/onnx-LICENSE.txt`. Licenças de fontes e dos ícones acompanham os arquivos. Os textos das questões originais de terceiros são consultados nos links de referência.

