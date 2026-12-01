# Pré-encomenda Kurent

## Como funciona
1. O cliente escolhe as peças disponíveis (`preorder: true` em `data.js`) e envia o pedido com nome, WhatsApp, zona na Praia e forma de entrega. Ainda não paga nada.
2. O pedido é guardado e o cliente recebe um número (ex.: `PE-M1A2B3XY`). A confirmação só aparece **depois** de o pedido ficar gravado; se falhar, o pedido fica guardado no telemóvel do cliente para tentar outra vez e há um botão para o enviar por WhatsApp.
3. A equipa contacta o cliente por WhatsApp. A reserva só conta quando ele paga o **sinal** (por defeito 50%, em 48 horas). Sem sinal, cancela-se.
4. Produz-se pelas reservas **confirmadas** (com sinal), mais uma pequena margem.

As regras (sinal, prazo, máximo por peça, formas de pagamento e entrega, número de WhatsApp) estão em `KURENT_CONFIG.preorder`, no ficheiro `data.js`.

## Onde ficam os pedidos

### No link de pré-visualização do Claude
Os pedidos vão para a base de dados do próprio artifact. Só funciona para quem abre o link com sessão do Claude e permissão de contribuir. Serve para testarem entre vocês. Os pedidos veem-se em `admin.html` (só para quem pode editar o link), com totais por peça e tamanho, mudança de estado e exportação CSV.

### No site público (Netlify, Vercel, etc.): Google Sheets
1. Criem uma folha Google Sheets (ex.: "Kurent pré-encomendas").
2. Na folha: **Extensões → Apps Script**. Apaguem o que lá estiver e colem o conteúdo de `Code.gs`. Guardem.
3. **Implementar → Nova implementação → Tipo: Aplicação Web**. Executar como: **Eu**. Quem tem acesso: **Qualquer pessoa**. Implementem e autorizem.
4. Copiem o endereço que termina em `/exec` e coloquem-no em `data.js`, em `preorder.endpoint`.
5. Testem com um pedido: aparece uma linha por peça na aba **Pedidos**. A coluna `estado` mudam vocês à mão (pendente → confirmado → entregue / cancelado).

Para ver o que produzir: na folha, **Inserir → Tabela dinâmica** com linhas `peca` e `tamanho`, valores `SOMA de quantidade`, e filtro `estado = confirmado`.
