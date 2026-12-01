import { describe, it, expect } from 'vitest';
import {
  normalizeNome,
  cleanNome,
} from '../../frontend/src/utils/diario/calculos';
import {
  LIMITE_IMAGEM_ALUNOS_BYTES,
  LIMITE_DOCUMENTO_ALUNOS_BYTES,
  LIMITE_PAGINAS_OCR_ALUNOS,
  EXTENSOES_PLANILHA_ALUNOS,
  EXTENSOES_DOCUMENTO_ALUNOS,
  EXTENSOES_IMAGEM_ALUNOS,
  normalizarNomeAluno,
  limparNomeAluno,
  validarArquivoImportacaoAlunos,
  extrairDataNascimentoEstruturada,
  analisarTextoParaCandidatosAlunos,
  criarEstadoRevisaoImportacao,
  atualizarCandidatoRevisao,
  alternarSelecaoCandidato,
  removerCandidatoRevisao,
  adicionarCandidatoManualRevisao,
  reanalisarTextoRevisao,
  definirConfirmacaoRevisao,
  extrairPayloadConfirmadoAlunos,
} from '../../frontend/src/dominio/diario/importacaoAlunosLocal';

describe('IA-03 B3.2a — Domínio de importação local de lista de alunos', () => {
  it('mantém limites, extensões e compatibilidade exata com normalizeNome e cleanNome do Diário', () => {
    expect(LIMITE_IMAGEM_ALUNOS_BYTES).toBe(7 * 1024 * 1024);
    expect(LIMITE_DOCUMENTO_ALUNOS_BYTES).toBe(15 * 1024 * 1024);
    expect(LIMITE_PAGINAS_OCR_ALUNOS).toBe(10);
    expect(EXTENSOES_PLANILHA_ALUNOS).toEqual(['xlsx', 'xls', 'csv']);
    expect(EXTENSOES_DOCUMENTO_ALUNOS).toEqual(['pdf']);
    expect(EXTENSOES_IMAGEM_ALUNOS).toEqual(['jpg', 'jpeg', 'png', 'webp']);

    const amostras = [
      '  João   da   Silva  ',
      'Ágata  Mendes\tCarvalho ',
      'José-Carlos D’Ávila',
    ];
    for (const s of amostras) {
      expect(normalizarNomeAluno(s)).toBe(normalizeNome(s));
      expect(limparNomeAluno(s)).toBe(cleanNome(s));
    }
  });

  it('valida extensões, arquivo vazio e limites antes de qualquer leitura', () => {
    expect(
      validarArquivoImportacaoAlunos({ nome: 'turma.csv', tamanhoBytes: 256 }),
    ).toEqual({
      valido: true,
      categoria: 'planilha',
      extensao: 'csv',
    });

    expect(
      validarArquivoImportacaoAlunos({
        nome: 'chamada.pdf',
        tipo: 'application/pdf',
        tamanhoBytes: 1024,
      }),
    ).toEqual({
      valido: true,
      categoria: 'pdf',
      extensao: 'pdf',
    });

    expect(
      validarArquivoImportacaoAlunos({
        nome: 'foto.webp',
        tipo: 'image/webp',
        tamanhoBytes: 1024,
      }),
    ).toEqual({
      valido: true,
      categoria: 'imagem',
      extensao: 'webp',
    });

    expect(
      validarArquivoImportacaoAlunos({ nome: 'vazio.pdf', tamanhoBytes: 0 }),
    ).toMatchObject({ valido: false, codigo: 'ARQUIVO_VAZIO' });

    expect(
      validarArquivoImportacaoAlunos({
        nome: 'grande.png',
        tamanhoBytes: 7 * 1024 * 1024 + 1,
      }),
    ).toMatchObject({ valido: false, codigo: 'ARQUIVO_MUITO_GRANDE' });

    expect(
      validarArquivoImportacaoAlunos({
        nome: 'grande.pdf',
        tamanhoBytes: 15 * 1024 * 1024 + 1,
      }),
    ).toMatchObject({ valido: false, codigo: 'ARQUIVO_MUITO_GRANDE' });

    expect(
      validarArquivoImportacaoAlunos({
        nome: 'anotacao.docx',
        tamanhoBytes: 1000,
      }),
    ).toMatchObject({ valido: false, codigo: 'FORMATO_NAO_SUPORTADO' });
  });

  it('extrai apenas datas estruturadas válidas sem inferir nascimento de idade ou matrícula', () => {
    expect(extrairDataNascimentoEstruturada('15/03/2012')).toBe('1503');
    expect(extrairDataNascimentoEstruturada('07-04-2011')).toBe('0704');
    expect(extrairDataNascimentoEstruturada('5/11')).toBe('0511');
    expect(extrairDataNascimentoEstruturada('09.02.2010')).toBe('0902');

    expect(extrairDataNascimentoEstruturada('31/02/2012')).toBeNull();
    expect(extrairDataNascimentoEstruturada('40/13/2010')).toBeNull();
    expect(extrairDataNascimentoEstruturada('14 anos')).toBeNull();
    expect(extrairDataNascimentoEstruturada('Matrícula 202400123')).toBeNull();
    expect(extrairDataNascimentoEstruturada('01')).toBeNull();
  });

  it('separa cabeçalhos de linhas válidas, detecta já cadastrados, duplicados no arquivo e ambiguidades sem inventar nomes', () => {
    const texto = [
      'ESCOLA MUNICIPAL MODELO',
      'LISTA DE ALUNOS - TURMA 9º ANO A',
      'Nº | NOME COMPLETO | DATA DE NASCIMENTO | ASSINATURA',
      '01. ANA CLARA MENDES 15/03/2012',
      '02 - BRUNO OLIVEIRA SANTOS\t07-04-2011',
      '03) CARLA BEATRIZ ROCHA Matrícula 202400123',
      '04. ANA CLARA MENDES 15/03/2012',
      '05. DIEGO FERREIRA LIMA 22/08/2011',
      '06. M. SILVA 10/05/2012',
      '07. PEDRO',
      '08. MARIA 123ABC SOUZA',
      'Página 1 de 2',
      '999999',
    ].join('\n');

    const analisado = analisarTextoParaCandidatosAlunos(texto, {
      nomesExistentes: ['diego ferreira lima'],
    });

    expect(analisado.linhasDescartadas).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ linha: 'ESCOLA MUNICIPAL MODELO' }),
        expect.objectContaining({ linha: 'LISTA DE ALUNOS - TURMA 9º ANO A' }),
        expect.objectContaining({
          linha: 'Nº | NOME COMPLETO | DATA DE NASCIMENTO | ASSINATURA',
        }),
        expect.objectContaining({ linha: 'Página 1 de 2' }),
        expect.objectContaining({ linha: '999999' }),
      ]),
    );

    const porNome = (alvo) =>
      analisado.candidatos.filter((c) => normalizarNomeAluno(c.nome) === normalizarNomeAluno(alvo));

    expect(porNome('ANA CLARA MENDES')).toHaveLength(2);
    expect(porNome('ANA CLARA MENDES')[0]).toMatchObject({
      nome: 'ANA CLARA MENDES',
      dataNascimento: '1503',
      status: 'novo',
      selecionado: true,
    });
    expect(porNome('ANA CLARA MENDES')[1]).toMatchObject({
      nome: 'ANA CLARA MENDES',
      status: 'duplicado_no_arquivo',
      selecionado: false,
    });

    expect(porNome('BRUNO OLIVEIRA SANTOS')[0]).toMatchObject({
      dataNascimento: '0704',
      status: 'novo',
      selecionado: true,
    });

    expect(porNome('CARLA BEATRIZ ROCHA')[0]).toMatchObject({
      status: 'novo',
      selecionado: true,
    });
    expect(porNome('CARLA BEATRIZ ROCHA')[0].dataNascimento).toBeUndefined();

    expect(porNome('DIEGO FERREIRA LIMA')[0]).toMatchObject({
      status: 'ja_cadastrado',
      selecionado: false,
    });

    const ambiguos = analisado.candidatos.filter((c) => c.status === 'ambiguo');
    expect(ambiguos.length).toBeGreaterThanOrEqual(3);
    for (const amb of ambiguos) {
      expect(amb.selecionado).toBe(false);
      expect(amb.motivoAmbiguidade).toBeTruthy();
    }
  });

  it('exige confirmação explícita, invalida em qualquer edição e exporta apenas { nome, dataNascimento? }', () => {
    let estado = criarEstadoRevisaoImportacao({
      origem: {
        contaSessao: 'firebase:doc-1',
        contaProp: null,
        turmaId: 't1',
      },
      textoOriginal: '1. ANA CLARA MENDES 15/03/2012\n2. M. SILVA\n',
      fonte: 'ocr_local',
      nomesExistentes: [],
    });

    expect(estado.confirmado).toBe(false);
    expect(() => extrairPayloadConfirmadoAlunos(estado)).toThrow(/confirme/i);

    estado = definirConfirmacaoRevisao(estado, true);
    expect(estado.confirmado).toBe(true);

    // Qualquer edição invalida confirmação
    const idAna = estado.candidatos[0].id;
    estado = atualizarCandidatoRevisao(estado, idAna, {
      nome: 'Ana Clara Mendes Silva',
      dataNascimento: '15/03/2012',
    });
    expect(estado.confirmado).toBe(false);
    expect(estado.versaoRevisao).toBeGreaterThan(1);

    estado = definirConfirmacaoRevisao(estado, true);
    estado = alternarSelecaoCandidato(estado, estado.candidatos[1].id, true);
    expect(estado.confirmado).toBe(false);

    estado = definirConfirmacaoRevisao(estado, true);
    estado = removerCandidatoRevisao(estado, estado.candidatos[1].id);
    expect(estado.confirmado).toBe(false);

    estado = definirConfirmacaoRevisao(estado, true);
    estado = adicionarCandidatoManualRevisao(estado, {
      nome: 'Lucas Pereira',
      dataNascimento: '09/10',
    });
    expect(estado.confirmado).toBe(false);

    estado = definirConfirmacaoRevisao(estado, true);
    estado = reanalisarTextoRevisao(
      estado,
      '1. ANA CLARA MENDES SILVA 15/03/2012\n2. LUCAS PEREIRA 09/10/2012',
      [],
    );
    expect(estado.confirmado).toBe(false);

    estado = definirConfirmacaoRevisao(estado, true);
    const payload = extrairPayloadConfirmadoAlunos(estado);
    expect(payload).toEqual([
      { nome: 'ANA CLARA MENDES SILVA', dataNascimento: '1503' },
      { nome: 'LUCAS PEREIRA', dataNascimento: '0910' },
    ]);
    expect(Object.keys(payload[0])).toEqual(['nome', 'dataNascimento']);
  });
});
