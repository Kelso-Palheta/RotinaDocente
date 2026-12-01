'use client';

import { useId, useMemo } from 'react';
import DialogoChat from './DialogoChat';
import {
  MENSAGEM_CONFIRMACAO_AGENTES,
  avaliarLimitesCopiaAgentes,
  detectarAlertasCopiaAgentes,
} from '@/dominio/agentes/RevisaoConversaIA';

/**
 * Diálogo de conferência explícita da cópia externa enviada aos Agentes Pedagógicos.
 * Permite editar textos de usuário e assistente mantendo papéis somente leitura e
 * garantindo que originais locais permanecem intactos.
 */
export default function RevisaoEnvioAgente({
  revisao,
  ocupado = false,
  onAtualizarMensagem,
  onAlternarConfirmacao,
  onConfirmar,
  onCancelar,
}) {
  const checkboxId = useId();
  const baseId = useId();

  const limites = useMemo(
    () => (revisao ? avaliarLimitesCopiaAgentes(revisao) : { ok: false, bytesEnvelope: 0, limiteBytes: 262144, limiteCaracteresMensagem: 32000, erro: '', mensagensInvalidas: [] }),
    [revisao],
  );

  const alertasLocais = useMemo(
    () => (revisao ? detectarAlertasCopiaAgentes(revisao.copiaExterna) : []),
    [revisao],
  );

  if (!revisao) return null;

  const copia = Array.isArray(revisao.copiaExterna) ? revisao.copiaExterna : [];
  const podeConfirmar = Boolean(revisao.confirmado) && limites.ok && !ocupado;

  return (
    <DialogoChat titulo="Revisar conteúdo para IA" onClose={onCancelar}>
      <div style={{ display: 'grid', gap: '0.75rem', marginTop: '0.75rem' }}>
        <p style={{ margin: 0, fontSize: '0.78rem', color: '#5B4B86', lineHeight: 1.5 }}>
          Origem externa: <strong style={{ color: 'var(--navy)' }}>{revisao.nomeProvedor}</strong>.
          Confira ou desidentifique {copia.length === 1 ? 'a mensagem' : `as ${copia.length} mensagens`} que {copia.length === 1 ? 'será enviada' : 'serão enviadas'}. O histórico salvo localmente permanece inalterado.
        </p>

        {revisao.mensagensOmitidas > 0 && (
          <div
            role="status"
            style={{
              padding: '0.5rem 0.625rem',
              borderRadius: '0.625rem',
              background: '#F3EDFF',
              border: '1px solid #E2D9F7',
              color: '#5B4B86',
              fontSize: '0.74rem',
              lineHeight: 1.45,
            }}
          >
            {revisao.mensagensOmitidas === 1
              ? '1 mensagem anterior ficou fora desta janela (limite de 50 mensagens) e não será enviada.'
              : `${revisao.mensagensOmitidas} mensagens anteriores ficaram fora desta janela (limite de 50 mensagens) e não serão enviadas.`}
          </div>
        )}

        {alertasLocais.length > 0 && (
          <div
            role="status"
            style={{
              padding: '0.5rem 0.625rem',
              borderRadius: '0.625rem',
              background: '#F3EDFF',
              border: '1px solid #D8C9FA',
              color: '#5411B8',
              fontSize: '0.74rem',
              lineHeight: 1.45,
            }}
          >
            <strong style={{ display: 'block', marginBottom: '0.25rem' }}>
              Alertas locais auxiliares (verificação não automática):
            </strong>
            <ul style={{ margin: 0, paddingLeft: '1rem' }}>
              {alertasLocais.map((alerta, idx) => (
                <li key={idx}>{alerta}</li>
              ))}
            </ul>
          </div>
        )}

        {!limites.ok && (
          <div
            role="alert"
            style={{
              padding: '0.5rem 0.625rem',
              borderRadius: '0.625rem',
              background: '#F3EDFF',
              border: '1px solid #B9A6EF',
              color: '#5411B8',
              fontSize: '0.75rem',
              fontWeight: 600,
              lineHeight: 1.45,
            }}
          >
            {limites.erro}
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gap: '0.625rem',
            maxHeight: '16rem',
            overflowY: 'auto',
            paddingRight: '0.25rem',
          }}
        >
          {copia.map((mensagem, indice) => {
            const areaId = `${baseId}-msg-${indice}`;
            const ehUsuario = mensagem.role === 'user';
            const rotuloPapel = ehUsuario ? 'Você · user' : 'Assistente · assistant';
            const conteudo = typeof mensagem.content === 'string' ? mensagem.content : '';
            const invalida = limites.mensagensInvalidas.includes(indice);

            return (
              <div
                key={indice}
                style={{
                  border: `1px solid ${invalida ? '#6315D9' : 'var(--border)'}`,
                  borderRadius: '0.75rem',
                  padding: '0.5rem 0.625rem',
                  background: ehUsuario ? '#FAF8FF' : '#FFFFFF',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.5rem',
                    marginBottom: '0.25rem',
                  }}
                >
                  <label
                    htmlFor={areaId}
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      color: 'var(--navy)',
                    }}
                  >
                    Mensagem {indice + 1} ({rotuloPapel})
                  </label>
                  <span style={{ fontSize: '0.68rem', color: 'var(--gray)' }}>
                    {conteudo.length} / {limites.limiteCaracteresMensagem}
                  </span>
                </div>
                <textarea
                  id={areaId}
                  value={conteudo}
                  onChange={(e) => onAtualizarMensagem(indice, e.target.value)}
                  disabled={ocupado}
                  rows={2}
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    borderRadius: '0.5rem',
                    border: '1px solid var(--border)',
                    padding: '0.45rem 0.55rem',
                    fontSize: '0.78rem',
                    fontFamily: 'var(--font-body)',
                    color: 'var(--navy)',
                    resize: 'vertical',
                    lineHeight: 1.45,
                  }}
                />
              </div>
            );
          })}
        </div>

        <p style={{ margin: 0, fontSize: '0.7rem', color: 'var(--gray)', lineHeight: 1.4 }}>
          Tamanho estimado do envio: {limites.bytesEnvelope} / {limites.limiteBytes} bytes (256 KiB).
          A confirmação registra apenas que você conferiu esta cópia; ela não realiza anonimização automática.
        </p>

        <label
          htmlFor={checkboxId}
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.5rem',
            fontSize: '0.76rem',
            color: 'var(--navy)',
            lineHeight: 1.45,
            cursor: !limites.ok || ocupado ? 'not-allowed' : 'pointer',
          }}
        >
          <input
            id={checkboxId}
            type="checkbox"
            checked={Boolean(revisao.confirmado)}
            disabled={!limites.ok || ocupado}
            onChange={(e) => onAlternarConfirmacao(e.target.checked)}
            style={{ marginTop: '0.15rem', flexShrink: 0 }}
          />
          <span>{MENSAGEM_CONFIRMACAO_AGENTES}</span>
        </label>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'flex-end',
            gap: '0.5rem',
            marginTop: '0.25rem',
          }}
        >
          <button
            type="button"
            onClick={onCancelar}
            disabled={ocupado}
            style={{
              padding: '0.5rem 0.875rem',
              borderRadius: '0.75rem',
              border: '1.5px solid var(--border)',
              background: '#ffffff',
              color: 'var(--navy)',
              fontSize: '0.78rem',
              fontWeight: 700,
              fontFamily: 'var(--font-body)',
              cursor: ocupado ? 'not-allowed' : 'pointer',
            }}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirmar}
            disabled={!podeConfirmar}
            style={{
              padding: '0.5rem 0.875rem',
              borderRadius: '0.75rem',
              border: '1.5px solid var(--navy)',
              background: podeConfirmar ? 'var(--navy)' : 'var(--border)',
              color: '#ffffff',
              fontSize: '0.78rem',
              fontWeight: 700,
              fontFamily: 'var(--font-body)',
              cursor: podeConfirmar ? 'pointer' : 'not-allowed',
            }}
          >
            Confirmar e enviar
          </button>
        </div>
      </div>
    </DialogoChat>
  );
}
