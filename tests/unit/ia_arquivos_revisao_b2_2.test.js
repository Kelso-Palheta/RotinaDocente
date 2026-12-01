import { describe, it, expect } from 'vitest';
import {
  VERSAO_CONTRATO_REVISAO_ARQUIVO,
  MAX_PAGINAS_VISAO_REVISAO,
  TAMANHO_MINIMO_RETANGULO_PX,
  COR_COBERTURA_OPACA_PADRAO,
  classificarPaginasExtracaoPDF,
  converterArrasteExibicaoParaRetangulo,
  criarSessaoRevisaoArquivo,
  adicionarRetanguloPagina,
  desfazerUltimoRetanguloPagina,
  removerRetanguloPagina,
  limparRetangulosPagina,
  atualizarBitmapAchatadoPagina,
  definirConfirmacaoPagina,
  todasPaginasVisaoConfirmadas,
  listarPaginasPendentesOCR,
  registrarResultadoOCRPagina,
  montarTextoFinalSessao,
  montarSnapshotCanonicoOCR,
  construirPedidoOCRRevisado,
  validarDeclaracaoRevisaoOCR,
  validarArquivoBrutoParaPreparacao,
} from '../../frontend/src/dominio/ai/revisaoArquivoIA';
import { sha256HexUTF8 } from '../../frontend/src/dominio/ai/revisaoConteudoIA';

