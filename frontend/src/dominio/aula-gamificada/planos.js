import { falha, inteiroFaixa, listaObrigatoria, segmento, textoObrigatorio, textoOpcional } from './comum';
import { normalizarVinculoAnual } from './planejamentoAnual';
import { obterModalidade } from './modalidades';

const ids = (valor, campo, max) => {
  const lista = listaObrigatoria(valor ?? [], campo, { min: 0, max }).map(id => segmento(id, { campo, max: 60 }));
  if (new Set(lista).size !== lista.length) throw falha(422, `${campo} contém identificadores repetidos.`);
  return lista;
};
export const ABRANGENCIA_DURACOES = {
  planejamento: ['anual', 'semestral', 'bimestral'],
  conteudo: ['aula', 'semanal', 'quinzenal', 'mensal', 'bimestral', 'sequencia', 'projeto'],
};
/** Durações aceitas antes da separação entre abrangência e duração. */
export const DURACOES_LEGADAS = ['aula', 'semanal', 'bimestral', 'semestral', 'anual', 'sequencia', 'projeto'];
const ABRANGENCIA_POR_DURACAO = { aula: 'conteudo', semanal: 'conteudo', sequencia: 'conteudo', projeto: 'conteudo', anual: 'planejamento', semestral: 'planejamento', bimestral: 'planejamento' };
/** Leitura do legado: não grava nada. Bimestral é lido como planejamento da disciplina. */
export const abrangenciaDaEscala = (escala = 'aula', padrao = 'planejamento') => ABRANGENCIA_POR_DURACAO[escala] ?? (ABRANGENCIA_DURACOES.conteudo.includes(escala) ? 'conteudo' : padrao);
export const abrangenciaDoPlano = plano => plano?.abrangencia ?? abrangenciaDaEscala(plano?.escala ?? 'aula');
export const CAMPOS_PERIODO = [['conteudos', 'Conteúdos'], ['objetivos', 'Objetivos'], ['cargaHoraria', 'Carga horária'], ['metodologias', 'Metodologias'], ['recursos', 'Recursos'], ['apoios', 'Inclusão e apoios'], ['avaliacao', 'Avaliação'], ['habilidadesBNCC', 'Habilidades / BNCC informadas']];
function curriculoDoPeriodo(entrada) {
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) throw falha(422, 'Currículo do período inválido.');
  const resultado=Object.fromEntries(CAMPOS_PERIODO.filter(([key]) => entrada[key] != null).map(([key, label]) => [key, textoOpcional(entrada[key], label, { max: key === 'conteudos' ? 3000 : 1500 })]));
  if(entrada.fontesPorConteudo!=null){
    const lista=listaObrigatoria(entrada.fontesPorConteudo,'Referências dos conteúdos',{min:1,max:20});const vistos=new Set();
    resultado.fontesPorConteudo=lista.map(item=>{
      const conteudo=textoObrigatorio(item?.conteudo,'conteúdo referenciado',{max:140});
      if(vistos.has(conteudo))throw falha(422,'Um conteúdo tem associações de fonte duplicadas.');vistos.add(conteudo);
      const referencias=listaObrigatoria(item?.referencias,'Fontes do conteúdo',{min:1,max:12}).map(id=>segmento(id,{campo:'Identificador da fonte',max:60}));
      if(new Set(referencias).size!==referencias.length)throw falha(422,'Um conteúdo cita a mesma fonte mais de uma vez.');
      return {conteudo,referencias};
    });
  }
  return resultado;
}
const CAMPOS_CONTEXTO = ['conhecimentosPrevios', 'recursos', 'apoios', 'avaliacao', 'habilidadesBNCC', 'publico', 'cargaHoraria'];
function referenciasBibliograficas(valor){
  if(valor==null)return [];
  return listaObrigatoria(valor,'Referências bibliográficas',{min:1,max:12}).map(f=>{
    let url;try{url=new URL(textoObrigatorio(f?.url,'URL da referência',{max:2000}));}catch{throw falha(422,'URL de referência inválida.');}
    const host=url.hostname.toLowerCase().replace(/^\[|\]$/g,'');
    if(url.protocol!=='https:'||url.username||url.password||/(?:^|[?&])(key|token|auth|api_key)=/i.test(url.search)||/^(?:\d{1,3}\.){3}\d{1,3}$/.test(host)||host.includes(':')||/^(localhost|.*\.localhost|.*\.local|.*\.internal|.*\.test)$/i.test(host))throw falha(422,'A referência precisa usar um endereço HTTPS público e sem credenciais.');
    const ano=f.ano==null?null:textoOpcional(f.ano,'ano da referência',{max:10});
    if(ano!=null&&!/^(?:s\/d|\d{4})$/i.test(ano))throw falha(422,'Ano bibliográfico inválido.');
    const consultadaEm=textoObrigatorio(f.consultadaEm,'data de consulta',{max:10}),data=new Date(`${consultadaEm}T00:00:00Z`);if(!/^\d{4}-\d{2}-\d{2}$/.test(consultadaEm)||Number.isNaN(data.valueOf())||data.toISOString().slice(0,10)!==consultadaEm)throw falha(422,'A data bibliográfica de consulta é inválida.');
    return {id:segmento(f.id,{campo:'Identificador da fonte',max:60}),titulo:textoObrigatorio(f.titulo,'título da referência',{max:180}),publicador:textoObrigatorio(f.publicador,'publicador da referência',{max:180}),url:url.toString(),consultadaEm,...(f.autor?{autor:textoOpcional(f.autor,'autor da referência',{max:160})}:{}),...(ano?{ano}:{})};
  });
}
function contextoPedagogico(entrada) {
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) throw falha(422, 'Contexto pedagógico inválido.');
  const contexto=Object.fromEntries(CAMPOS_CONTEXTO.map(campo => [campo, textoOpcional(entrada[campo], campo, { max: 1500 })]));
  if(entrada.referenciasBibliograficas!=null)contexto.referenciasBibliograficas=referenciasBibliograficas(entrada.referenciasBibliograficas);
  return contexto;
}

