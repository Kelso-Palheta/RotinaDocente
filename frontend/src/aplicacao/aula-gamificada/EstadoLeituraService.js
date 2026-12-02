import { facesDasCartas } from '@/dominio/aula-gamificada/questoes';
import { falha, hashRequisicao, idRequisicao } from '@/dominio/aula-gamificada/comum';
import { construirAgregados, atualizarAgregados, construirProjecoes, validarProjecao, comporEstadoAluno, comporEstadoDocente } from '@/dominio/aula-gamificada/estadoLeitura';
import { executarComContextoConsumo, executarComResponsavelConsumo, executarSemResponsavelAluno, obterContextoConsumo } from '@/infraestrutura/consumo/contextoServidor';
const copia = v => v == null ? null : structuredClone(v);
const canon = v => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k])])) : v;
const mesmoAgregado = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
const root = c => `aulaGamificadaSalas/${c}`;
const proj = (c, p) => `${root(c)}/projecoes/${p}`;
const salaDoPath = p => /^aulaGamificadaSalas\/([^/]+)(?:\/(?:participantes|respostas|conteudos|avaliacao)(?:\/|$)|$)/.exec(p)?.[1];
const erro = () => Object.assign(falha(503, 'Estado de leitura indisponível. Solicite revisão da sala ao professor.'), { code: 'LEITURA_INCOERENTE' });
/** Transações canônicas e projeções são confirmadas juntas. Nenhuma escrita chega ao SDK antes das leituras. */
export class EstadoLeituraService {
  constructor({
    store,
    agora,
    diagnostico = () => {}
  }) {
    this.base = store;
    this.agora = agora;
    this.diagnostico = diagnostico;
  }
  validarAgregado(a, sala) {
    return validarProjecao(a, sala, 'agregados');
  }
  get(p) {
    return this.base.get(p);
  }
  list(p, f) {
    return this.base.list(p, f);
  }
  set(p, d) {
    return this.transaction(tx => tx.set(p, d));
  }
  registrarErro(e) {
    if (e?.code === 'LEITURA_INCOERENTE') { try { this.diagnostico(e.code); } catch {} }
    throw e;
  }
  readOnly(fn) {
    const ler = tx => fn({
      get: tx.get.bind(tx)
    });
    return (this.base.readOnly ? this.base.readOnly(ler) : this.base.transaction(ler)).catch(e => this.registrarErro(e));
  }
  transaction(executar, { reconstruir = false, atualizarProjecoes = true } = {}) {
    return this.base.transaction(async native => {
      const lidos = new Map(),
        listas = new Map(),
        escritas = new Map();
      const get = async p => {
        if (escritas.has(p)) return copia(escritas.get(p).dados);
        if (!lidos.has(p)) lidos.set(p, copia(await native.get(p)));
        return copia(lidos.get(p));
      };
      const list = async (p, f = []) => {
        const k = JSON.stringify([p, f]);
        if (!listas.has(k)) {
          const itens = copia(await native.list(p, f));
          listas.set(k, itens);
          for (const d of itens) if (typeof d.id === 'string' && !lidos.has(`${p}/${d.id}`)) lidos.set(`${p}/${d.id}`, copia(d));
        }
        return copia(listas.get(k));
      };
      const tx = {
        get,
        list,
        set: (p, d) => {
          escritas.set(p, {
            tipo: 'set',
            dados: copia(d),
            contexto: obterContextoConsumo(),
          });
        },
        create: (p, d) => {
          escritas.set(p, {
            tipo: 'create',
            dados: copia(d),
            contexto: obterContextoConsumo(),
          });
        },
        delete: p => {
          escritas.set(p, {
            tipo: 'delete',
            dados: null,
            contexto: obterContextoConsumo(),
          });
        }
      };
      const docentesGerados = new Map();
      const agregadosProntos = new Map();
      const resultado = await executar(tx, { docentesGerados, agregadosProntos });
      const codigos = [...new Set([...escritas.keys()].map(salaDoPath).filter(Boolean))];
      for (const codigo of codigos) {
        const path = root(codigo);
        const responsaveisCodigo = [...new Set(
          [...escritas.entries()]
            .filter(([p, e]) => salaDoPath(p) === codigo && e.contexto?.tipoAtor === 'aluno' && e.contexto?.responsavelUid)
            .map(([, e]) => e.contexto.responsavelUid),
        )];
        const executarNoEscopoCodigo = fn =>
          obterContextoConsumo().tipoAtor === 'aluno' && responsaveisCodigo.length === 1
            ? executarComResponsavelConsumo(responsaveisCodigo[0], fn)
            : fn();
        await executarNoEscopoCodigo(async () => {
          if (!lidos.has(path)) lidos.set(path, copia(await native.get(path)));
          const antes = lidos.get(path);
          const sala = await get(path);
          if (!sala) return;
          if (sala.modoAplicacao === 'remota') {
            if (antes?.versaoLeitura !== undefined || sala.versaoLeitura !== undefined) {
              const semLeitura = { ...sala };
              delete semLeitura.versaoLeitura;
              tx.set(path, semLeitura);
              const docentePath = sala.professorId ? `aulaGamificadaDocentes/${sala.professorId}/salas/${codigo}` : null;
              if (docentePath && escritas.has(docentePath) && escritas.get(docentePath)?.dados?.versaoLeitura !== undefined) {
                const docSemLeitura = { ...escritas.get(docentePath).dados };
                delete docSemLeitura.versaoLeitura;
                tx.set(docentePath, docSemLeitura);
              }
              for (const tipo of ['agregados', 'publica', 'docente']) {
                tx.delete(proj(codigo, tipo));
              }
            }
            return;
          }
          if (!atualizarProjecoes) {
            const ap = proj(codigo, 'agregados');
            if (!lidos.has(ap)) lidos.set(ap, copia(await native.get(ap)));
            const anterior = lidos.get(ap);
            if (antes?.versaoLeitura !== undefined) validarProjecao(anterior, antes, 'agregados');
            else if (anterior) throw erro();
            if (sala.modalidade === 'memoria') {
              const rsPriv = [...escritas]
                .filter(([p, e]) => p.startsWith(`${path}/respostas/`) && !p.slice(`${path}/respostas/`.length).includes('/') && e.tipo !== 'delete')
                .map(([, e]) => e.dados);
              const indice = Math.min(Math.max(Number(sala.rodada) - 1, 0), Number(sala.totalRodadas) - 1);
              const conteudo = rsPriv.length ? await get(`${path}/conteudos/${indice}`) : null;
              if (rsPriv.length && !conteudo) throw erro();
              for (const r of rsPriv) {
                if (Number(r.rodada) !== Number(sala.rodada) || !r.ultimoRecibo) continue;
                const recibo = r.ultimoRecibo,
                  visiveis = recibo.cartasVisiveis ?? recibo.cartasReveladas ?? [],
                  encontradas = recibo.cartasEncontradas ?? [];
                const cache = {
                  schemaVersaoLeitura: 1,
                  rodada: sala.rodada,
                  escopoId: r.participanteId,
                  pontos: Number(r.pontos) || 0,
                  ultimoRecibo: {
                    ...recibo,
                    facesVisiveis: facesDasCartas(conteudo.segredo.questao, visiveis),
                    facesEncontradas: facesDasCartas(conteudo.segredo.questao, encontradas)
                  }
                };
                const participantesAlvo = sala.modoRespostaGrupo === 'compartilhada'
                  ? Object.values(anterior?.dados?.participantes || {}).filter(p => p.equipeId === r.equipeId)
                  : [{ id: r.participanteId }];
                for (const p of participantesAlvo) {
                  const pp = `${path}/participantes/${p.id}`,
                    atual = await get(pp);
                  if (!atual) throw erro();
                  if (JSON.stringify(atual.estadoMemoriaLeitura) !== JSON.stringify(cache)) {
                    tx.set(pp, { ...atual, estadoMemoriaLeitura: cache });
                  }
                }
              }
            }
            return;
          }
          const ap = proj(codigo, 'agregados');
          if (!lidos.has(ap)) lidos.set(ap, copia(await native.get(ap)));
          const transicaoParaAoVivo = antes?.modoAplicacao === 'remota' && antes?.fase === 'espera';
          const anterior = reconstruir || transicaoParaAoVivo ? null : lidos.get(ap);
          if (!reconstruir && !transicaoParaAoVivo && antes?.versaoLeitura !== undefined) {
            validarProjecao(anterior, antes, 'agregados');
          } else if (!transicaoParaAoVivo && anterior) throw erro();
          const obterLista = async nome => list(`${path}/${nome}`);
          const removidosParticipantes = new Set();
          const pendentes = nome => [...escritas].filter(([p]) => p.startsWith(`${path}/${nome}/`) && !p.slice(`${path}/${nome}/`.length).includes('/')).flatMap(([p, e]) => {
            const docId = p.slice(`${path}/${nome}/`.length);
            if (e.tipo === 'delete') {
              if (nome === 'participantes' && antes?.fase === 'espera') {
                removidosParticipantes.add(docId);
                return [];
              }
              throw erro();
            }
            return [{
              ...e.dados,
              id: docId
            }];
          });
          const ps = pendentes('participantes'),
            rs = pendentes('respostas');
          let agregado,
            respostasParaMemoria = null;
          const listaRespostas = listas.get(JSON.stringify([`${path}/respostas`, []]));
          if (agregadosProntos.has(codigo)) {
            const pronto = agregadosProntos.get(codigo);
            agregado = pronto.agregado;
            respostasParaMemoria = pronto.respostasRodada;
          } else if (!anterior || listaRespostas || anterior.dados.rodada !== Number(sala.rodada) || removidosParticipantes.size > 0) {
            const participantes = antes ? listas.get(JSON.stringify([`${path}/participantes`, []])) || (anterior ? Object.values(anterior.dados.participantes) : await obterLista('participantes')) : [];
            const respostas = antes ? listaRespostas || (await obterLista('respostas')) : [];
            const pmap = new Map(participantes.map(p => [p.id, p])),
              rmap = new Map(respostas.map(r => [r.id || `${r.rodada}_${r.participanteId}`, r]));
            removidosParticipantes.forEach(id => pmap.delete(id));
            ps.forEach(p => pmap.set(p.id, p));
            rs.forEach(r => rmap.set(r.id, r));
            respostasParaMemoria = [...rmap.values()];
            agregado = construirAgregados({
              sala,
              participantes: [...pmap.values()],
              respostas: respostasParaMemoria
            });
          } else {
            const antigos = [];
            for (const r of rs) {
              const p = `${path}/respostas/${r.id}`;
              if (!lidos.has(p)) lidos.set(p, copia(await native.get(p)));
              if (lidos.get(p)) antigos.push({
                ...lidos.get(p),
                id: r.id
              });
            }
            agregado = atualizarAgregados(anterior.dados, {
              sala,
              participantes: ps,
              respostas: rs,
              anteriores: antigos
            });
          }
          const indice = Math.min(Math.max(Number(sala.rodada) - 1, 0), Number(sala.totalRodadas) - 1),
            conteudo = await get(`${path}/conteudos/${indice}`);
          if (!conteudo) throw erro();
          if (sala.modalidade === 'memoria') for (const r of respostasParaMemoria || rs) {
            if (Number(r.rodada) !== Number(sala.rodada) || !r.ultimoRecibo) continue;
            const recibo = r.ultimoRecibo,
              visiveis = recibo.cartasVisiveis ?? recibo.cartasReveladas ?? [],
              encontradas = recibo.cartasEncontradas ?? [];
            const cache = {
              schemaVersaoLeitura: 1,
              rodada: sala.rodada,
              escopoId: r.participanteId,
              pontos: Number(r.pontos) || 0,
              ultimoRecibo: {
                ...recibo,
                facesVisiveis: facesDasCartas(conteudo.segredo.questao, visiveis),
                facesEncontradas: facesDasCartas(conteudo.segredo.questao, encontradas)
              }
            };
            for (const p of Object.values(agregado.participantes).filter(p => sala.modoRespostaGrupo === 'compartilhada' ? p.equipeId === r.equipeId : p.id === r.participanteId)) {
              const pp = `${path}/participantes/${p.id}`,
                atual = await get(pp);
              if (!atual) throw erro();
              if (JSON.stringify(atual.estadoMemoriaLeitura) !== JSON.stringify(cache)) tx.set(pp, {
                ...atual,
                estadoMemoriaLeitura: cache
              });
            }
          }
          const versaoLeitura = (Number.isSafeInteger(antes?.versaoLeitura) ? antes.versaoLeitura : 0) + 1,
            novaSala = {
              ...sala,
              versaoLeitura
            };
          const docs = construirProjecoes({
            sala: novaSala,
            conteudo,
            agregados: agregado,
            versaoLeitura,
            agora: this.agora()
          });
          tx.set(path, novaSala);
          for (const [papel, doc] of Object.entries(docs)) tx.set(proj(codigo, papel), doc);
          docentesGerados.set(codigo, { sala: novaSala, doc: docs.docente });
        });
      }
      for (const [path, e] of escritas) {
        const gravar = () => {
          if (e.tipo === 'delete') native.delete(path);
          else if (e.tipo === 'create') native.create(path, e.dados);
          else native.set(path, e.dados);
        };
        if (e.contexto) {
          executarComContextoConsumo(e.contexto, gravar);
        } else {
          gravar();
        }
      }
      return resultado;
    }).catch(e => this.registrarErro(e));
  }
  async reparar(service, ator, codigo, body) {
    const uid = service.docente(ator);
    if (body.confirmar !== true) throw falha(422, 'Confirme explicitamente a reconstrução do estado de leitura.');
    const requestId = idRequisicao(body.requestId), caminho = `aulaGamificadaDocentes/${uid}/requisicoes/${hashRequisicao('reparar_leitura', uid, codigo, requestId)}`;
    return this.transaction(async tx => {
      const sala = await tx.get(root(codigo));
      if (!sala) throw falha(404, 'Sala não encontrada.');
      if (sala.professorId !== uid) throw falha(403, 'Esta sala pertence a outro professor.');
      if (sala.modoAplicacao === 'remota') throw falha(422, 'A atividade remota não usa projeção comum.');
      const anterior = await tx.get(caminho);
      if (anterior) return anterior.resposta;
      const versao = Number.isSafeInteger(sala.versaoLeitura) ? sala.versaoLeitura : 0;
      if (!Number.isSafeInteger(body.expectedVersaoLeitura) || body.expectedVersaoLeitura !== versao) throw falha(409, 'A versão da sala mudou. Confira antes de reconstruir.');
      const resposta = { codigo, reconstruida: true, versaoLeitura: versao + 1 };
      tx.set(root(codigo), sala);
      tx.set(caminho, { requestId, resposta, criadoEmMs: this.agora() });
      return resposta;
    }, { reconstruir: true });
  }
  async preparar(service, ator, codigo) {
    return this.transaction(async tx => {
      const sala = await tx.get(root(codigo));
      if (!sala) throw falha(404, 'Sala não encontrada. Confira o código.');
      if (ator?.tipo === 'professor') {
        if (sala.professorId !== service.docente(ator)) throw falha(403, 'Esta sala pertence a outro professor.');
      } else await service.autorizarAluno(ator, sala, tx, { propagarConsumo: false });
      const prosseguir = async () => {
        if (sala.versaoLeitura !== undefined) return;
        if ((await tx.get(proj(codigo, 'agregados'))) || (await tx.get(proj(codigo, 'publica'))) || (await tx.get(proj(codigo, 'docente')))) throw erro();
        tx.set(root(codigo), sala);
      };
      if (ator?.tipo !== 'professor') return executarComResponsavelConsumo(sala.professorId, prosseguir);
      return prosseguir();
    });
  }
  async aluno(sala, participante, reader) {
    const p = await reader.get(proj(sala.codigo, 'publica'));
    validarProjecao(p, sala, 'publica');
    const escopo = sala.modoRespostaGrupo === 'compartilhada' && participante.equipeId ? `eq_${participante.equipeId}` : participante.id;
    const cache = participante.estadoMemoriaLeitura;
    const registro = sala.modalidade === 'memoria' && cache?.schemaVersaoLeitura === 1 && cache.rodada === sala.rodada && cache.escopoId === escopo ? {
      pontos: cache.pontos,
      ultimoRecibo: cache.ultimoRecibo
    } : await reader.get(`${root(sala.codigo)}/respostas/${sala.rodada}_${escopo}`);
    const precisaConteudo = sala.modalidade === 'memoria' && registro && !Array.isArray(registro.ultimoRecibo?.facesVisiveis);
    const conteudo = precisaConteudo ? await reader.get(`${root(sala.codigo)}/conteudos/${sala.rodada - 1}`) : null;
    if (precisaConteudo && !conteudo) throw erro();
    return comporEstadoAluno({
      sala,
      projecao: p,
      participante,
      registro,
      conteudo,
      agora: this.agora()
    });
  }
  async consolidarPergunta(service, ator, codigo) {
    const uid = service.docente(ator);
    return this.transaction(async (tx, { docentesGerados, agregadosProntos }) => {
      const sala = await tx.get(root(codigo));
      if (!sala || sala.professorId !== uid || sala.modoAplicacao === 'remota' || sala.fase !== 'pergunta' || sala.versaoLeitura === undefined) {
        return { consolidado: false };
      }
      const anterior = await tx.get(proj(codigo, 'agregados'));
      validarProjecao(anterior, sala, 'agregados');
      const [participantes, respostasRodada] = await Promise.all([
        tx.list(`${root(codigo)}/participantes`),
        tx.list(`${root(codigo)}/respostas`, [['rodada', '==', Number(sala.rodada)]]),
      ]);
      const novo = atualizarAgregados(anterior.dados, {
        sala,
        participantes,
        respostas: respostasRodada,
      });
      if (mesmoAgregado(novo, anterior.dados)) return { consolidado: false };
      agregadosProntos.set(codigo, { agregado: novo, respostasRodada });
      tx.set(root(codigo), sala);
      return {
        consolidado: true,
        gerado: () => docentesGerados.get(codigo),
      };
    });
  }
  async estado(service, ator, codigo) {
    let acabouDePreparar = false;
    for (let tentativa = 0; tentativa < 2; tentativa++) {
      const resultado = await this.readOnly(async tx => {
        const sala = await tx.get(root(codigo));
        if (!sala) throw falha(404, 'Sala não encontrada. Confira o código.');
        let participante;
        if (ator?.tipo === 'professor') {
          if (sala.professorId !== service.docente(ator)) throw falha(403, 'Esta sala pertence a outro professor.');
        } else ({
          participante
        } = await executarSemResponsavelAluno(() =>
          service.autorizarAluno(ator, sala, tx, { propagarConsumo: false }),
        ));
        if (sala.modoAplicacao === 'remota') {
          if (ator?.tipo !== 'professor') return {
            estado: await executarComResponsavelConsumo(
              sala.professorId,
              () => service.projetarRemoto(sala, ator, participante, tx),
            )
          };
          return {
            remota: sala
          };
        }
        if (sala.versaoLeitura === undefined) return {
          preparar: true
        };
        if (ator?.tipo === 'professor') {
          const p = await tx.get(proj(codigo, 'docente'));
          const baseDocente = comporEstadoDocente({
            sala,
            projecao: p,
            agora: this.agora()
          });
          return {
            precisaConsolidar: sala.fase === 'pergunta',
            salaDoc: sala,
            estado: {
              ...baseDocente,
              turmaIds: sala.turmaIds || [],
              questaoIds: sala.questaoIds || [],
              ...(sala.avaliacao ? { avaliacao: sala.avaliacao } : {}),
              ...(sala.origemCodigo ? { origemCodigo: sala.origemCodigo } : {}),
              ...(sala.novaVersaoCodigo ? { novaVersaoCodigo: sala.novaVersaoCodigo } : {}),
            }
          };
        }
        return {
          estado: await executarComResponsavelConsumo(
            sala.professorId,
            () => this.aluno(sala, participante, tx),
          )
        };
      });
      // Atividades remotas não têm polling; mantêm seu fluxo próprio e sem materialização comum.
      if (resultado.remota) {
        const estadoRemoto = await service.projetar(resultado.remota, { ator });
        return {
          estado: ator?.tipo === 'professor'
            ? {
                ...estadoRemoto,
                turmaIds: resultado.remota.turmaIds || [],
                questaoIds: resultado.remota.questaoIds || [],
                ...(resultado.remota.avaliacao ? { avaliacao: resultado.remota.avaliacao } : {}),
                ...(resultado.remota.origemCodigo ? { origemCodigo: resultado.remota.origemCodigo } : {}),
                ...(resultado.remota.novaVersaoCodigo ? { novaVersaoCodigo: resultado.remota.novaVersaoCodigo } : {}),
              }
            : estadoRemoto
        };
      }
      if (!resultado.preparar) {
        if (resultado.precisaConsolidar && !acabouDePreparar) {
          const cons = await this.consolidarPergunta(service, ator, codigo);
          const info = cons?.consolidado ? cons.gerado?.() : null;
          if (info) {
            const baseDocente = comporEstadoDocente({
              sala: info.sala,
              projecao: info.doc,
              agora: this.agora(),
            });
            return {
              estado: {
                ...baseDocente,
                turmaIds: info.sala.turmaIds || [],
                questaoIds: info.sala.questaoIds || [],
                ...(info.sala.avaliacao ? { avaliacao: info.sala.avaliacao } : {}),
                ...(info.sala.origemCodigo ? { origemCodigo: info.sala.origemCodigo } : {}),
                ...(info.sala.novaVersaoCodigo ? { novaVersaoCodigo: info.sala.novaVersaoCodigo } : {}),
              },
            };
          }
        }
        return { estado: resultado.estado };
      }
      acabouDePreparar = true;
      await this.preparar(service, ator, codigo);
    }
    throw erro();
  }
}
