import { describe, expect, it } from 'vitest';
import {
  AGENTES_VALIDOS_HISTORICO,
  PREFIXO_BACKUP_CONTA_V2,
  PREFIXO_HISTORICO_CONTA_V2,
  PROVEDORES_CONTA_HISTORICO,
  construirChaveBackupHistoricoAgente,
  construirChaveHistoricoAgente,
  construirContextoHistoricoAgente,
  normalizarContaCanonicaHistorico,
  validarAgentIdHistorico,
} from '@/dominio/agentes/HistoricoConta';

describe('IA-03 B3.3b3a — Domínio puro de chaves por conta dos Agentes', () => {
  it('constrói chaves v2 e backup v2 exatas por conta canônica Firebase/Django e agente válido', () => {
    expect(AGENTES_VALIDOS_HISTORICO).toEqual(['ensino-medio', 'fundamental-2']);
    expect(PROVEDORES_CONTA_HISTORICO).toEqual(['firebase', 'django']);
    expect(PREFIXO_HISTORICO_CONTA_V2).toBe('agente_history_v2:');
    expect(PREFIXO_BACKUP_CONTA_V2).toBe('agente_history_backup_v2:');

    expect(construirChaveHistoricoAgente('firebase:prof-a', 'ensino-medio')).toBe(
      'agente_history_v2:firebase%3Aprof-a:ensino-medio',
    );
    expect(construirChaveBackupHistoricoAgente('firebase:prof-a', 'ensino-medio')).toBe(
      'agente_history_backup_v2:firebase%3Aprof-a:ensino-medio',
    );
    expect(construirChaveHistoricoAgente('django:42', 'fundamental-2')).toBe(
      'agente_history_v2:django%3A42:fundamental-2',
    );
    expect(construirChaveBackupHistoricoAgente('django:42', 'fundamental-2')).toBe(
      'agente_history_backup_v2:django%3A42:fundamental-2',
    );
  });

  it('separa estritamente mesmo UID textual entre namespaces Firebase e Django sem fallback global', () => {
    const chaveFb = construirChaveHistoricoAgente('firebase:123', 'ensino-medio');
    const chaveDj = construirChaveHistoricoAgente('django:123', 'ensino-medio');
    const backupFb = construirChaveBackupHistoricoAgente('firebase:123', 'ensino-medio');
    const backupDj = construirChaveBackupHistoricoAgente('django:123', 'ensino-medio');

    expect(chaveFb).toBe('agente_history_v2:firebase%3A123:ensino-medio');
    expect(chaveDj).toBe('agente_history_v2:django%3A123:ensino-medio');
    expect(chaveFb).not.toBe(chaveDj);
    expect(backupFb).not.toBe(backupDj);
    expect(chaveFb).not.toContain('agente_history_ensino-medio');
    expect(backupFb).not.toContain('agente_history_backup_ensino-medio');
  });

  it('codifica caracteres especiais no identificador sem colisão e sem expor tokens', () => {
    const contaComEspeciais = 'firebase:usr:1/2?a=b#c%20d';
    const chave1 = construirChaveHistoricoAgente(contaComEspeciais, 'ensino-medio');
    const chave2 = construirChaveHistoricoAgente('firebase:usr%3A1%2F2%3Fa%3Db%23c%2520d', 'ensino-medio');

    expect(chave1).toBe(
      `agente_history_v2:${encodeURIComponent(contaComEspeciais)}:ensino-medio`,
    );
    expect(chave1).not.toBe(chave2);
    expect(chave1.startsWith('agente_history_v2:')).toBe(true);
    expect(chave1.endsWith(':ensino-medio')).toBe(true);
    expect(chave1).not.toMatch(/AIza|Bearer|sk-|token/i);
  });

  it('retorna null para ausência de sessão, identidade sem namespace/provedor inválido ou agentId inválido', () => {
    const contasInvalidas = [
      null,
      undefined,
      '',
      '   ',
      'null',
      'prof-123',
      'guest:123',
      'google:123',
      'firebase:',
      'django:',
      'firebase:id com espaco',
      'firebase:id\nquebra',
      123,
      {},
    ];

    for (const contaInvalida of contasInvalidas) {
      expect(normalizarContaCanonicaHistorico(contaInvalida)).toBeNull();
      expect(construirChaveHistoricoAgente(contaInvalida, 'ensino-medio')).toBeNull();
      expect(construirChaveBackupHistoricoAgente(contaInvalida, 'ensino-medio')).toBeNull();
      expect(construirContextoHistoricoAgente(contaInvalida, 'ensino-medio')).toBeNull();
    }

    const agentesInvalidos = [null, undefined, '', 'ensino-medio ', 'fundamental-1', 'admin', 42];
    for (const agenteInvalido of agentesInvalidos) {
      expect(validarAgentIdHistorico(agenteInvalido)).toBeNull();
      expect(construirChaveHistoricoAgente('firebase:prof-a', agenteInvalido)).toBeNull();
      expect(construirChaveBackupHistoricoAgente('firebase:prof-a', agenteInvalido)).toBeNull();
      expect(construirContextoHistoricoAgente('firebase:prof-a', agenteInvalido)).toBeNull();
    }
  });

  it('retorna contexto imutável congelado combinando conta, agentId, storageKey e backupKey', () => {
    const contexto = construirContextoHistoricoAgente('firebase:docente-7', 'fundamental-2');

    expect(Object.isFrozen(contexto)).toBe(true);
    expect(contexto).toEqual({
      conta: 'firebase:docente-7',
      agentId: 'fundamental-2',
      storageKey: 'agente_history_v2:firebase%3Adocente-7:fundamental-2',
      backupKey: 'agente_history_backup_v2:firebase%3Adocente-7:fundamental-2',
    });
  });
});
