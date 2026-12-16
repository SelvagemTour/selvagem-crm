# Persistência e atendimento real
- [x] Salvar clientes, conversas, passeios, fluxos e logs sem exemplos automáticos.
- [x] Conectar configuração, QR, status e envio real da Evolution com chave protegida.
- [x] Receber webhook autenticado, sem duplicatas, com buffer de oito mensagens.
- [x] Validar compilação, testes, permissões de leitura e páginas no navegador.
- [ ] Testar WhatsApp externo com servidor e chave do usuário (aguarda configuração).
- [ ] Confirmar convites reais por e-mail (aguarda conta da equipe).

# Finalização do CRM observador no Supabase externo
- [x] Criar estrutura CRM isolada sem alterar reservas ou seus acessos.
- [x] Finalizar configuração da OpenAI com controles administrativos.
- [x] Tornar o monitor somente leitura e bloquear envio no servidor.
- [x] Validar resumo cumulativo, tags manuais, deduplicação e concorrência (testes unitários e verificações SQL revertidas).
- [x] Validar 29 testes, compilação, login e proteção das páginas; revisão concluída.
- [ ] Testar OpenAI e WhatsApp externos (aguarda chaves e instância do usuário).
- [ ] Validar páginas com sessão real no Supabase externo (sessão automática indisponível; requer teste do usuário).
- [ ] Revisar avisos preexistentes do sistema de reservas (fora do escopo desta finalização).

# Exclusão e integração de vendas
- [ ] Adicionar exclusão confirmada de conversas e clientes, sem afetar reservas.
- [ ] Cruzar reservas confirmadas por telefone e somar vendas no CRM.
- [ ] Usar catálogo oficial e mostrar passeio abaixo das tags.
- [ ] Validar permissões, testes e telas; salvar alterações.

# Solicitação atual
- [ ] Separar exclusão de conversa e cliente com confirmação.
- [ ] Salvamento explícito e ativação de fluxos com confirmação de persistência.
- [ ] Carregar contatos e fluxos salvos em simulação isolada.
- [ ] Validar testes e compilação.
- [ ] Implementar fila persistente e executor de automações reais, ativadas explicitamente.
- [ ] Conectar agendador externo (duas verificações diárias; aguarda configuração na hospedagem).
