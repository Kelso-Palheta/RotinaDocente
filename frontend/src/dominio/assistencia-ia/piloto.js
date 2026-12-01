const falhar = mensagem => { throw Object.assign(new Error(mensagem), {status:422, publica:true}); };
const texto = (valor, max, nome, obrigatorio=false) => {
  if (typeof valor !== 'string' || valor.length > max || (obrigatorio && !valor.trim())) falhar(`Confira ${nome} e seu limite de texto.`);
  return valor;
};
const campos = ['objetivo','orientacao','avaliacao'];
/** Projeção deliberadamente pequena: nunca serializa contexto, turma ou plano integral. */
export function criarContextoAssistencia(plano, campo, etapaId=null) {
  if (plano?.tipo !== 'normal' || plano.abrangencia === 'planejamento' || (plano.escala && plano.escala !== 'aula')) falhar('Assistência disponível em plano regular de uma aula.');
  if (!campos.includes(campo)) falhar('Campo não permitido para assistência.');
  const etapa = campo === 'orientacao' ? plano.etapas?.find(e => e.id === etapaId) : null;
  if (campo === 'orientacao' && !etapa) falhar('Selecione uma etapa existente.');
  const limite = campo === 'orientacao' ? 1000 : campo === 'avaliacao' ? 1500 : plano.vinculoAnual || plano.origem ? 3000 : 1500;
  return {campo, etapaId:etapa?.id || null, limite,
    disciplina:texto(plano.disciplina,100,'disciplina',true), anoEscolar:texto(plano.anoEscolar,80,'série',true),
    conteudo:texto(plano.conteudo,3000,'conteúdo',true), objetivo:texto(plano.objetivo || '',3000,'objetivo'),
    etapa:etapa ? texto(etapa.titulo,120,'título da etapa',true) : '',
    atual:texto(campo === 'objetivo' ? plano.objetivo || '' : campo === 'avaliacao' ? plano.contexto?.avaliacao || '' : etapa.orientacao || '',limite,'campo selecionado')};
}
export function validarContextoAssistencia(c) {
  const keys=['campo','etapaId','limite','disciplina','anoEscolar','conteudo','objetivo','etapa','atual'];
  if (!c || typeof c !== 'object' || Array.isArray(c) || Object.keys(c).length !== keys.length || Object.keys(c).some(k=>!keys.includes(k)) || !campos.includes(c.campo)) falhar('Contexto de assistência inválido.');
  if (c.campo === 'orientacao' ? typeof c.etapaId !== 'string' || !/^[a-zA-Z0-9_-]{1,60}$/.test(c.etapaId) : c.etapaId !== null) falhar('Etapa inválida.');
  const max=c.campo==='orientacao'?1000:c.campo==='avaliacao'?1500:3000;
  if (!Number.isInteger(c.limite) || ![1500,3000,1000].includes(c.limite) || c.limite > max || (c.campo !== 'objetivo' && c.limite !== max)) falhar('Limite inválido.');
  for (const [k,n] of [['disciplina',100],['anoEscolar',80],['conteudo',3000],['objetivo',3000],['etapa',120],['atual',c.limite]]) texto(c[k],n,k,['disciplina','anoEscolar','conteudo'].includes(k));
  return {...c};
}
export function validarSugestao(resposta, contexto) {
  const c=validarContextoAssistencia(contexto);
  if (!resposta || typeof resposta !== 'object' || Array.isArray(resposta) || Object.keys(resposta).length !== 1 || !Object.hasOwn(resposta,'texto')) falhar('Sugestão fora do formato permitido.');
  return {contexto:c, texto:texto(resposta.texto,c.limite,'sugestão',true)};
}
export function listarDestinosAssistencia(plano, { travas = {} } = {}) {
  if (plano?.tipo !== 'normal' || plano.abrangencia === 'planejamento' || (plano.escala && plano.escala !== 'aula')) falhar('Assistência disponível em plano regular de uma aula.');
  const limiteObj = plano.vinculoAnual || plano.origem ? 3000 : 1500;
  const atualObj = plano.objetivo || '';
  const destinos = [{
    id: 'objetivo',
    campo: 'objetivo',
    etapaId: null,
    rotulo: 'Objetivo de aprendizagem',
    limite: limiteObj,
    atual: atualObj,
    vazio: !atualObj.trim(),
    travado: Boolean(travas['objetivo'])
  }];
  if (Array.isArray(plano.etapas)) {
    for (const e of plano.etapas) {
      if (e?.id) {
        const atualEtapa = e.orientacao || '';
        destinos.push({
          id: `orientacao_${e.id}`,
          campo: 'orientacao',
          etapaId: e.id,
          rotulo: `Orientação: ${e.titulo || e.id}`,
          limite: 1000,
          atual: atualEtapa,
          vazio: !atualEtapa.trim(),
          travado: Boolean(travas[`orientacao_${e.id}`] || travas[e.id])
        });
      }
    }
  }
  const atualAv = plano.contexto?.avaliacao || '';
  destinos.push({
    id: 'avaliacao',
    campo: 'avaliacao',
    etapaId: null,
    rotulo: 'Avaliação e evidências',
    limite: 1500,
    atual: atualAv,
    vazio: !atualAv.trim(),
    travado: Boolean(travas['avaliacao'])
  });
  return destinos;
}
export function obterDestinosVazios(plano, { travas = {} } = {}) {
  return listarDestinosAssistencia(plano, { travas }).filter(d => d.vazio && !d.travado);
}
export function aplicarSugestao(plano, sugestao, { travas = {}, confirmarSubstituicao = false } = {}) {
  const c = validarContextoAssistencia(sugestao.contexto);
  if (JSON.stringify(criarContextoAssistencia(plano, c.campo, c.etapaId)) !== JSON.stringify(c)) falhar('O contexto mudou. Gere uma nova sugestão.');
  const chaveTrava = c.campo === 'orientacao' ? (c.etapaId ? (travas[`orientacao_${c.etapaId}`] || travas[c.etapaId]) : false) : travas[c.campo];
  if (chaveTrava) falhar('Campo travado contra alterações.');
  const atualTexto = (c.atual || '').trim();
  if (atualTexto.length > 0 && !confirmarSubstituicao) falhar('Confirme a substituição do texto existente no campo.');
  const validada = validarSugestao({ texto: sugestao.texto }, c);
  const copia = structuredClone(plano);
  if (c.campo === 'objetivo') copia.objetivo = validada.texto;
  else if (c.campo === 'avaliacao') copia.contexto = { ...copia.contexto, avaliacao: validada.texto };
  else copia.etapas = copia.etapas.map(e => e.id === c.etapaId ? { ...e, orientacao: validada.texto } : e);
  return copia;
}
