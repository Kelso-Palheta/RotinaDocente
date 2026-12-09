import crypto from 'node:crypto';
import {
  falhaFormulario,
  idEstavelValido,
} from '@/dominio/formularios/estados';
import { configurarNota } from '@/dominio/formularios/nota';
import { anoLetivoTurma } from '@/dominio/diario/evolucao';
import { calcTotal, temNota } from '@/utils/diario/calculos';
import {
  prepararEnvioDiario,
  elegibilidadeEnvioDiario,
  contextoDiario,
  copiaDiario,
  vazioDiario,
  colunasVinculadasAtividades,
} from '@/dominio/formularios/envioDiario';
import { destIdCanonico } from '@/infraestrutura/formularios/FirestoreStore';

const canonical = (v) =>
  Array.isArray(v)
    ? v.map(canonical)
    : v && typeof v === 'object'
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, canonical(v[k])]),
        )
      : v;
const limpar = (v) => JSON.parse(JSON.stringify(v));
const hash = (v) =>
  crypto
    .createHash('sha256')
    .update(JSON.stringify(canonical(limpar(v))))
    .digest('hex');
const bytes = (v) => Buffer.byteLength(JSON.stringify(v));
const resumoLinha = ({ nome: _nome, ...linha }) => linha;
const uidDocente = (ator) => {
  if (ator?.tipo !== 'professor')
    throw falhaFormulario(403, 'Acesso exclusivo do professor.');
  const uid = ator.uid;
  if (
    typeof uid !== 'string' ||
    !uid ||
    uid.length > 128 ||
    /[\s/\\\x00-\x1f\x7f]/.test(uid)
  )
    throw falhaFormulario(403, 'Identidade docente inválida.');
  return uid;
};
const limite = (data) => {
  if (bytes(data) > 5 * 1024 * 1024)
    throw falhaFormulario(413, 'Lote muito grande. Reduza a seleção.');
};
const limiteDiario = (data) => {
  if (bytes(data) > 900 * 1024)
    throw falhaFormulario(
      413,
      'O Diário está próximo do limite de documento. Reduza o tamanho antes de lançar.',
    );
};

