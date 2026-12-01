import { falha, hashEstavel } from './comum';
import { aceitaRespostas, projetarEstado, reciboPublico } from './sala';
import { facesDasCartas } from './questoes';
export const SCHEMA_VERSAO_LEITURA = 1;
export const LIMITE_BYTES_DOC_PROJECAO = 850 * 1024;
const copiar = v => structuredClone(v);
const valor = (o, k) => Object.hasOwn(o, k) ? o[k] : 0;
const definir = (o, k, v) => Object.defineProperty(o, k, {
  value: v,
  enumerable: true,
  writable: true,
  configurable: true
});
const json = v => JSON.parse(JSON.stringify(v));
const canon = v => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k])])) : v;
const checksum = d => {
  const {
    checksum: _ignorado,
    ...dados
  } = d;
  return hashEstavel(JSON.stringify(canon(dados)));
};
const selar = d => ({
  ...d,
  checksum: checksum(d)
});
const erro = () => Object.assign(falha(503, 'Estado de leitura indisponível. Solicite revisão da sala ao professor.'), { code: 'LEITURA_INCOERENTE' });
const pick = (o, keys) => Object.fromEntries(keys.filter(k => o[k] !== undefined).map(k => [k, copiar(o[k])]));
export const calcularTamanhoBytesDoc = obj => new TextEncoder().encode(JSON.stringify(obj)).length;
export function validarOrcamentoTamanhoProjecoes(docs) {
  for (const d of docs) if (calcularTamanhoBytesDoc(d) > LIMITE_BYTES_DOC_PROJECAO) throw falha(503, 'A sala excede o orçamento do estado de leitura. Nenhuma alteração foi gravada.');
}
export function resumirParticipante(p) {
  return pick(p, ['id', 'turmaId', 'alunoId', 'nomeExibicao', 'pontos', 'equipeId', 'entrouEmMs', 'presenteConfirmado', 'progresso']);
}
export function resumirResposta(r) {
  return {
    ...pick(r, ['id', 'rodada', 'participanteId', 'equipeId', 'pontos', 'completo']),
    ...(r.resposta ? {
      resposta: r.resposta.texto != null ? {
        texto: ''
      } : r.resposta.alternativaId ? {
        alternativaId: r.resposta.alternativaId
      } : {}
    } : {}),
    ...(r.ultimoRecibo ? {
      ultimoRecibo: {}
    } : {}),
    ...(r.correcaoManual ? {
      correcaoManual: {}
    } : {}),
    ...(r.encontrados?.length ? {
      encontrados: [true]
    } : {}),
    ...(r.viradas?.length ? {
      viradas: [true]
    } : {})
  };
}
const chaveResposta = r => String(r.id || `${r.rodada}_${r.participanteId}`);
export function construirAgregados({
  sala,
  participantes = [],
  respostas = []
}) {
  const a = {
    rodada: Number(sala.rodada),
    participantes: {},
    respostas: {},
    pontosEquipes: {}
  };
  for (const p of participantes) definir(a.participantes, p.id, resumirParticipante(p));
  for (const r of respostas) {
    if (r.equipeId) definir(a.pontosEquipes, r.equipeId, valor(a.pontosEquipes, r.equipeId) + (Number(r.pontos) || 0));
    if (Number(r.rodada) === a.rodada) a.respostas[chaveResposta(r)] = resumirResposta(r);
  }
  return a;
}
export function atualizarAgregados(anterior, {
  sala,
  participantes = [],
  respostas = [],
  anteriores = []
}) {
  if (Number(sala.rodada) !== anterior.rodada) throw erro();
  const a = copiar(anterior),
    old = new Map(anteriores.filter(Boolean).map(r => [chaveResposta(r), r]));
  for (const p of participantes) definir(a.participantes, p.id, resumirParticipante(p));
  for (const r of respostas) {
    const key = chaveResposta(r),
      antes = a.respostas[key] || old.get(key);
    if (antes?.equipeId) definir(a.pontosEquipes, antes.equipeId, valor(a.pontosEquipes, antes.equipeId) - (Number(antes.pontos) || 0));
    if (r.equipeId) definir(a.pontosEquipes, r.equipeId, valor(a.pontosEquipes, r.equipeId) + (Number(r.pontos) || 0));
    if (Number(r.rodada) === a.rodada) a.respostas[key] = resumirResposta(r);
  }
  return a;
}
function fontes(a) {
  const respostas = Object.values(a.respostas),
    historicas = Object.entries(a.pontosEquipes).map(([equipeId, total]) => ({
      rodada: 0,
      equipeId,
      participanteId: `historico_${equipeId}`,
      pontos: total - respostas.filter(r => r.equipeId === equipeId).reduce((s, r) => s + (Number(r.pontos) || 0), 0)
    }));
  return {
    participantes: Object.values(a.participantes),
    respostas,
    todasRespostas: [...historicas, ...respostas]
  };
}
export function construirProjecoes({
  sala,
  conteudo,
  agregados,
  versaoLeitura,
  agora
}) {
  const fonte = fontes(agregados);
  const estado = tipo => json(projetarEstado({
    sala,
    conteudo,
    ator: {
      tipo
    },
    ...fonte,
    agora
  }));
  const publica = estado('aluno'),
    docente = estado('professor');
  if (sala.plano) docente.plano = copiar(sala.plano);
  if (sala.modoAplicacao) {
    publica.sala.modoAplicacao = sala.modoAplicacao;
    docente.sala.modoAplicacao = sala.modoAplicacao;
  }
  if (sala.prazoEmMs) {
    publica.sala.prazoEmMs = sala.prazoEmMs;
    docente.sala.prazoEmMs = sala.prazoEmMs;
  }
  const pontosEquipes = {};
  for (const [id, total] of Object.entries(agregados.pontosEquipes)) definir(pontosEquipes, id, total - (sala.revelado ? 0 : fonte.respostas.filter(r => r.equipeId === id).reduce((s, r) => s + (Number(r.pontos) || 0), 0)));
  const representantesValidos = Object.fromEntries((sala.equipes || []).map(e => [e.id, Boolean(e.representanteParticipanteId) || fonte.participantes.filter(p => String(p.alunoId) === String(e.representanteAlunoId)).length <= 1]));
  const envelope = (papel, dados) => ({
    schemaVersaoLeitura: SCHEMA_VERSAO_LEITURA,
    codigo: sala.codigo,
    controleRevision: sala.revision,
    rodada: sala.rodada,
    fase: sala.fase,
    versaoLeitura,
    papel,
    ...dados
  });
  const docs = {
    publica: envelope('publica', {
      estado: publica,
      contexto: {
        pontosEquipes,
        representantesValidos
      }
    }),
    docente: envelope('docente', {
      estado: docente
    }),
    agregados: envelope('agregados', {
      dados: agregados
    })
  };
  for (const papel of Object.keys(docs)) docs[papel] = selar(docs[papel]);
  validarOrcamentoTamanhoProjecoes(Object.values(docs));
  return docs;
}
export function validarProjecao(doc, sala, papel) {
  if (!doc || typeof doc.checksum !== 'string' || checksum(doc) !== doc.checksum) throw erro();
  if (!doc || doc.schemaVersaoLeitura !== SCHEMA_VERSAO_LEITURA || doc.papel !== papel || doc.codigo !== sala.codigo || doc.controleRevision !== sala.revision || doc.rodada !== sala.rodada || doc.fase !== sala.fase || !Number.isSafeInteger(doc.versaoLeitura) || doc.versaoLeitura < 1 || doc.versaoLeitura !== sala.versaoLeitura) throw erro();
  if (papel === 'agregados') {
    if (!doc.dados?.participantes || !doc.dados?.respostas || !doc.dados?.pontosEquipes || doc.dados.rodada !== Number(sala.rodada)) throw erro();
  } else {
    if (doc.estado?.sala?.codigo !== sala.codigo || doc.estado?.sala?.revision !== sala.revision || doc.estado?.sala?.rodada !== sala.rodada || doc.estado?.sala?.fase !== sala.fase) throw erro();
    if (papel === 'publica' && ('participantes' in doc.estado || 'respondentes' in doc.estado || 'plano' in doc.estado || doc.estado.eu !== null || !doc.contexto?.pontosEquipes || !doc.contexto?.representantesValidos)) throw erro();
  }
  return doc;
}
function dinamico(sala, estado, agora) {
  const d = copiar(estado);
  d.servidorAgora = agora;
  d.prazo = sala.encerraEmMs ?? null;
  d.aberta = aceitaRespostas(sala, agora);
  return d;
}
export function comporEstadoDocente({
  sala,
  projecao,
  agora
}) {
  validarProjecao(projecao, sala, 'docente');
  return dinamico(sala, projecao.estado, agora);
}
export function comporEstadoAluno({
  sala,
  projecao,
  participante,
  registro,
  conteudo = null,
  agora
}) {
  validarProjecao(projecao, sala, 'publica');
  const d = dinamico(sala, projecao.estado, agora),
    revelado = sala.revelado === true,
    recibo = registro?.ultimoRecibo ? {
      ...registro.ultimoRecibo,
      pontos: registro.pontos
    } : null;
  const equipe = (sala.equipes || []).find(e => e.id === participante.equipeId);
  let questao = conteudo?.segredo?.questao || {
    tipo: d.rodada.questao?.tipo,
    respostaCorreta: d.rodada.gabarito
  };
  if (sala.modalidade === 'memoria' && !conteudo) {
    const faces = [...(d.rodada.faces || []), ...(recibo?.facesVisiveis || []), ...(recibo?.facesEncontradas || [])];
    questao = {
      ...questao,
      pares: faces.map(f => ({
        esquerda: f,
        direita: f
      }))
    };
  }
  if (sala.modalidade === 'memoria' && !revelado && Array.isArray(d.rodada.questao?.cartas)) d.rodada.faces = facesDasCartas(questao, [...(recibo?.cartasVisiveis ?? recibo?.cartasReveladas ?? []), ...(recibo?.cartasEncontradas ?? [])]);
  d.eu = {
    id: participante.id,
    nomeExibicao: participante.nomeExibicao,
    pontos: sala.modoRespostaGrupo === 'compartilhada' ? valor(projecao.contexto.pontosEquipes, participante.equipeId) : revelado ? Number(participante.pontos) || 0 : Math.max(0, (Number(participante.pontos) || 0) - (Number(registro?.pontos) || 0)),
    equipeId: participante.equipeId ?? null,
    ...(sala.modoRespostaGrupo === 'compartilhada' ? {
      ehRepresentante: Boolean(equipe && (equipe.representanteParticipanteId ? equipe.representanteParticipanteId === participante.id : String(equipe.representanteAlunoId || '') === String(participante.alunoId) && projecao.contexto.representantesValidos[equipe.id]))
    } : {}),
    recibo: reciboPublico(recibo, {
      revelado,
      questao,
      modalidade: sala.modalidade
    })
  };
  return d;
}
