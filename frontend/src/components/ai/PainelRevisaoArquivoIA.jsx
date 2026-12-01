'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  COR_COBERTURA_OPACA_PADRAO,
  NIVEIS_ZOOM_REVISAO,
  converterArrasteExibicaoParaRetangulo,
  todasPaginasVisaoConfirmadas,
} from '@/dominio/ai/revisaoArquivoIA';

const ROTULO_STATUS_PAGINA = {
  digital: 'Digital (local)',
  pendente: 'Aguardando conferência',
  enviando: 'Enviando OCR…',
  concluido: 'Extraída (OCR)',
  erro: 'Falha no OCR',
};

function extrairPontoEvento(evento, tipo) {
  if (tipo === 'touch') {
    const toque =
      evento.touches?.[0] ||
      evento.changedTouches?.[0];
    if (!toque) return null;
    return { clientX: toque.clientX, clientY: toque.clientY };
  }
  return { clientX: evento.clientX, clientY: evento.clientY };
}

export default function PainelRevisaoArquivoIA({
  revisao,
  contextoLocal = null,
  ocupado = false,
  enviandoOCR = false,
  progressoOCR = null,
  erroOCR = '',
  onAdicionarRetangulo,
  onDesfazerRetangulo,
  onRemoverRetangulo,
  onLimparRetangulos,
  onAlterarZoom,
  onAlternarConfirmacaoPagina,
  onRegerarBitmapPagina,
  onConfirmarOCR,
  onCancelar,
}) {
  const [paginaSelecionadaId, setPaginaSelecionadaId] = useState(null);
  const [arrastePreview, setArrastePreview] = useState(null);
  const canvasRef = useRef(null);
  const arrasteRef = useRef(null);

  const paginas = revisao?.paginas || [];
  const paginasVisuais = paginas.filter((p) => p.tipo === 'visual');
  const paginasDigitais = paginas.filter((p) => p.tipo === 'digital');

  const paginaAtiva =
    paginasVisuais.find((p) => p.id === paginaSelecionadaId) ||
    paginasVisuais[0] ||
    null;

  const fontePaginaAtiva = paginaAtiva
    ? contextoLocal?.fontesPorPaginaId?.get(paginaAtiva.id) || null
    : null;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !paginaAtiva) return;
    const ctx = canvas.getContext?.('2d');
    if (!ctx) return;

    const largura = paginaAtiva.larguraNatural || canvas.width || 1;
    const altura = paginaAtiva.alturaNatural || canvas.height || 1;

    const desenharCamadas = (fonteBase) => {
      ctx.clearRect(0, 0, largura, altura);
      if (fonteBase) {
        ctx.globalAlpha = 1;
        ctx.drawImage(fonteBase, 0, 0, largura, altura);
      }

      for (const rect of paginaAtiva.retangulos || []) {
        ctx.globalAlpha = 1;
        ctx.fillStyle = rect.cor || COR_COBERTURA_OPACA_PADRAO;
        ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
      }

      if (arrastePreview) {
        ctx.globalAlpha = 0.72;
        ctx.fillStyle = COR_COBERTURA_OPACA_PADRAO;
        ctx.fillRect(
          arrastePreview.x,
          arrastePreview.y,
          arrastePreview.width,
          arrastePreview.height,
        );
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#6315d9';
        ctx.lineWidth = 2;
        ctx.strokeRect(
          arrastePreview.x,
          arrastePreview.y,
          arrastePreview.width,
          arrastePreview.height,
        );
      }
    };

    if (fontePaginaAtiva) {
      desenharCamadas(fontePaginaAtiva);
      return;
    }

    if (paginaAtiva.previewOriginalUrl && typeof Image !== 'undefined') {
      let ativo = true;
      const img = new Image();
      img.onload = () => {
        if (ativo) desenharCamadas(img);
      };
      img.src = paginaAtiva.previewOriginalUrl;
      desenharCamadas(null);
      return () => {
        ativo = false;
      };
    }

    desenharCamadas(null);
  }, [paginaAtiva, fontePaginaAtiva, arrastePreview]);

  if (!revisao || !paginaAtiva) return null;

  const zoomAtual = Number(paginaAtiva.zoom) || 1;
  const bloqueado = Boolean(ocupado || enviandoOCR);
  const achatandoPagina = paginaAtiva.estadoAchatamento === 'gerando';
  const erroAchatamentoPagina =
    paginaAtiva.estadoAchatamento === 'erro' ? paginaAtiva.erroAchatamento : '';
  const erroPainelExibido = erroOCR || erroAchatamentoPagina;
  const todasConfirmadas = todasPaginasVisaoConfirmadas(revisao);
  const existeErroParcial = paginasVisuais.some((p) => p.statusOCR === 'erro');
  const previaAchatadaSrc =
    !achatandoPagina && !erroAchatamentoPagina
      ? paginaAtiva.bitmapAchatadoPreviewUrl ||
        (paginaAtiva.bitmapAchatadoBase64
          ? `data:${paginaAtiva.mediaTypeSaida || 'image/jpeg'};base64,${paginaAtiva.bitmapAchatadoBase64}`
          : '')
      : '';

  const calcularPreviewArraste = (inicioX, inicioY, atualX, atualY) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rectExib = canvas.getBoundingClientRect();
    return converterArrasteExibicaoParaRetangulo({
      inicioX,
      inicioY,
      fimX: atualX,
      fimY: atualY,
      rectExibicao: rectExib,
      larguraNatural: paginaAtiva.larguraNatural,
      alturaNatural: paginaAtiva.alturaNatural,
      tamanhoMinimo: 2,
    });
  };

  const iniciarArraste = (evento, tipo) => {
    if (bloqueado) return;
    if (tipo === 'touch') {
      evento.preventDefault?.();
    }
    const ponto = extrairPontoEvento(evento, tipo);
    if (!ponto) return;
    arrasteRef.current = {
      tipo,
      inicioX: ponto.clientX,
      inicioY: ponto.clientY,
      atualX: ponto.clientX,
      atualY: ponto.clientY,
    };
  };

  const moverArraste = (evento, tipo) => {
    const atual = arrasteRef.current;
    if (!atual || atual.tipo !== tipo || bloqueado) return;
    if (tipo === 'touch') {
      evento.preventDefault?.();
    }
    const ponto = extrairPontoEvento(evento, tipo);
    if (!ponto) return;
    atual.atualX = ponto.clientX;
    atual.atualY = ponto.clientY;
    setArrastePreview(
      calcularPreviewArraste(atual.inicioX, atual.inicioY, ponto.clientX, ponto.clientY),
    );
  };

  const finalizarArraste = (evento, tipo) => {
    const atual = arrasteRef.current;
    if (!atual || atual.tipo !== tipo) return;
    arrasteRef.current = null;
    setArrastePreview(null);

    if (bloqueado || !canvasRef.current) return;
    const ponto = extrairPontoEvento(evento, tipo) || {
      clientX: atual.atualX,
      clientY: atual.atualY,
    };

    const rectNatural = converterArrasteExibicaoParaRetangulo({
      id: `cob-${Date.now()}-${Math.round(Math.random() * 1000)}`,
      inicioX: atual.inicioX,
      inicioY: atual.inicioY,
      fimX: ponto.clientX,
      fimY: ponto.clientY,
      rectExibicao: canvasRef.current.getBoundingClientRect(),
      larguraNatural: paginaAtiva.larguraNatural,
      alturaNatural: paginaAtiva.alturaNatural,
    });

    if (rectNatural) {
      onAdicionarRetangulo?.(paginaAtiva.id, rectNatural);
    }
  };

  return (
    <section
      role="region"
      aria-label="Revisão local de arquivo antes do OCR"
      className="rounded-2xl border-2 border-[#6315d9]/30 bg-[#f3edff]/75 p-5 space-y-4 text-[#25104a]"
    >
      <div className="space-y-1.5">
        <h3 className="text-base font-bold text-[#25104a]">
          Revisão visual local antes do OCR
        </h3>
        <p className="text-xs leading-relaxed text-[#25104a]">
          Arquivo preparado localmente: <strong>{revisao.nomeExibicaoLocal}</strong>. Antes de enviar páginas ou imagens para leitura óptica (OCR), confira o quadro e cubra cabeçalhos ou dados pessoais com retângulos opacos.
        </p>
        <p className="text-[11px] leading-relaxed text-[#5b4b86]">
          Aviso importante: esta etapa gera no seu dispositivo um novo bitmap achatado com as tarjas opacas desenhadas, removendo metadados EXIF. Ainda assim, NÃO garante anonimização automática nem autoriza envio de dados pessoais sem base legal ao Gemini Free.
        </p>
        {paginasDigitais.length > 0 && (
          <p className="rounded-xl border border-[#e2d9f7] bg-white px-3 py-2 text-[11px] text-[#5411b8]">
            {paginasDigitais.length} página(s) digital(is) já extraída(s) localmente e {paginasVisuais.length} página(s) visual(is) aguardando conferência para OCR, mantendo a ordem exata do arquivo.
          </p>
        )}
      </div>

      {paginas.length > 1 && (
        <div
          role="tablist"
          aria-label="Páginas do arquivo"
          className="flex flex-wrap gap-2"
        >
          {paginas.map((pag) => {
            const selecionada = pag.id === paginaAtiva.id;
            const rotulo =
              pag.tipo === 'digital'
                ? `Pág. ${pag.numeroPagina} · Digital`
                : `Pág. ${pag.numeroPagina} · ${
                    pag.confirmada ? 'Confirmada' : ROTULO_STATUS_PAGINA[pag.statusOCR] || 'Pendente'
                  }`;
            return (
              <button
                key={pag.id}
                type="button"
                role="tab"
                aria-selected={selecionada}
                disabled={pag.tipo === 'digital' || bloqueado}
                onClick={() => {
                  if (pag.tipo === 'visual') setPaginaSelecionadaId(pag.id);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold border transition ${
                  selecionada
                    ? 'bg-[#6315d9] text-white border-[#6315d9]'
                    : pag.tipo === 'digital'
                      ? 'bg-white/80 text-[#5b4b86] border-[#e2d9f7] opacity-80 cursor-default'
                      : 'bg-white text-[#25104a] border-[#e2d9f7] hover:bg-[#f3edff]'
                }`}
              >
                {rotulo}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e2d9f7] bg-white p-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#25104a]">Zoom:</span>
          {NIVEIS_ZOOM_REVISAO.map((nivel) => (
            <button
              key={nivel}
              type="button"
              disabled={bloqueado}
              onClick={() => onAlterarZoom?.(paginaAtiva.id, nivel)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold border ${
                zoomAtual === nivel
                  ? 'bg-[#6315d9] text-white border-[#6315d9]'
                  : 'bg-white text-[#25104a] border-[#e2d9f7] hover:bg-[#f3edff]'
              }`}
            >
              {nivel}x
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={bloqueado || paginaAtiva.retangulos.length === 0}
            onClick={() => onDesfazerRetangulo?.(paginaAtiva.id)}
            className="rounded-lg border border-[#e2d9f7] bg-white px-3 py-1 text-xs font-semibold text-[#25104a] hover:bg-[#f3edff] disabled:opacity-50"
          >
            Desfazer cobertura
          </button>
          <button
            type="button"
            disabled={bloqueado || paginaAtiva.retangulos.length === 0}
            onClick={() => onLimparRetangulos?.(paginaAtiva.id)}
            className="rounded-lg border border-[#e2d9f7] bg-white px-3 py-1 text-xs font-semibold text-[#25104a] hover:bg-[#f3edff] disabled:opacity-50"
          >
            Limpar página
          </button>
        </div>
      </div>

      <p className="text-xs text-[#5b4b86]">
        Arraste com mouse ou dedo sobre a imagem da página {paginaAtiva.numeroPagina} para desenhar coberturas opacas ({paginaAtiva.larguraNatural} × {paginaAtiva.alturaNatural} px).
      </p>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <p className="text-xs font-bold text-[#25104a]">
            Editor local (página {paginaAtiva.numeroPagina})
          </p>
          <div className="max-h-[420px] overflow-auto rounded-xl border border-[#e2d9f7] bg-white p-2">
            <canvas
              ref={canvasRef}
              data-testid="canvas-revisao-arquivo"
              width={paginaAtiva.larguraNatural || 600}
              height={paginaAtiva.alturaNatural || 800}
              onMouseDown={(e) => iniciarArraste(e, 'mouse')}
              onMouseMove={(e) => moverArraste(e, 'mouse')}
              onMouseUp={(e) => finalizarArraste(e, 'mouse')}
              onTouchStart={(e) => iniciarArraste(e, 'touch')}
              onTouchMove={(e) => moverArraste(e, 'touch')}
              onTouchEnd={(e) => finalizarArraste(e, 'touch')}
              style={{
                width: `${Math.round((paginaAtiva.larguraNatural || 600) * zoomAtual)}px`,
                height: `${Math.round((paginaAtiva.alturaNatural || 800) * zoomAtual)}px`,
                maxWidth: 'none',
                touchAction: 'none',
                cursor: bloqueado ? 'not-allowed' : 'crosshair',
              }}
              className="block rounded-lg border border-[#e2d9f7]"
            />
          </div>

          {paginaAtiva.retangulos.length > 0 && (
            <ul className="space-y-1 text-xs">
              {paginaAtiva.retangulos.map((rect, idx) => (
                <li
                  key={rect.id}
                  className="flex items-center justify-between rounded-lg border border-[#e2d9f7] bg-white px-2.5 py-1.5"
                >
                  <span>
                    Cobertura {idx + 1}: {rect.width}×{rect.height} px em ({rect.x}, {rect.y})
                  </span>
                  <button
                    type="button"
                    disabled={bloqueado}
                    onClick={() => onRemoverRetangulo?.(paginaAtiva.id, rect.id)}
                    className="text-[#5411b8] font-semibold underline disabled:opacity-50"
                  >
                    Remover cobertura {idx + 1}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold text-[#25104a]">
            Prévia final achatada enviada ao OCR (página {paginaAtiva.numeroPagina})
          </p>
          <div className="max-h-[420px] overflow-auto rounded-xl border border-[#e2d9f7] bg-white p-2">
            {erroAchatamentoPagina ? (
              <div className="p-4 space-y-3 text-xs text-[#5411b8]">
                <p className="font-semibold">
                  Prévia achatada bloqueada após erro ao exportar.
                </p>
                <p className="text-[#5b4b86]">
                  Suas tarjas desenhadas foram preservadas. O envio ao OCR permanece bloqueado até gerar uma nova prévia válida.
                </p>
                {onRegerarBitmapPagina && (
                  <button
                    type="button"
                    disabled={bloqueado}
                    onClick={() => onRegerarBitmapPagina(paginaAtiva.id)}
                    className="rounded-xl border border-[#6315d9] bg-white px-3 py-1.5 text-xs font-bold text-[#6315d9] hover:bg-[#f3edff] disabled:opacity-50"
                  >
                    Tentar gerar prévia achatada novamente
                  </button>
                )}
              </div>
            ) : previaAchatadaSrc ? (
              <img
                src={previaAchatadaSrc}
                alt={`Prévia achatada da página ${paginaAtiva.numeroPagina}`}
                className="max-w-full h-auto rounded-lg border border-[#e2d9f7]"
              />
            ) : (
              <p className="p-4 text-xs text-[#5b4b86]">
                Gerando prévia final achatada…
              </p>
            )}
          </div>
          {paginaAtiva.digestBitmapAchatado && !erroAchatamentoPagina && !achatandoPagina && (
            <p className="text-[11px] text-[#5b4b86]">
              Integridade do bitmap achatado: {paginaAtiva.digestBitmapAchatado.slice(0, 12)}… · {paginaAtiva.retangulos.length} cobertura(s) aplicada(s)
            </p>
          )}
        </div>
      </div>

      <label className="flex items-start gap-2.5 rounded-xl border border-[#e2d9f7] bg-white p-3 text-xs font-semibold text-[#25104a] cursor-pointer">
        <input
          type="checkbox"
          disabled={
            bloqueado ||
            !paginaAtiva.digestBitmapAchatado ||
            achatandoPagina ||
            Boolean(erroAchatamentoPagina)
          }
          checked={Boolean(paginaAtiva.confirmada)}
          onChange={(e) => onAlternarConfirmacaoPagina?.(paginaAtiva.id, e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-[#6315d9]"
        />
        <span>
          Confirmo a imagem achatada desta página ({paginaAtiva.numeroPagina}) para envio ao OCR
        </span>
      </label>

      {erroPainelExibido && (
        <p
          role="alert"
          className="rounded-xl border border-[#e2d9f7] bg-white p-3 text-xs font-semibold text-[#5411b8]"
        >
          {erroPainelExibido}
        </p>
      )}

      {enviandoOCR && (
        <p
          role="status"
          aria-live="polite"
          className="rounded-xl border border-[#e2d9f7] bg-white p-3 text-xs font-semibold text-[#25104a]"
        >
          {progressoOCR?.numeroPagina
            ? `Extraindo página ${progressoOCR.numeroPagina} (${progressoOCR.paginaAtual}/${progressoOCR.totalPendentes})…`
            : 'Enviando bitmap achatado para OCR…'}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="button"
          disabled={bloqueado || !todasConfirmadas}
          onClick={onConfirmarOCR}
          className="btn-brand-primary rounded-xl px-4 py-2.5 text-sm font-bold disabled:opacity-50"
        >
          {enviandoOCR
            ? 'Extraindo texto (OCR)…'
            : existeErroParcial
              ? 'Reenviar páginas pendentes (OCR)'
              : 'Confirmar e extrair texto (OCR)'}
        </button>

        <button
          type="button"
          disabled={enviandoOCR}
          onClick={onCancelar}
          className="btn-brand-navy rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
        >
          Cancelar revisão e descartar arquivo
        </button>
      </div>
    </section>
  );
}