export class EnvioNotasDiarioService {
  constructor({
    repository,
    agora = () => Date.now(),
    gerarId = () => crypto.randomUUID(),
  }) {
    this.repo = repository;
    this.agora = agora;
    this.gerarId = gerarId;
  }
  paths(uid, id) {
    return {
      ap: `aplicacoesFormularios/${id}`,
      diario: `professores/${uid}/turmas/data`,
      planos: `professores/${uid}/previasFormulariosDiario`,
      envios: `professores/${uid}/enviosFormulariosDiario`,
    };
  }
  async base(ator, id, tx = null) {
    const uid = uidDocente(ator);
    idEstavelValido(id, 'Aplicação');
    const paths = this.paths(uid, id),
      ap = await this.repo.get(paths.ap, tx);
    if (!ap) throw falhaFormulario(404, 'Aplicação não encontrada.');
    if (ap.ownerUid !== uid)
      throw falhaFormulario(403, 'Aplicação de outra conta.');
    const [diario, versao] = await Promise.all([
      this.repo.get(paths.diario, tx),
      this.repo.get(
        `formulariosPedagogicos/${ap.formId}/versoes/${ap.versaoId}`,
        tx,
      ),
    ]);
    if (!ap.calculoNota)
      throw falhaFormulario(422, 'Ative o cálculo da nota antes de enviar.');
    const cfg = configurarNota(versao, ap.calculoNota.valorMaximo);
    if (
      ap.calculoNota.formula !== cfg.formula ||
      ap.calculoNota.modeloOrigem !== cfg.modeloOrigem
    )
      throw falhaFormulario(422, 'Configuração de nota incompatível.');
    return { uid, paths, ap, diario, versao };
  }
  async destinos(ator, id) {
    const base = await this.base(ator, id);
    const { turma, ano } = contextoDiario(base.diario, base.ap, {
      anoLetivo: anoLetivoTurma(
        (base.diario?.turmas || []).find((t) => t.id === base.ap.turmaId) || {},
      ),
      bimestre: Object.keys(
        (base.diario?.turmas || []).find((t) => t.id === base.ap.turmaId)
          ?.bimestres || {},
      )[0],
    });
    const atividades = await this.atividadesExternas(base.uid);
    const destinatarios = await this.repo.list(
      `${base.paths.ap}/destinatarios`,
      { limite: 400 },
    );
    const registros = await this.registros(base, { alunoIds: destinatarios.map(d => d.alunoId) });
    const alunos = destinatarios.map(d => {
      const aluno = turma.alunos.find(a => a.id === d.alunoId);
      const elegibilidade = elegibilidadeEnvioDiario({ ...base.ap, id }, base.versao, aluno, registros.find(r => r.alunoId === d.alunoId));
      return { alunoId: d.alunoId, nome: aluno?.nome || 'Aluno fora da turma',
        ...elegibilidade, situacao: d.revogado ? 'revogado' : !aluno ? 'removido' : elegibilidade.situacao };
    });
    return {
      contexto: { turmaId: turma.id, turmaNome: turma.nome, anoLetivo: ano },
      alunos,
      bimestres: Object.entries(turma.bimestres || {})
        .filter(([b]) => ['1', '2', '3', '4'].includes(b))
        .map(([b, d]) => ({
          bimestre: b,
          config: d.config || {},
          atividades: (d.atividades || []).map((a) => ({
            id: a.id,
            nome: a.nome,
            max: a.max,
            bloqueada:
              colunasVinculadasAtividades(
                atividades,
                turma.id,
                b,
                d.atividades || [],
              ).has(a.id) ||
              a.id.startsWith('ag_') ||
              Boolean(
                !a.origemFormularioDiario &&
                (a.origem ||
                  a.origemIntegracao ||
                  a.activityId ||
                  a.atvIdNoMapa),
              ),
          })),
        })),
    };
  }
  entrada(body) {
    if (!body || typeof body !== 'object')
      throw falhaFormulario(422, 'Opções inválidas.');
    for (const key of Object.keys(body))
      if (
        ![
          'anoLetivo',
          'bimestre',
          'destino',
          'alunoIds',
          'substituirAlunoIds',
        ].includes(key)
      )
        throw falhaFormulario(422, 'Opção de prévia não permitida.');
    const alunoIds = body.alunoIds;
    if (Array.isArray(alunoIds) && alunoIds.length > 100)
      throw falhaFormulario(413, 'Selecione no máximo100 alunos por lote.');
    if (
      !Array.isArray(alunoIds) ||
      !alunoIds.length ||
      alunoIds.length > 100 ||
      new Set(alunoIds).size !== alunoIds.length
    )
      throw falhaFormulario(422, 'Selecione de 1 a 100 alunos únicos.');
    alunoIds.forEach((id) => idEstavelValido(id, 'Aluno'));
    const substituirAlunoIds = body.substituirAlunoIds || [];
    if (
      !Array.isArray(substituirAlunoIds) ||
      new Set(substituirAlunoIds).size !== substituirAlunoIds.length ||
      substituirAlunoIds.some((id) => !alunoIds.includes(id))
    )
      throw falhaFormulario(422, 'Seleção de substituições inválida.');
    if (
      !body.destino ||
      !['nova', 'existente', 'simulado'].includes(body.destino.tipo)
    )
      throw falhaFormulario(422, 'Selecione o destino.');
    return limpar({
      anoLetivo: body.anoLetivo,
      bimestre: String(body.bimestre),
      destino: {
        tipo: body.destino.tipo,
        ...(body.destino.tipo === 'existente'
          ? { atividadeId: body.destino.atividadeId }
          : body.destino.tipo === 'nova'
            ? {
                nome: body.destino.nome,
                max: body.destino.max,
                ...(body.destino.vinculoId
                  ? {
                      vinculoId: idEstavelValido(
                        body.destino.vinculoId,
                        'Vínculo',
                      ),
                    }
                  : {}),
              }
            : {}),
      },
      alunoIds,
      substituirAlunoIds,
    });
  }
  async registros(base, entrada, tx = null) {
    return Promise.all(
      entrada.alunoIds.map(async (alunoId) => {
        const d = destIdCanonico(base.uid, base.ap.turmaId, alunoId);
        const [dest, resposta] = await Promise.all([
          this.repo.get(`${base.paths.ap}/destinatarios/${d}`, tx),
          this.repo.get(`${base.paths.ap}/respostas/${d}`, tx),
        ]);
        return { alunoId, dest, resposta };
      }),
    );
  }
  assinatura(base, registros) {
    return hash({ ap: base.ap, versao: base.versao, registros });
  }
  origem(base, registros) {
    const cfg = base.ap.calculoNota;
    return limpar({
      formId: base.ap.formId,
      versaoId: base.ap.versaoId,
      configuracao: {
        formula: cfg.formula,
        modeloOrigem: cfg.modeloOrigem,
        valorMaximo: cfg.valorMaximo,
        revisao: cfg.revisao ?? null,
      },
      submissoes: registros.map((r) => ({
        alunoId: r.alunoId,
        destId: destIdCanonico(base.uid, base.ap.turmaId, r.alunoId),
        hashResposta: hash(r.resposta),
        hashDestinatario: hash(r.dest),
        enviadoEmMs: r.dest?.enviadoEmMs ?? null,
      })),
    });
  }
  async prepararPlano(ator, id, entrada, planoId, tx, criadoEmMs = this.agora()) {
      const base = await this.base(ator, id, tx),
        registros = await this.registros(base, entrada, tx);
      const vinculoId =
        entrada.destino.tipo === 'nova'
          ? entrada.destino.vinculoId ||
            hash({
              ap: id,
              ano: entrada.anoLetivo,
              bimestre: entrada.bimestre,
              nome: entrada.destino.nome,
              max: entrada.destino.max,
            }).slice(0, 40)
          : null;
      const vinculoPath = vinculoId
        ? `${base.paths.ap}/enviosDiarioVinculos/${vinculoId}`
        : null;
      const vinculoBruto = vinculoPath
        ? await this.repo.get(vinculoPath, tx)
        : null;
      const vinculo =
        vinculoBruto && !vinculoBruto.desfeito ? vinculoBruto : null;
      const entradaCalculo = vinculo
        ? {
            ...entrada,
            destino: { tipo: 'existente', atividadeId: vinculo.atividadeId },
          }
        : entrada;
      if (
        vinculo &&
        (vinculo.anoLetivo !== entrada.anoLetivo ||
          vinculo.bimestre !== entrada.bimestre ||
          vinculo.nome !== entrada.destino.nome ||
          vinculo.max !== entrada.destino.max)
      )
        throw falhaFormulario(409, 'Vínculo de coluna incompatível.');
      const atividadeId = `form_${planoId}`;
      const previa = prepararEnvioDiario({
        diario: base.diario,
        aplicacao: { ...base.ap, id },
        versao: base.versao,
        entrada: entradaCalculo,
        registros,
        atividadeId,
      });
      const atividades = await this.atividadesExternas(base.uid, tx);
      const b = base.diario.turmas.find((t) => t.id === previa.turmaId)
        .bimestres[previa.bimestre];
      const colunas = previa.destino.nova
        ? [
            ...(b.atividades || []),
            { id: previa.destino.campo, nome: previa.destino.nome },
          ]
        : b.atividades || [];
      if (
        previa.destino.tipo !== 'simulado' &&
        colunasVinculadasAtividades(
          atividades,
          previa.turmaId,
          previa.bimestre,
          colunas,
        ).has(previa.destino.campo)
      )
        throw falhaFormulario(
          422,
          'Atividade vinculada ao sincronizador regular. Escolha outra coluna.',
        );
      if (vinculoId) previa.destino.vinculoId = vinculoId;
      limite({
        diario: base.diario,
        ap: base.ap,
        versao: base.versao,
        registros,
        previa,
      });
      const plano = {
        id: planoId,
        tipo: 'envio',
        ownerUid: base.uid,
        aplicacaoId: id,
        criadoEmMs: criadoEmMs,
        expiraEmMs: criadoEmMs + 1800000,
        entrada,
        atividadeId,
        vinculoPath,
        assinaturaVinculo: hash(vinculoBruto),
        assinaturaAtividades: hash(atividades),
        assinaturaFonte: this.assinatura(base, registros),
        origem: this.origem(base, registros),
        assinaturaDiario: hash(base.diario),
        ...previa,
        linhas: previa.linhas.map(resumoLinha),
      };
      delete plano.turmaNome;
      plano.hash = hash(plano);
      return { base, plano, previa };
  }
  async previa(ator, id, body) {
    const entrada = this.entrada(body), planoId = this.gerarId();
    idEstavelValido(planoId, 'Plano');
    return this.repo.transaction(async tx => {
      const { base, plano, previa } = await this.prepararPlano(ator, id, entrada, planoId, tx);
      if (!previa.alteracoes) {
        // O token contém somente opções e hashes. Nenhuma nota/patch enviado pelo cliente é confiável.
        const token = { id: planoId, entrada, criadoEmMs: plano.criadoEmMs };
        const virtualId = 'sem_alteracoes_' + Buffer.from(JSON.stringify(token)).toString('base64url');
        return { ...previa, planoId: virtualId, hash: plano.hash, expiraEmMs: plano.expiraEmMs, semAlteracoes: true };
      }
      await this.repo.set(`${base.paths.planos}/${planoId}`, plano, tx);
      return { ...previa, planoId, hash: plano.hash, expiraEmMs: plano.expiraEmMs, semAlteracoes: false };
    });
  }
  lerPreviaVirtual(id) {
    if (typeof id !== 'string' || !id.startsWith('sem_alteracoes_')) return null;
    if (id.length > 65536 || !/^[\w-]+$/.test(id)) throw falhaFormulario(422, 'Prévia sem alterações inválida.');
    let token;
    try { token = JSON.parse(Buffer.from(id.slice('sem_alteracoes_'.length), 'base64url').toString('utf8')); }
    catch { throw falhaFormulario(422, 'Prévia sem alterações inválida.'); }
    if (!token || typeof token !== 'object' || Array.isArray(token) || Object.keys(token).sort().join(',') !== 'criadoEmMs,entrada,id' || !Number.isSafeInteger(token.criadoEmMs) || token.criadoEmMs < 0) throw falhaFormulario(422, 'Prévia sem alterações inválida.');
    idEstavelValido(token.id, 'Plano');
    token.entrada = this.entrada(token.entrada);
    return token;
  }
  async confirmarSemAlteracoes(ator, id, body, token) {
    return this.repo.transaction(async tx => {
      if (token.criadoEmMs > this.agora() || token.criadoEmMs + 1800000 <= this.agora()) throw falhaFormulario(409, 'Prévia expirada. Gere uma nova prévia.');
      // Recria contexto, destino, seleção, fonte, elegibilidade e snapshots a partir do servidor.
      const { base, plano } = await this.prepararPlano(ator, id, token.entrada, token.id, tx, token.criadoEmMs);
      if (await this.repo.get(`${base.paths.envios}/${body.requestId}`, tx)) throw falhaFormulario(409, 'Requisição reutilizada com outro plano.');
      if (plano.hash !== body.hash || plano.alteracoes !== 0 || plano.patches.length !== 0) throw falhaFormulario(409, 'O Diário ou a origem mudou. Gere outra prévia.');
      // Retorno compatível efêmero; este ramo nunca persiste plano, recibo, vínculo ou Diário.
      return { semAlteracoes: true, replay: false, recibo: { tipo: 'envio', aplicacaoId: id, alteracoes: 0, linhas: plano.linhas, patches: [], efemero: true } };
    });
  }
  validarBodyConfirmacao(body) {
    for (const key of Object.keys(body || {}))
      if (
        ![
          'planoId',
          'hash',
          'requestId',
          'confirmarSubstituicoes',
          'reconhecerTeto',
        ].includes(key)
      )
        throw falhaFormulario(
          422,
          'Confirmação não aceita alteração de opções ou notas.',
        );
    for (const key of ['confirmarSubstituicoes', 'reconhecerTeto'])
      if (body[key] !== undefined && typeof body[key] !== 'boolean')
        throw falhaFormulario(422, 'Reconhecimentos devem ser booleanos.');
    if (!this.lerPreviaVirtual(body?.planoId)) idEstavelValido(body?.planoId, 'Plano');
    idEstavelValido(body?.requestId, 'Requisição');
    if (typeof body.hash !== 'string' || !/^[a-f0-9]{64}$/.test(body.hash))
      throw falhaFormulario(422, 'Hash de prévia inválido.');
  }
  async confirmar(ator, id, body = {}) {
    const uid = uidDocente(ator);
    idEstavelValido(id, 'Aplicação');
    this.validarBodyConfirmacao(body);
    const virtual = this.lerPreviaVirtual(body.planoId);
    if (virtual) return this.confirmarSemAlteracoes(ator, id, body, virtual);
    const paths = this.paths(uid, id);
    return this.repo.transaction(async (tx) => {
      const ap = await this.repo.get(paths.ap, tx);
      if (!ap || ap.ownerUid !== uid)
        throw falhaFormulario(403, 'Aplicação não autorizada.');
      const planoPath = `${paths.planos}/${body.planoId}`,
        reciboPath = `${paths.envios}/${body.requestId}`;
      const [plano, anterior] = await Promise.all([
        this.repo.get(planoPath, tx),
        this.repo.get(reciboPath, tx),
      ]);
      if (
        !plano ||
        plano.ownerUid !== uid ||
        plano.aplicacaoId !== id ||
        plano.hash !== body.hash
      )
        throw falhaFormulario(403, 'Prévia não autorizada ou adulterada.');
      if (anterior) {
        if (
          anterior.planoId !== plano.id ||
          anterior.hashPlano !== plano.hash ||
          anterior.aplicacaoId !== id
        )
          throw falhaFormulario(409, 'Requisição reutilizada com outro plano.');
        return { recibo: anterior, replay: true };
      }
      if (plano.consumidoPor) {
        const recibo = await this.repo.get(
          `${paths.envios}/${plano.consumidoPor}`,
          tx,
        );
        if (!recibo) throw falhaFormulario(409, 'Recibo indisponível.');
        return { recibo, replay: true };
      }
      if (plano.expiraEmMs <= this.agora())
        throw falhaFormulario(409, 'Prévia expirada. Gere uma nova prévia.');
      if (plano.substituicoes > 0 && body.confirmarSubstituicoes !== true)
        throw falhaFormulario(
          422,
          'Confirme explicitamente as substituições selecionadas.',
        );
      if (plano.alertaTeto && body.reconhecerTeto !== true)
        throw falhaFormulario(422, 'Confirme o alerta de teto das atividades.');
      const base = await this.base(ator, id, tx);
      if (hash(base.diario) !== plano.assinaturaDiario)
        throw falhaFormulario(
          409,
          'O Diário mudou após a prévia. Gere outra prévia.',
        );
      let diario,
        reciboOrigem = null,
        vinculoDesfeito = null;
      if (plano.tipo === 'desfazer') {
        reciboOrigem = await this.repo.get(
          `${paths.envios}/${plano.envioOrigem}`,
          tx,
        );
        if (
          !reciboOrigem ||
          reciboOrigem.desfeito ||
          hash(reciboOrigem) !== plano.assinaturaRecibo
        )
          throw falhaFormulario(409, 'O envio mudou após a prévia.');
        const extras = await this.vinculosExternos(
          base.uid,
          reciboOrigem,
          tx,
          base.diario,
        );
        if (extras !== plano.preservarColuna)
          throw falhaFormulario(
            409,
            'Os vínculos externos mudaram após a prévia.',
          );
        diario = this.aplicarDesfazer(base.diario, reciboOrigem, {
          preservarColuna: extras,
        });
        if (
          reciboOrigem.destino.nova &&
          reciboOrigem.destino.vinculoId &&
          !diario.turmas
            .find((t) => t.id === reciboOrigem.turmaId)
            .bimestres[reciboOrigem.bimestre].atividades.some(
              (a) => a.id === reciboOrigem.destino.campo,
            )
        ) {
          const path = `${paths.ap}/enviosDiarioVinculos/${reciboOrigem.destino.vinculoId}`;
          const atual = await this.repo.get(path, tx);
          if (atual?.atividadeId === reciboOrigem.destino.campo)
            vinculoDesfeito = { path, dados: { ...atual, desfeito: true } };
        }
      } else {
        const registros = await this.registros(base, plano.entrada, tx);
        if (
          hash(await this.atividadesExternas(base.uid, tx)) !==
          plano.assinaturaAtividades
        )
          throw falhaFormulario(
            409,
            'As atividades vinculadas mudaram após a prévia.',
          );
        if (this.assinatura(base, registros) !== plano.assinaturaFonte)
          throw falhaFormulario(
            409,
            'A origem ou elegibilidade mudou após a prévia.',
          );
        if (
          plano.vinculoPath &&
          hash(await this.repo.get(plano.vinculoPath, tx)) !==
            plano.assinaturaVinculo
        )
          throw falhaFormulario(
            409,
            'A coluna vinculada mudou. Gere outra prévia.',
          );
        diario = this.aplicarPatches(base.diario, plano);
        limite({ diario, registros, plano });
      }
      limiteDiario(diario);
      if (plano.tipo === 'envio' && !plano.alteracoes && !plano.patches.length) return { semAlteracoes: true, replay: false, recibo: { tipo: 'envio', aplicacaoId: id, alteracoes: 0, linhas: plano.linhas, patches: [], efemero: true } };
      const mudou = hash(diario) !== hash(base.diario),
        agora = this.agora();
      if (mudou) {
        diario = {
          ...diario,
          revision: base.diario.revision + 1,
          lastUpdated: agora,
        };
        await this.repo.set(paths.diario, diario, tx);
      }
      const recibo = limpar({
        id: body.requestId,
        ownerUid: uid,
        aplicacaoId: id,
        planoId: plano.id,
        hashPlano: plano.hash,
        tipo: plano.tipo,
        criadoEmMs: agora,
        turmaId: plano.turmaId,
        anoLetivo: plano.anoLetivo,
        bimestre: plano.bimestre,
        destino: plano.destino,
        linhas: plano.linhas,
        patches: plano.patches,
        alteracoes: plano.alteracoes,
        substituicoes: plano.substituicoes || 0,
        assinaturaFonte: plano.assinaturaFonte || null,
        origem: plano.origem || reciboOrigem?.origem || null,
        hashConfiguracao: hash(base.ap.calculoNota),
        hashVersao: hash(base.versao),
        desfeito: false,
        ...(plano.envioOrigem ? { envioOrigem: plano.envioOrigem } : {}),
      });
      await this.repo.set(reciboPath, recibo, tx);
      await this.repo.set(
        planoPath,
        { ...plano, consumidoPor: body.requestId },
        tx,
      );
      if (
        plano.tipo === 'envio' &&
        plano.destino.nova &&
        plano.alteracoes &&
        plano.vinculoPath
      )
        await this.repo.set(
          plano.vinculoPath,
          {
            atividadeId: plano.destino.campo,
            anoLetivo: plano.anoLetivo,
            bimestre: plano.bimestre,
            nome: plano.destino.nome,
            max: plano.destino.max,
          },
          tx,
        );
      if (vinculoDesfeito)
        await this.repo.set(vinculoDesfeito.path, vinculoDesfeito.dados, tx);
      if (reciboOrigem)
        await this.repo.set(
          `${paths.envios}/${reciboOrigem.id}`,
          { ...reciboOrigem, desfeito: true, desfeitoPor: body.requestId },
          tx,
        );
      return { recibo, replay: false };
    });
  }
  aplicarPatches(diario, plano) {
    const novo = copiaDiario(diario),
      turma = novo.turmas.find((t) => t.id === plano.turmaId),
      b = turma.bimestres[plano.bimestre];
    if (!plano.patches.length) return novo;
    if (plano.destino.nova)
      b.atividades = [
        ...(b.atividades || []),
        {
          id: plano.destino.campo,
          nome: plano.destino.nome,
          max: plano.destino.max,
          origemFormularioDiario: plano.aplicacaoId,
        },
      ];
    b.notas = { ...(b.notas || {}) };
    for (const patch of plano.patches)
      b.notas[patch.alunoId] = {
        ...(b.notas[patch.alunoId] || {}),
        [patch.campo]: patch.novo,
      };
    return novo;
  }
  aplicarDesfazer(diario, recibo, { preservarColuna = false } = {}) {
    let contexto;
    try {
      contexto = contextoDiario(
        diario,
        { turmaId: recibo.turmaId },
        { anoLetivo: recibo.anoLetivo, bimestre: recibo.bimestre },
      );
    } catch {
      throw falhaFormulario(
        409,
        'Contexto da turma/ano mudou. Não é seguro desfazer.',
      );
    }
    if (
      recibo.destino.tipo !== 'simulado' &&
      (contexto.bimestre.atividades || []).filter(
        (a) => a.id === recibo.destino.campo,
      ).length !== 1
    )
      throw falhaFormulario(409, 'Coluna ausente ou duplicada após o envio.');
    const atualMax =
      recibo.destino.tipo === 'simulado'
        ? Number(contexto.bimestre.config?.simuladoMaxLanca ?? 5)
        : contexto.bimestre.atividades?.find(
            (a) => a.id === recibo.destino.campo,
          )?.max;
    if (atualMax !== recibo.destino.max)
      throw falhaFormulario(409, 'A coluna ou sua escala mudou após o envio.');
    if (
      (recibo.patches || []).some(
        (p) => !contexto.turma.alunos.some((a) => a.id === p.alunoId),
      )
    )
      throw falhaFormulario(409, 'A matrícula mudou após o envio.');
    const novo = copiaDiario(diario),
      turma = novo.turmas?.find((t) => t.id === recibo.turmaId),
      b = turma?.bimestres?.[recibo.bimestre];
    if (!b) throw falhaFormulario(409, 'Destino ausente para desfazer.');
    for (const patch of recibo.patches || []) {
      if (
        !Object.hasOwn(b.notas?.[patch.alunoId] || {}, patch.campo) ||
        b.notas[patch.alunoId][patch.campo] !== patch.novo
      )
        throw falhaFormulario(
          409,
          'Nota alterada após o envio; não é seguro desfazer.',
        );
      if (patch.anteriorPresente)
        b.notas[patch.alunoId][patch.campo] = patch.anterior;
      else delete b.notas[patch.alunoId][patch.campo];
    }
    if (recibo.destino.nova) {
      const col = (b.atividades || []).find(
        (a) => a.id === recibo.destino.campo,
      );
      const esperada = {
        id: recibo.destino.campo,
        nome: recibo.destino.nome,
        max: recibo.destino.max,
        origemFormularioDiario: recibo.aplicacaoId,
      };
      const aindaHaNotas = Object.values(b.notas || {}).some((n) =>
        Object.hasOwn(n || {}, recibo.destino.campo),
      );
      if (
        !preservarColuna &&
        col &&
        hash(col) === hash(esperada) &&
        !aindaHaNotas
      )
        b.atividades = b.atividades.filter((a) => a.id !== col.id);
    }
    return novo;
  }
  async atividadesExternas(uid, tx = null) {
    const atividades = [];
    let cursor = null;
    do {
      const pagina = await this.repo.list(
        'atividades',
        {
          limite: 400,
          professorId: uid,
          cursor,
          campos: [
            'professorId',
            'turmaIds',
            'bimestre',
            'atvIdNoMapa',
            'titulo',
            'finalidade',
          ],
        },
        tx,
      );
      atividades.push(...pagina);
      limite(atividades);
      cursor = pagina.length === 400 ? pagina.at(-1).id : null;
    } while (cursor);
    return atividades;
  }
  async vinculosExternos(uid, recibo, tx, diario) {
    if (!recibo.destino.nova) return false;
    const atividades = await this.atividadesExternas(uid, tx);
    const colunas =
      diario.turmas?.find((t) => t.id === recibo.turmaId)?.bimestres?.[
        recibo.bimestre
      ]?.atividades || [];
    return colunasVinculadasAtividades(
      atividades,
      recibo.turmaId,
      recibo.bimestre,
      colunas,
    ).has(recibo.destino.campo);
  }
  async previaDesfazer(ator, id, body = {}) {
    idEstavelValido(body.envioId, 'Envio');
    const planoId = this.gerarId();
    return this.repo.transaction(async (tx) => {
      const base = await this.base(ator, id, tx),
        recibo = await this.repo.get(
          `${base.paths.envios}/${body.envioId}`,
          tx,
        );
      if (!recibo || recibo.aplicacaoId !== id || recibo.ownerUid !== base.uid)
        throw falhaFormulario(403, 'Envio não autorizado.');
      if (!recibo.alteracoes)
        throw falhaFormulario(
          409,
          'Este envio não alterou notas para desfazer.',
        );
      if (recibo.tipo !== 'envio' || recibo.desfeito)
        throw falhaFormulario(409, 'Envio já desfeito ou incompatível.');
      const extras = await this.vinculosExternos(
        base.uid,
        recibo,
        tx,
        base.diario,
      );
      const depois = this.aplicarDesfazer(base.diario, recibo, {
        preservarColuna: extras,
      });
      const tAntes = base.diario.turmas.find((t) => t.id === recibo.turmaId),
        bAntes = tAntes.bimestres[recibo.bimestre],
        bDepois = depois.turmas.find((t) => t.id === recibo.turmaId).bimestres[
          recibo.bimestre
        ];
      const linhas = (recibo.patches || []).map((p) => ({
        alunoId: p.alunoId,
        acao:
          p.anteriorPresente && !vazioDiario(p.anterior)
            ? 'restaurar'
            : 'remover',
        situacao: 'apto',
        notaAtual: p.novo,
        notaNova: p.anteriorPresente ? p.anterior : null,
        totalAntes: temNota(bAntes.notas?.[p.alunoId], bAntes.atividades)
          ? calcTotal(
              bAntes.notas[p.alunoId].simulado,
              bAntes.atividades,
              bAntes.notas[p.alunoId],
              bAntes.config,
            )
          : null,
        totalDepois: temNota(bDepois.notas?.[p.alunoId], bDepois.atividades)
          ? calcTotal(
              bDepois.notas[p.alunoId].simulado,
              bDepois.atividades,
              bDepois.notas[p.alunoId],
              bDepois.config,
            )
          : null,
      }));
      const plano = {
        id: planoId,
        tipo: 'desfazer',
        preservarColuna: extras,
        ownerUid: base.uid,
        aplicacaoId: id,
        envioOrigem: recibo.id,
        assinaturaRecibo: hash(recibo),
        assinaturaDiario: hash(base.diario),
        criadoEmMs: this.agora(),
        expiraEmMs: this.agora() + 1800000,
        turmaId: recibo.turmaId,
        anoLetivo: recibo.anoLetivo,
        bimestre: recibo.bimestre,
        destino: recibo.destino,
        linhas,
        patches: recibo.patches,
        alteracoes: recibo.alteracoes,
        substituicoes: 0,
        alertaTeto: false,
      };
      plano.hash = hash(plano);
      limite(plano);
      await this.repo.set(`${base.paths.planos}/${planoId}`, plano, tx);
      return {
        tipo: 'desfazer',
        planoId,
        hash: plano.hash,
        expiraEmMs: plano.expiraEmMs,
        turmaId: plano.turmaId,
        anoLetivo: plano.anoLetivo,
        bimestre: plano.bimestre,
        destino: plano.destino,
        alteracoes: plano.alteracoes,
        substituicoes: 0,
        alertaTeto: false,
        linhas: linhas.map((l) => ({
          ...l,
          nome:
            tAntes.alunos.find((a) => a.id === l.alunoId)?.nome || l.alunoId,
        })),
        avisoColuna: extras
          ? 'Coluna será mantida por possíveis vínculos externos.'
          : null,
      };
    });
  }
  async envios(ator, id, { cursor = null } = {}) {
    const base = await this.base(ator, id);
    if (cursor) idEstavelValido(cursor, 'Cursor');
    const lote = await this.repo.list(base.paths.envios, {
      limite: 21,
      aplicacaoId: id,
      cursor,
    });
    const pagina = lote.slice(0, 20);
    const alunoIds = [
      ...new Set(
        pagina.flatMap(
          (r) => r.origem?.submissoes?.map((x) => x.alunoId) || [],
        ),
      ),
    ];
    const atuais = new Map();
    if (alunoIds.length) {
      const registros = await this.registros(base, { alunoIds });
      for (const r of registros)
        atuais.set(r.alunoId, {
          hashResposta: hash(r.resposta),
          hashDestinatario: hash(r.dest),
        });
    }
    return {
      envios: pagina.map((r) => ({
        ...r,
        origemAlterada:
          r.hashConfiguracao !== hash(base.ap.calculoNota) ||
          r.hashVersao !== hash(base.versao) ||
          Boolean(
            r.origem?.submissoes?.some((x) => {
              const atual = atuais.get(x.alunoId);
              return (
                !atual ||
                atual.hashResposta !== x.hashResposta ||
                atual.hashDestinatario !== x.hashDestinatario
              );
            }),
          ),
      })),
      proximoCursor: lote.length > 20 ? lote[19].id : null,
    };
  }
}
