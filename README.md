# Selvagem CRM

Eu quero fazer um sistema de atendimento diferente voltado para sistemas de viagens e passeios, começando do zero com dados mockados para depois integrar com o Supabase existente.

O sistema precisa ter:
1. Módulo de Atendimento Inteligente com Buffer Enxuto:
- Armazena apenas as últimas mensagens para saber a última interação e contexto imediato.
- Faz um resumo do que o cliente quer e define tags específicas (ex: interesse no passeio X, aguardando pagamento, fechado).
- Interface de chat limpa com o resumo da IA em destaque no topo/lateral e as tags ativas.

2. Módulo de Clientes / Leads (CRM de Turismo):
- Salva cada cliente que fala pelo WhatsApp.
- Exibe o perfil do cliente com dados de contato e histórico de compras e passeios já realizados (preparado para conectar à estrutura do Supabase existente).

3. Módulo para Criação de Fluxos de Automação:
- Construtor visual de réguas e fluxos de automação com gatilhos (ex: tag aplicada, tempo sem resposta, reserva pendente de pagamento).
- Ações automatizadas para enviar sozinho mensagem via WhatsApp:
  * Lembrar pagamento pendente (PIX/link com tempo limite).
  * Follow-up falando sobre o passeio que a pessoa queria para fechar a compra (com fotos, detalhes e condições especiais).
- Histórico e logs de disparos executados por lead.

4. Integração com Evolution API:
- Tela de configuração da Evolution API (URL do servidor, Global/Instance API Key, nome da instância, status de conexão e QR Code).
- Webhook receptor e disparos automáticos.
- Simulador/playground interativo para testar o recebimento de mensagens e o disparo dos fluxos com dados mockados.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/102f3563-e654-4de9-b82b-1438bbe02cb7).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