describe('IA-03 B2.2 — Domínio puro de revisão visual local antes de OCR', () => {
  it('classifica PDF digital mesmo com texto curto como digital sem exigir revisão visual', () => {
    const resultado = classificarPaginasExtracaoPDF([
      { numeroPagina: 1, textoDigital: 'Oi.' },
      { numeroPagina: 2, textoDigital: '   ' },
      { numeroPagina: 3, textoDigital: 'Nota 10' },
    ]);

    expect(resultado.paginas.map((p) => p.tipo)).toEqual([
      'digital',
      'visual',
      'digital',
    ]);
    expect(resultado.paginasVisuais).toHaveLength(1);
    expect(resultado.paginasDigitais).toHaveLength(2);
    expect(resultado.requerRevisaoVisual).toBe(true);

    const apenasDigital = classificarPaginasExtracaoPDF([
      { numeroPagina: 1, textoDigital: 'Resumo curto' },
    ]);
    expect(apenasDigital.requerRevisaoVisual).toBe(false);
    expect(apenasDigital.paginasVisuais).toHaveLength(0);
  });

  it('rejeita PDF ou lote visual com mais de 10 páginas visuais antes de preparar OCR', () => {
    const paginasExcedentes = Array.from({ length: MAX_PAGINAS_VISAO_REVISAO + 1 }, (_, idx) => ({
      id: `pag-${idx + 1}`,
      numeroPagina: idx + 1,
      tipo: 'visual',
      larguraNatural: 800,
      alturaNatural: 1000,
    }));

    expect(() =>
      criarSessaoRevisaoArquivo({
        nomeExibicaoLocal: 'caderno-grande.pdf',
        tipoOrigem: 'pdf',
        finalidade: 'redacao',
        paginas: paginasExcedentes,
      }),
    ).toThrow(/10/);
  });

  it('valida limites de tamanho (7 MB imagem, 15 MB documento) e extensões permitidas', () => {
    const imgGrande = validarArquivoBrutoParaPreparacao({
      nome: 'foto.jpg',
      tipo: 'image/jpeg',
      tamanhoBytes: 7 * 1024 * 1024 + 1,
    });
    expect(imgGrande.valido).toBe(false);
    expect(imgGrande.codigo).toBe('ARQUIVO_MUITO_GRANDE');

    const pdfGrande = validarArquivoBrutoParaPreparacao({
      nome: 'prova.pdf',
      tipo: 'application/pdf',
      tamanhoBytes: 15 * 1024 * 1024 + 1,
    });
    expect(pdfGrande.valido).toBe(false);

    const heicOk = validarArquivoBrutoParaPreparacao({
      nome: 'celular.HEIC',
      tipo: '',
      tamanhoBytes: 2 * 1024 * 1024,
    });
    expect(heicOk.valido).toBe(true);
    expect(heicOk.categoria).toBe('imagem');
  });

  it('converte arraste em zoom 1.5x e 2x, trata arraste invertido, faz clamp e rejeita retângulo menor que o mínimo', () => {
    const ret15 = converterArrasteExibicaoParaRetangulo({
      inicioX: 300,
      inicioY: 225,
      fimX: 150,
      fimY: 75,
      rectExibicao: { left: 0, top: 0, width: 1500, height: 1200 },
      larguraNatural: 1000,
      alturaNatural: 800,
    });

    expect(ret15).toMatchObject({
      x: 100,
      y: 50,
      width: 100,
      height: 100,
      cor: COR_COBERTURA_OPACA_PADRAO,
    });

    const retClamped = converterArrasteExibicaoParaRetangulo({
      inicioX: -20,
      inicioY: -10,
      fimX: 2500,
      fimY: 2000,
      rectExibicao: { left: 0, top: 0, width: 2000, height: 1600 },
      larguraNatural: 1000,
      alturaNatural: 800,
    });

    expect(retClamped).toMatchObject({
      x: 0,
      y: 0,
      width: 1000,
      height: 800,
    });

    const muitoPequeno = converterArrasteExibicaoParaRetangulo({
      inicioX: 10,
      inicioY: 10,
      fimX: 10 + (TAMANHO_MINIMO_RETANGULO_PX - 2),
      fimY: 10 + (TAMANHO_MINIMO_RETANGULO_PX - 2),
      rectExibicao: { left: 0, top: 0, width: 1000, height: 800 },
      larguraNatural: 1000,
      alturaNatural: 800,
    });

    expect(muitoPequeno).toBeNull();
  });

  it('mantém confirmação desmarcada por padrão, invalida ao editar coberturas e exige bitmap achatado por página', () => {
    let sessao = criarSessaoRevisaoArquivo({
      nomeExibicaoLocal: 'redacao-aluno.jpg',
      tipoOrigem: 'imagem',
      finalidade: 'redacao',
      paginas: [
        {
          id: 'pag-1',
          numeroPagina: 1,
          tipo: 'visual',
          larguraNatural: 1000,
          alturaNatural: 1400,
          bitmapAchatadoBase64: 'AAAA_ACHATADO_0',
          mediaTypeSaida: 'image/jpeg',
        },
        {
          id: 'pag-2',
          numeroPagina: 2,
          tipo: 'visual',
          larguraNatural: 1000,
          alturaNatural: 1400,
          bitmapAchatadoBase64: 'BBBB_ACHATADO_0',
          mediaTypeSaida: 'image/jpeg',
        },
      ],
    });

    expect(sessao.paginas[0].confirmada).toBe(false);
    expect(sessao.paginas[1].confirmada).toBe(false);
    expect(todasPaginasVisaoConfirmadas(sessao)).toBe(false);

    sessao = definirConfirmacaoPagina(sessao, 'pag-1', true);
    expect(todasPaginasVisaoConfirmadas(sessao)).toBe(false);

    // Editar cobertura em pag-1 invalida confirmação e limpa bitmap antigo até novo achatamento
    sessao = adicionarRetanguloPagina(sessao, 'pag-1', {
      id: 'rect-1',
      x: 20,
      y: 30,
      width: 200,
      height: 80,
    });
    expect(sessao.paginas[0].confirmada).toBe(false);
    expect(sessao.paginas[0].bitmapAchatadoBase64).toBe('');
    expect(sessao.paginas[0].digestBitmapAchatado).toBe('');

    // Não permite confirmar página sem bitmap achatado atualizado
    expect(() => definirConfirmacaoPagina(sessao, 'pag-1', true)).toThrow(/achatad/i);

    sessao = atualizarBitmapAchatadoPagina(sessao, 'pag-1', {
      bitmapAchatadoBase64: 'AAAA_ACHATADO_1',
      mediaTypeSaida: 'image/jpeg',
    });
    sessao = definirConfirmacaoPagina(sessao, 'pag-1', true);
    sessao = definirConfirmacaoPagina(sessao, 'pag-2', true);
    expect(todasPaginasVisaoConfirmadas(sessao)).toBe(true);

    // Desfazer e remover retângulo também invalidam confirmação
    sessao = adicionarRetanguloPagina(sessao, 'pag-1', {
      id: 'rect-2',
      x: 300,
      y: 50,
      width: 120,
      height: 60,
    });
    expect(sessao.paginas[0].confirmada).toBe(false);
    sessao = desfazerUltimoRetanguloPagina(sessao, 'pag-1');
    expect(sessao.paginas[0].retangulos).toHaveLength(1);
    sessao = removerRetanguloPagina(sessao, 'pag-1', 'rect-1');
    expect(sessao.paginas[0].retangulos).toHaveLength(0);
    sessao = adicionarRetanguloPagina(sessao, 'pag-1', {
      id: 'rect-3',
      x: 10,
      y: 10,
      width: 50,
      height: 40,
    });
    sessao = limparRetangulosPagina(sessao, 'pag-1');
    expect(sessao.paginas[0].retangulos).toHaveLength(0);
    expect(sessao.paginas[0].confirmada).toBe(false);
  });

  it('preserva ordem exata de páginas digitais e visuais e pula páginas concluídas na retomada parcial', () => {
    let sessao = criarSessaoRevisaoArquivo({
      nomeExibicaoLocal: 'caderno-misto.pdf',
      tipoOrigem: 'pdf',
      finalidade: 'redacao',
      paginas: [
        { id: 'pag-1', numeroPagina: 1, tipo: 'digital', textoDigital: 'Capa digital' },
        {
          id: 'pag-2',
          numeroPagina: 2,
          tipo: 'visual',
          larguraNatural: 800,
          alturaNatural: 1000,
          bitmapAchatadoBase64: 'PAG2_FLAT',
          mediaTypeSaida: 'image/jpeg',
        },
        { id: 'pag-3', numeroPagina: 3, tipo: 'digital', textoDigital: 'Texto digital curto' },
        {
          id: 'pag-4',
          numeroPagina: 4,
          tipo: 'visual',
          larguraNatural: 800,
          alturaNatural: 1000,
          bitmapAchatadoBase64: 'PAG4_FLAT',
          mediaTypeSaida: 'image/jpeg',
        },
      ],
    });

    expect(listarPaginasPendentesOCR(sessao).map((p) => p.id)).toEqual(['pag-2', 'pag-4']);

    sessao = registrarResultadoOCRPagina(sessao, 'pag-2', {
      sucesso: true,
      textoExtraido: 'Parágrafo OCR página 2',
    });
    sessao = registrarResultadoOCRPagina(sessao, 'pag-4', {
      sucesso: false,
      erro: 'Falha transitória OCR',
    });

    expect(listarPaginasPendentesOCR(sessao).map((p) => p.id)).toEqual(['pag-4']);

    sessao = registrarResultadoOCRPagina(sessao, 'pag-4', {
      sucesso: true,
      textoExtraido: 'Parágrafo OCR página 4',
    });

    expect(listarPaginasPendentesOCR(sessao)).toHaveLength(0);
    expect(montarTextoFinalSessao(sessao)).toBe(
      'Capa digital\n\nParágrafo OCR página 2\n\nTexto digital curto\n\nParágrafo OCR página 4',
    );
  });

  it('constrói pedido OCR revisado com hash SHA-256 do bitmap achatado e rejeita qualquer adulteração', () => {
    const bitmap = 'BASE64_BITMAP_ACHATADO_UNICO';
    const pedido = construirPedidoOCRRevisado({
      imageBase64: bitmap,
      mediaType: 'image/jpeg',
      finalidade: 'redacao',
      numeroPagina: 1,
      totalPaginasVisao: 2,
      quantidadeCoberturas: 1,
      confirmadoPeloDocente: true,
    });

    expect(pedido.revisaoArquivo).toMatchObject({
      versao: VERSAO_CONTRATO_REVISAO_ARQUIVO,
      finalidade: 'redacao',
      mediaType: 'image/jpeg',
      numeroPagina: 1,
      totalPaginasVisao: 2,
      quantidadeCoberturas: 1,
      confirmadoPeloDocente: true,
      garanteAnonimizacao: false,
      digestBitmapBase64: sha256HexUTF8(bitmap),
    });

    const snap = montarSnapshotCanonicoOCR({
      imageBase64: bitmap,
      mediaType: 'image/jpeg',
      finalidade: 'redacao',
      numeroPagina: 1,
      totalPaginasVisao: 2,
      quantidadeCoberturas: 1,
    });
    expect(pedido.revisaoArquivo.digestSnapshot).toBe(snap.digestSnapshot);

    expect(
      validarDeclaracaoRevisaoOCR({
        imageBase64: bitmap,
        mediaType: 'image/jpeg',
        finalidade: 'redacao',
        revisaoArquivo: pedido.revisaoArquivo,
      }).valido,
    ).toBe(true);

    // Adulterar bitmap após revisão falha validação
    const adulteradoBitmap = validarDeclaracaoRevisaoOCR({
      imageBase64: 'OUTRO_BITMAP_NAO_REVISADO',
      mediaType: 'image/jpeg',
      finalidade: 'redacao',
      revisaoArquivo: pedido.revisaoArquivo,
    });
    expect(adulteradoBitmap.valido).toBe(false);
    expect(adulteradoBitmap.codigo).toBe('DIGEST_BITMAP_DIVERGENTE');

    // Adulterar finalidade ou mediaType falha validação
    const adulteradaFinalidade = validarDeclaracaoRevisaoOCR({
      imageBase64: bitmap,
      mediaType: 'image/jpeg',
      finalidade: 'motivador',
      revisaoArquivo: pedido.revisaoArquivo,
    });
    expect(adulteradaFinalidade.valido).toBe(false);
    expect(adulteradaFinalidade.codigo).toBe('FINALIDADE_DIVERGENTE');

    // Falsa alegação de anonimização falha validação
    const falsaAnonimizacao = validarDeclaracaoRevisaoOCR({
      imageBase64: bitmap,
      mediaType: 'image/jpeg',
      finalidade: 'redacao',
      revisaoArquivo: { ...pedido.revisaoArquivo, garanteAnonimizacao: true },
    });
    expect(falsaAnonimizacao.valido).toBe(false);
    expect(falsaAnonimizacao.codigo).toBe('ALEGACAO_ANONIMIZACAO_INVALIDA');
  });
});