/** Identidade mínima da fonte; metadados de exibição só são preenchidos pelo servidor. */
export function normalizarOrigemPlano(entrada) {
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) throw falha(422, 'Origem do planejamento inválida.');
  const etapaIds = listaObrigatoria(entrada.etapaIds, 'Etapas de origem', { min: 1, max: 24 }).map(id => segmento(id, { campo: 'Etapa de origem', max: 60 }));
  if (new Set(etapaIds).size !== etapaIds.length) throw falha(422, 'Etapas de origem repetidas.');
  const finalidade = entrada.finalidade ?? null;
  if (finalidade != null && finalidade !== 'conteudo') throw falha(422, 'Finalidade da origem inválida.');
  return {
    planoId: segmento(entrada.planoId, { campo: 'Plano de origem', max: 80 }),
    revision: inteiroFaixa(entrada.revision, 'Versão do plano de origem', { min: 1, max: Number.MAX_SAFE_INTEGER }),
    etapaIds,
    ...(finalidade ? { finalidade } : {}),
  };
}

/** Contrato puro: campos não reconhecidos, snapshots e autoria enviados pelo cliente são descartados. */
export function normalizarPlano(entrada) {
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) throw falha(422, 'Informe o plano de aula.');
  if (entrada.integracaoAnual != null && entrada.integracaoAnual !== 1) throw falha(422, 'Versão da integração anual inválida.');
  const vinculoAnual = entrada.vinculoAnual != null ? normalizarVinculoAnual(entrada.vinculoAnual) : null;
  const tipo = entrada.tipo ?? 'gamificado';
  const escala = entrada.escala ?? 'aula';
  if (!['normal', 'gamificado'].includes(tipo)) throw falha(422, 'Tipo de planejamento inválido.');
  const abrangencia = entrada.abrangencia ?? null;
  if (abrangencia != null) {
    if (!ABRANGENCIA_DURACOES[abrangencia]) throw falha(422, 'Abrangência do planejamento inválida.');
    if (!ABRANGENCIA_DURACOES[abrangencia].includes(escala)) throw falha(422, 'Duração incompatível com a abrangência do planejamento.');
  } else if (!DURACOES_LEGADAS.includes(escala)) {
    if (ABRANGENCIA_DURACOES.conteudo.includes(escala)) throw falha(422, 'Informe a abrangência do planejamento para esta duração.');
    throw falha(422, 'Período do planejamento inválido.');
  }
  const regular = tipo === 'normal';
  const origem = entrada.origem != null ? normalizarOrigemPlano(entrada.origem) : null;
  if (origem) {
    if (origem.finalidade === 'conteudo' && abrangencia === 'planejamento') throw falha(422, 'Origem de conteúdo é exclusiva de um plano de conteúdo derivado.');
    if (origem.finalidade === 'conteudo' && abrangencia !== 'conteudo') throw falha(422, 'A origem de conteúdo exige um plano de conteúdo.');
    if (!origem.finalidade && regular) throw falha(422, 'Reaproveitamento de origem é exclusivo de uma nova versão gamificada.');
  }
  const aula = escala === 'aula';
  const modalidade = regular ? null : obterModalidade(entrada.modalidade).id;
  const experiencia = regular ? 'padrao' : entrada.experiencia ?? 'padrao';
  if (!['padrao', 'plataforma', 'resgate'].includes(experiencia) || (experiencia !== 'padrao' && modalidade !== 'quiz')) throw falha(422, 'Experiência de jogo incompatível com a modalidade do plano.');
  const duracaoMinutos = aula ? inteiroFaixa(entrada.duracaoMinutos, 'Duração da aula', { min: 10, max: 240 }) : null;
  const etapas = listaObrigatoria(entrada.etapas, 'Etapas', { min: !regular && aula ? 3 : 1, max: !regular && aula ? 10 : 24 }).map(etapa => {
    if (!etapa || typeof etapa !== 'object' || !['introducao', 'desenvolvimento', 'jogo', 'fechamento'].includes(etapa.tipo)) throw falha(422, 'Tipo de etapa inválido.');
    if (regular && etapa.tipo === 'jogo') throw falha(422, 'Planejamento regular usa etapas de desenvolvimento, sem exigir jogo.');
    return {
      id: segmento(etapa.id, { campo: 'ID da etapa', max: 60 }),
      titulo: textoObrigatorio(etapa.titulo, 'título da etapa', { max: 120 }),
      minutos: aula ? inteiroFaixa(etapa.minutos, 'Tempo da etapa', { min: 1, max: 240 }) : null,
      ...(!aula ? { prazo: textoObrigatorio(etapa.prazo, 'período da etapa', { max: 120 }) } : {}),
      tipo: etapa.tipo,
      orientacao: textoOpcional(etapa.orientacao, 'Orientação da etapa', { max: 1000 }),
      ...(etapa.curriculo != null ? { curriculo: curriculoDoPeriodo(etapa.curriculo) } : {}),
    };
  });
  if (new Set(etapas.map(e => e.id)).size !== etapas.length) throw falha(422, 'Etapas precisam de identificadores distintos.');
  const refs=entrada.contexto?.referenciasBibliograficas!=null?referenciasBibliograficas(entrada.contexto.referenciasBibliograficas):[];
  const refsPorId=new Set(refs.map(f=>f.id));if(refsPorId.size!==refs.length)throw falha(422,'A bibliografia contém identificadores repetidos.');
  for(const etapa of etapas){
    const mapa=etapa.curriculo?.fontesPorConteudo;if(!mapa)continue;
    const temas=new Set((etapa.curriculo.conteudos||'').split('\n').map(v=>v.trim()).filter(Boolean));
    if(mapa.some(item=>!temas.has(item.conteudo)||item.referencias.some(id=>!refsPorId.has(id))))throw falha(422,'A associação bibliográfica aponta para conteúdo ou fonte inexistente.');
  }
  if (!regular && !etapas.some(e => e.tipo === 'jogo')) throw falha(422, 'Inclua pelo menos uma etapa de jogo.');
  if (aula && etapas.reduce((n, e) => n + e.minutos, 0) !== duracaoMinutos) throw falha(422, 'A soma dos tempos das etapas precisa ser igual à duração da aula.');
  const questaoIds = regular ? [] : ids(entrada.questaoIds, 'Questões', 50);
  const jogos = etapas.filter(e => e.tipo === 'jogo');
  for (const etapa of etapas) etapa.questaoIds = [];
  questaoIds.forEach((id, i) => jogos[Math.min(jogos.length - 1, Math.floor(i * jogos.length / questaoIds.length))].questaoIds.push(id));
  return {
    ...(entrada.integracaoAnual != null ? { integracaoAnual: 1 } : {}),
    ...(vinculoAnual ? { vinculoAnual } : {}),
    ...(entrada.id != null ? { id: segmento(entrada.id, { campo: 'ID do plano', max: 80 }) } : {}),
    ...(entrada.tipo != null ? { tipo } : {}),
    ...(entrada.escala != null ? { escala } : {}),
    ...(abrangencia != null ? { abrangencia } : {}),
    ...(entrada.anoLetivo != null ? { anoLetivo: inteiroFaixa(entrada.anoLetivo, 'Ano letivo', { min: 2000, max: 2100 }) } : {}),
    ...(entrada.modeloId != null ? { modeloId: segmento(entrada.modeloId, { campo: 'Modelo de planejamento', max: 80 }) } : {}),
    ...(entrada.contexto != null ? { contexto: contextoPedagogico(entrada.contexto) } : {}),
    ...(origem ? { origem } : {}),
    titulo: textoObrigatorio(entrada.titulo, 'título do plano', { max: 160 }),
    disciplina: textoObrigatorio(entrada.disciplina, 'disciplina', { max: 100 }),
    anoEscolar: textoObrigatorio(entrada.anoEscolar, 'série/ano escolar', { max: 80 }),
    conteudo: textoObrigatorio(entrada.conteudo, 'conteúdo', { max: vinculoAnual || abrangencia === 'planejamento' || (regular && !aula) || origem ? 3000 : 160 }),
    objetivo: textoObrigatorio(entrada.objetivo, 'objetivo de aprendizagem', { max: vinculoAnual || (regular && !aula) || origem ? 3000 : 1500 }),
    duracaoMinutos, modalidade, experiencia, turmaIds: ids(entrada.turmaIds, 'Turmas', 30), questaoIds, etapas,
  };
}

