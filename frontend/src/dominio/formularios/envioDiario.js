import { calcularNota, calcularAproveitamento } from './nota';
import { falhaFormulario, idEstavelValido } from './estados';
import { validarCriterios, lerNumeroNota } from '@/dominio/diario/criterios';
import { calcTotal, temNota } from '@/utils/diario/calculos';
import { atividadesSincronizaveis } from '@/dominio/diario/sincronizacaoAtividades';
import { anoLetivoTurma } from '@/dominio/diario/evolucao';

export const vazioDiario = (n) => n === undefined || n === null || n === '';
export const copiaDiario = (v) => JSON.parse(JSON.stringify(v));
export function converterNotaDiario(versao, respostas, config, maximo) {
  const origem = calcularNota(versao, respostas, config);
  const p = calcularAproveitamento(versao, respostas, config);
  if (p === null)
    return {
      estado: 'revisao',
      nota: null,
      notaOrigem: origem?.nota ?? null,
      aproveitamento: null,
    };
  const nota = Math.round((p * maximo + Number.EPSILON) * 100) / 100;
  if (!Number.isFinite(nota) || nota < 0 || nota > maximo)
    return {
      estado: 'bloqueada',
      nota: null,
      notaOrigem: origem.nota,
      aproveitamento: p,
      motivo:
        'O arredondamento excede o máximo do destino. Revise a escala no Diário.',
    };
  return {
    estado: 'calculada',
    nota,
    notaOrigem: origem.nota,
    aproveitamento: p,
  };
}
function lerMaximoAtividade(valor) {
  try {
    return lerNumeroNota(valor, 0.01, 100);
  } catch {
    throw falhaFormulario(
      422,
      'Máximo da atividade inválido. Informe um número de0,01 a100.',
    );
  }
}
export function resolverDestinoDiario(bimestre, pedido, atividadeId) {
  if (!pedido || typeof pedido !== 'object')
    throw falhaFormulario(422, 'Selecione um destino.');
  let config;
  try {
    config = validarCriterios(bimestre.config || {});
  } catch {
    throw falhaFormulario(
      422,
      'Critérios do Diário inválidos. Revise-os antes de lançar.',
    );
  }
  const atividades = bimestre.atividades || [];
  if (pedido.tipo === 'simulado')
    return {
      tipo: 'simulado',
      campo: 'simulado',
      nome: 'Simulado',
      max: config.simuladoMaxLanca,
      pesoFinal: config.simuladoMaxFinal,
      nova: false,
    };
  if (pedido.tipo === 'existente') {
    const id = idEstavelValido(pedido.atividadeId, 'Atividade');
    const encontrados = atividades.filter((a) => a.id === id);
    if (encontrados.length !== 1)
      throw falhaFormulario(422, 'Atividade não encontrada ou duplicada.');
    const a = encontrados[0];
    if (
      id.startsWith('ag_') ||
      (!a.origemFormularioDiario &&
        (a.atvIdNoMapa || a.activityId || a.origem || a.origemIntegracao))
    )
      throw falhaFormulario(
        422,
        'Atividade vinculada a outra integração. Escolha outra coluna.',
      );
    const max = lerMaximoAtividade(a.max);
    if (max === '') throw falhaFormulario(422, 'Máximo da atividade inválido.');
    return {
      tipo: 'existente',
      campo: id,
      nome: String(a.nome || id),
      max,
      nova: false,
    };
  }
  if (pedido.tipo === 'nova') {
    const nome = typeof pedido.nome === 'string' ? pedido.nome.trim() : '';
    const max = lerMaximoAtividade(pedido.max);
    if (
      !nome ||
      nome.length > 180 ||
      max === '' ||
      Math.abs(max * 100 - Math.round(max * 100)) > 1e-8
    )
      throw falhaFormulario(
        422,
        'Informe nome e máximo válido com até duas casas.',
      );
    idEstavelValido(atividadeId, 'Identificador da nova atividade');
    if (atividades.some((a) => a.id === atividadeId))
      throw falhaFormulario(409, 'Identificador de atividade já utilizado.');
    return { tipo: 'nova', campo: atividadeId, nome, max, nova: true };
  }
  throw falhaFormulario(422, 'Destino inválido.');
}
export function contextoDiario(diario, aplicacao, entrada) {
  if (!Array.isArray(diario?.turmas) || !Number.isInteger(diario.revision))
    throw falhaFormulario(
      409,
      'Salve/migre o Diário canônico antes de lançar.',
    );
  const turmas = diario.turmas.filter((t) => t.id === aplicacao.turmaId);
  if (turmas.length !== 1 || turmas[0].arquivada)
    throw falhaFormulario(422, 'Turma ausente, duplicada ou arquivada.');
  const turma = turmas[0],
    ano = anoLetivoTurma(turma);
  if (!ano || entrada.anoLetivo !== ano)
    throw falhaFormulario(
      422,
      'Confirme o ano letivo cadastrado na turma de origem.',
    );
  if (!['1', '2', '3', '4'].includes(String(entrada.bimestre)))
    throw falhaFormulario(422, 'Selecione um bimestre válido.');
  const ids = (turma.alunos || []).map((a) => a.id);
  if (new Set(ids).size !== ids.length)
    throw falhaFormulario(422, 'Cadastro de alunos com IDs duplicados.');
  const bimestre = turma.bimestres?.[String(entrada.bimestre)];
  if (!bimestre)
    throw falhaFormulario(422, 'Bimestre não cadastrado no Diário.');
  return { turma, ano, bimestre };
}
/** Registros canônicos antigos podem omitir metadados; divergências explícitas bloqueiam o envio. */
export function elegibilidadeEnvioDiario(aplicacao, versao, aluno, registro) {
  const dest = registro?.dest, resposta = registro?.resposta;
  if (!aluno || !dest || dest.alunoId !== aluno.id || dest.revogado) return { situacao: 'bloqueado', motivo: 'Aluno removido ou destinatário inválido/revogado.' };
  const esperado = { ownerUid: aplicacao.ownerUid, turmaId: aplicacao.turmaId, aplicacaoId: aplicacao.id, formId: aplicacao.formId, versaoId: aplicacao.versaoId, alunoId: aluno.id };
  for (const documento of [dest, resposta]) {
    if (!documento) continue;
    if (Object.entries(esperado).some(([k, v]) => v !== undefined && documento[k] !== undefined && documento[k] !== v)) return { situacao: 'bloqueado', motivo: 'Identidade ou versão da submissão incompatível.' };
  }
  if (!resposta) return { situacao: 'nao_enviado', motivo: 'Não enviado.' };
  if (!Number.isFinite(dest.enviadoEmMs) || dest.enviadoEmMs <= 0) return { situacao: 'bloqueado', motivo: 'Envio ainda não confirmado no formulário.' };
  if (resposta.versaoId !== aplicacao.versaoId || (resposta.enviadoEmMs !== undefined && resposta.enviadoEmMs !== dest.enviadoEmMs) || (dest.reciboId && resposta.reciboId !== dest.reciboId)) return { situacao: 'bloqueado', motivo: 'Recibo ou versão da submissão incompatível.' };
  const n = converterNotaDiario(versao, resposta.respostas, aplicacao.calculoNota, aplicacao.calculoNota.valorMaximo);
  return n.estado === 'calculada' ? { situacao: 'disponivel', motivo: '' } : { situacao: n.estado, motivo: n.motivo || 'Aguardando revisão do cálculo.' };
}

