import { describe, expect, it } from 'vitest';
import { evolutionUpsertSchema, parseIncoming, parseMirrored } from '@/lib/evolution';

function payload(remoteJid: string, fromMe = false, remoteJidAlt?: string) {
  return evolutionUpsertSchema.parse({
    event: 'messages.upsert', instance: 'teste',
    data: {
      key: { remoteJid, fromMe, id: 'lid-test', ...(remoteJidAlt ? { remoteJidAlt } : {}) },
      pushName: 'Contato', message: { conversation: 'Quero conhecer os passeios' },
    },
  });
}

describe('espelhamento de identificadores WhatsApp', () => {
  it('aceita mensagem recebida com LID nos dois caminhos', () => {
    const event = payload('220078721257517@lid');
    expect(parseIncoming(event)?.phone).toBe('220078721257517');
    expect(parseMirrored(event)).toMatchObject({ phone: '220078721257517', from: 'cliente', text: 'Quero conhecer os passeios' });
  });
  it('espelha mensagens da equipe com LID sem tratá-las como recebidas', () => {
    const event = payload('220078721257517@lid', true);
    expect(parseIncoming(event)).toBeNull();
    expect(parseMirrored(event)).toMatchObject({ phone: '220078721257517', from: 'agente' });
  });
  it('prefere o telefone alternativo informado pela Evolution', () => {
    const event = payload('220078721257517@lid', false, '5511991122334@s.whatsapp.net');
    expect(parseIncoming(event)?.phone).toBe('5511991122334');
    expect(parseMirrored(event)?.phone).toBe('5511991122334');
  });
  it('preserva o formato tradicional', () => {
    expect(parseMirrored(payload('5511991122334@s.whatsapp.net'))?.phone).toBe('5511991122334');
  });
  it('continua ignorando grupos, status e identificadores inválidos', () => {
    for (const jid of ['120363219657838855@g.us', 'status@broadcast', 'abc@lid', '123@lid']) {
      const event = payload(jid, false, '5511991122334@s.whatsapp.net');
      expect(parseIncoming(event)).toBeNull();
      expect(parseMirrored(event)).toBeNull();
    }
  });
});