export function resumoPlano(plano) {
  const { id, revision, titulo, disciplina, anoEscolar, conteudo, duracaoMinutos, modalidade, experiencia, atualizadoEmMs } = plano;
  return { id, revision, titulo, disciplina, anoEscolar, conteudo, duracaoMinutos, modalidade, experiencia, atualizadoEmMs,
    ...(plano.integracaoAnual != null ? { integracaoAnual: 1 } : {}),
    ...(plano.vinculoAnual ? { vinculoAnual: {planoId:plano.vinculoAnual.planoId,revision:plano.vinculoAnual.revision,titulo:plano.vinculoAnual.titulo||plano.vinculoAnual.planoId} } : {}),
    ...(plano.tipo != null ? { tipo: plano.tipo } : {}),
    ...(plano.escala != null ? { escala: plano.escala } : {}),
    ...(plano.abrangencia != null ? { abrangencia: plano.abrangencia } : {}),
    ...(plano.anoLetivo != null ? { anoLetivo: plano.anoLetivo } : {}),
    ...(plano.origem ? { origem: structuredClone(plano.origem) } : {}),
    quantidadeQuestoes: plano.questaoIds.length };
}

export function snapshotPlano(plano) {
  const { id, revision, titulo, objetivo, etapas } = plano;
  return structuredClone({ id, revision, titulo, objetivo, etapas, ...(plano.vinculoAnual ? {vinculoAnual:plano.vinculoAnual} : {}), ...(plano.origem ? { origem: plano.origem } : {}), ...(plano.vinculoAnual ? {vinculoAnual:plano.vinculoAnual} : {}) });
}

export function validarVinculoPlano(plano, config) {
  if (plano.tipo === 'normal') throw falha(422, 'Planejamento regular não cria jogo. Use um planejamento gamificado ou crie uma atividade avulsa.');
  if (plano.abrangencia === 'planejamento') throw falha(422, 'Planejamento da disciplina não prepara partida. Derive um plano de conteúdo a partir de um recorte.');
  if (Number(config.planoRevision) !== plano.revision) throw falha(409, 'O plano mudou. Reabra o planejamento antes de preparar a partida.');
  if (plano.modalidade !== config.modalidade || plano.experiencia !== (config.experiencia || 'padrao') || JSON.stringify(plano.questaoIds) !== JSON.stringify(config.questaoIds)) {
    throw falha(409, 'Jogo ou questões diferem do plano salvo. Atualize o planejamento antes de preparar a partida.');
  }
  return snapshotPlano(plano);
}