export function prepararEnvioDiario({
  diario,
  aplicacao,
  versao,
  entrada,
  registros,
  atividadeId,
}) {
  const { turma, ano, bimestre } = contextoDiario(diario, aplicacao, entrada);
  const destino = resolverDestinoDiario(bimestre, entrada.destino, atividadeId);
  const selecionados = entrada.alunoIds;
  if (Array.isArray(selecionados) && selecionados.length > 100)
    throw falhaFormulario(413, 'Selecione no máximo 100 alunos por lote.');
  if (
    !Array.isArray(selecionados) ||
    !selecionados.length ||
    selecionados.length > 100 ||
    new Set(selecionados).size !== selecionados.length
  )
    throw falhaFormulario(422, 'Selecione de 1 a 100 alunos únicos.');
  const substituir = entrada.substituirAlunoIds || [];
  if (
    !Array.isArray(substituir) ||
    new Set(substituir).size !== substituir.length ||
    substituir.some((id) => !selecionados.includes(id))
  )
    throw falhaFormulario(422, 'Seleção de substituições inválida.');
  const patches = [],
    linhas = [];
  for (const alunoId of selecionados) {
    idEstavelValido(alunoId, 'Aluno');
    const aluno = turma.alunos.find((a) => a.id === alunoId),
      registro = registros.find((r) => r.alunoId === alunoId);
    const atual = bimestre.notas?.[alunoId] || {};
    const notaAtual = atual[destino.campo];
    if (
      !vazioDiario(notaAtual) &&
      (typeof notaAtual !== 'number' ||
        !Number.isFinite(notaAtual) ||
        notaAtual < 0 ||
        notaAtual > destino.max)
    )
      throw falhaFormulario(
        422,
        'Nota existente inválida ou fora da escala. Revise o Diário.',
      );
    const linha = {
      alunoId,
      nome: aluno?.nome || 'Aluno fora da turma',
      situacao: 'bloqueado',
      acao: 'ignorado',
      motivo: '',
      notaOrigem: null,
      valorMaximoOrigem: aplicacao.calculoNota.valorMaximo,
      aproveitamento: null,
      notaAtual: vazioDiario(notaAtual) ? null : notaAtual,
      notaNova: null,
      totalAntes: temNota(atual, bimestre.atividades || [])
        ? calcTotal(
            atual.simulado,
            bimestre.atividades || [],
            atual,
            bimestre.config,
          )
        : null,
      totalDepois: null,
    };
    const elegibilidade = elegibilidadeEnvioDiario(aplicacao, versao, aluno, registro);
    if (elegibilidade.situacao !== 'disponivel') Object.assign(linha, elegibilidade);
    else {
      const n = converterNotaDiario(
        versao,
        registro.resposta.respostas,
        aplicacao.calculoNota,
        destino.max,
      );
      Object.assign(linha, {
        notaOrigem: n.notaOrigem,
        aproveitamento: n.aproveitamento,
      });
      if (n.estado !== 'calculada') {
        linha.situacao = n.estado;
        linha.motivo = n.motivo || 'Aguardando revisão do cálculo.';
      } else {
        linha.notaNova = n.nota;
        linha.situacao = 'apto';
        if (!vazioDiario(notaAtual) && notaAtual === n.nota)
          linha.acao = 'sem_alteracao';
        else if (!vazioDiario(notaAtual) && !substituir.includes(alunoId)) {
          linha.acao = 'preservado';
          linha.motivo = 'Nota existente preservada.';
        } else {
          linha.acao = vazioDiario(notaAtual) ? 'lancar' : 'substituir';
          patches.push({
            alunoId,
            campo: destino.campo,
            anteriorPresente: Object.hasOwn(atual, destino.campo),
            anterior: notaAtual ?? null,
            novo: n.nota,
          });
        }
        const colunas = destino.nova
          ? [
              ...(bimestre.atividades || []),
              { id: destino.campo, nome: destino.nome, max: destino.max },
            ]
          : bimestre.atividades || [];
        const propostas = {
          ...atual,
          ...(linha.acao === 'lancar' || linha.acao === 'substituir'
            ? { [destino.campo]: n.nota }
            : {}),
        };
        linha.totalDepois = temNota(propostas, colunas)
          ? calcTotal(propostas.simulado, colunas, propostas, bimestre.config)
          : null;
      }
    }
    linhas.push(linha);
  }
  const somaMax =
    (bimestre.atividades || []).reduce((n, a) => n + Number(a.max || 0), 0) +
    (destino.nova && patches.length ? destino.max : 0);
  return {
    turmaId: turma.id,
    turmaNome: turma.nome,
    anoLetivo: ano,
    bimestre: String(entrada.bimestre),
    destino,
    linhas,
    patches,
    alertaTeto:
      destino.tipo !== 'simulado' &&
      somaMax > validarCriterios(bimestre.config || {}).atividadesMaxFinal,
    alteracoes: patches.length,
    substituicoes: linhas.filter((l) => l.acao === 'substituir').length,
  };
}

/** Espelha a resolução do sincronizador regular, inclusive fallback por título único. */
export function colunasVinculadasAtividades(
  atividades,
  turmaId,
  bimestre,
  colunas,
) {
  const ids = new Set();
  for (const atividade of atividadesSincronizaveis(atividades || [])) {
    if (
      !atividade.turmaIds?.includes(turmaId) ||
      String(atividade.bimestre) !== String(bimestre)
    )
      continue;
    const porId =
      colunas.find((c) => c.id === (atividade.atvIdNoMapa || atividade.id)) ||
      colunas.find((c) => c.id === atividade.id);
    const porTitulo = colunas.filter(
      (c) =>
        c.nome?.trim().toLowerCase() === atividade.titulo?.trim().toLowerCase(),
    );
    const coluna = porId || (porTitulo.length === 1 ? porTitulo[0] : null);
    if (coluna) ids.add(coluna.id);
  }
  return ids;
}
