import { gerarLoginKey, resolverLoginsAlunos, resolverLoginUnico } from '@/utils/diario/loginAluno';
import { chavesLegadasDoAluno } from '@/dominio/alunos/candidatosLegados';

const falha = (status, message) => Object.assign(new Error(message), { status });
const idValido = id => typeof id === 'string' && id.length > 0 && id.length <= 128 && !/[\/\\\x00-\x1f]/.test(id);

/** Registro compartilhado: só opera após comprovar contexto no Diário privado. */
export class RegistroAcessoAlunoService {
  constructor(store, { agora = () => new Date().toISOString() } = {}) {
    this.store = store;
    this.agora = agora;
  }

  async diario(tx, uid) {
    let diario = await tx.get(`professores/${uid}/turmas/data`);
    if (!diario) diario = await tx.get(`users/${uid}/turmas/data`);
    if (!diario) diario = await tx.get(`professores/${uid}`);
    if (!Array.isArray(diario?.turmas)) throw falha(404, 'Diário não encontrado. Salve o Diário antes de publicar.');
    return diario;
  }

  async contexto(tx, uid, { turmaId, alunoId }) {
    if (![uid, turmaId, alunoId].every(idValido)) throw falha(400, 'Contexto de acesso inválido.');
    const diario = await this.diario(tx, uid);
    const turmas = diario.turmas.filter(t => t.id === turmaId);
    const alunos = turmas[0]?.alunos?.filter(a => a.id === alunoId) || [];
    if (turmas.length !== 1 || alunos.length !== 1) throw falha(404, 'Aluno ou turma não encontrados no seu Diário.');
    const turma = turmas[0], aluno = alunos[0];
    if (!aluno.nome || !aluno.dataNascimento) throw falha(409, 'Complete o nome e nascimento do aluno no Diário.');
    const candidato = resolverLoginsAlunos(turma.alunos).find(r => r.aluno.id === alunoId);
    if (!candidato?.login) throw falha(409, 'Acesso do aluno inválido. Confira o Diário.');
    return { turma, aluno, homonimo: candidato.homonimo };
  }

  async executar(uid, dados, registrar) {
    // UID é verificado pelo transporte; rejeitar formato inválido antes de I/O.
    if (!idValido(uid)) throw falha(400, 'Contexto de acesso inválido.');
    return this.store.transaction(async tx => {
      const { turma, aluno, homonimo } = await this.contexto(tx, uid, dados);
      const bases = new Map();
      const resolucao = await resolverLoginUnico(aluno.nome, aluno.dataNascimento, async login => {
        const key = await gerarLoginKey(login);
        const base = await tx.get(`alunoLogin/${key}`);
        bases.set(key, base);
        return base;
      }, { homonimo });
      if (resolucao.conflito || !resolucao.login) throw falha(409, 'Conflito de acesso. Confira os homônimos no Diário.');
      const loginKey = await gerarLoginKey(resolucao.login);
      const base = bases.get(loginKey);
      if (base?.login && base.login.trim().toLowerCase() !== resolucao.login.toLowerCase()) throw falha(409, 'Cadastro de acesso inconsistente. Confira o Diário.');
      const login = base?.login || resolucao.login;
      if (dados.loginKey && dados.loginKey !== loginKey) throw falha(409, 'O acesso mudou. Confira e associe novamente a redação.');
      const resposta = { login, loginKey, nome: aluno.nome };
      if (!registrar) return resposta;
      if (dados.modulo && !['diario', 'redacao'].includes(dados.modulo)) throw falha(400, 'Módulo inválido.');
      const path = `alunoLogin/${loginKey}/vinculos/${uid}`;
      const vinculo = await tx.get(path);
      const perfil = await tx.get(`professores/${uid}`);
      if ((dados.preservarContexto || dados.modulo === 'redacao') && vinculo && (vinculo.professorUid !== uid || vinculo.turmaId !== turma.id || vinculo.alunoId !== aluno.id)) {
        throw falha(409, 'O vínculo possui outro contexto. Confira a associação no Diário.');
      }
      // Todas as leituras precedem as escritas; o store reexecuta em conflito.
      if (!base) tx.set(`alunoLogin/${loginKey}`, { nome: aluno.nome, login });
      tx.set(path, {
        ...vinculo,
        professorUid: uid,
        turmaId: turma.id,
        turmaNome: turma.nome || turma.id,
        alunoId: aluno.id,
        modulo: vinculo?.modulo || dados.modulo || 'diario',
        nomeProfessor: perfil?.nome || 'Professor',
        atualizadoEm: this.agora(),
      });
      tx.set(`professores/${uid}/acessosAluno/${loginKey}`, { professorUid: uid, turmaId: turma.id, alunoId: aluno.id });
      return resposta;
    });
  }

  resolver(uid, dados) { return this.executar(uid, dados, false); }
  registrar(uid, dados) { return this.executar(uid, dados, true); }

  async listar(uid, { turmaId }) {
    if (![uid, turmaId].every(idValido)) throw falha(400, 'Contexto de acesso inválido.');
    return this.store.transaction(async tx => {
      const diario = await this.diario(tx, uid);
      const turma = diario.turmas.find(t => t.id === turmaId);
      if (!turma) throw falha(404, 'Turma não encontrada no seu Diário.');
      const caminhos = new Set();
      let cursor;
      do {
        const resultado = await this.store.listarVinculos(uid, { turmaId, cursor });
        const pagina = Array.isArray(resultado) ? { vinculos: resultado } : resultado;
        for (const item of pagina.vinculos) caminhos.add(item.path);
        if (pagina.proximoCursor && pagina.proximoCursor === cursor) throw falha(503, 'Paginação inválida.');
        cursor = pagina.proximoCursor;
      } while (cursor);
      for (const aluno of turma.alunos || []) for (const key of await chavesLegadasDoAluno(aluno)) caminhos.add(`alunoLogin/${key}/vinculos/${uid}`);
      const logins = [];
      const normalizar = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/\s+/g, ' ');
      for (const path of caminhos) {
        const partes = path.split('/');
        if (partes.length !== 4 || partes[0] !== 'alunoLogin' || partes[2] !== 'vinculos' || partes[3] !== uid) continue;
        const data = await tx.get(path);
        if (!data || data.professorUid !== uid || data.turmaId !== turmaId) continue;
        const alunoPorId = data.alunoId ? turma.alunos?.find(a => a.id === data.alunoId) : null;
        if (data.alunoId && !alunoPorId) continue;
        const base = await tx.get(`alunoLogin/${partes[1]}`);
        if (!base?.login) continue;
        const candidatos = alunoPorId ? [alunoPorId] : turma.alunos?.filter(a => normalizar(a.nome) === normalizar(base.nome)) || [];
        if (candidatos.length !== 1) continue;
        const aluno = candidatos[0];
        if (normalizar(base.nome) === normalizar(aluno.nome)) logins.push({ alunoId: aluno.id, turmaId, nome: aluno.nome, login: base.login });
      }
      return { logins };
    });
  }

  async limpar(uid, { loginKeys = [], cursor } = {}) {
    if (!idValido(uid)) throw falha(400, 'Contexto de acesso inválido.');
    if (!Array.isArray(loginKeys) || loginKeys.length > 200 || loginKeys.some(k => typeof k !== 'string' || !/^[a-f0-9]{64}$/.test(k))) throw falha(400, 'Candidatos de acesso inválidos.');
    if (cursor !== undefined && (typeof cursor !== 'string' || !/^[a-f0-9]{64}$/.test(cursor))) throw falha(400, 'Cursor inválido.');
    return this.store.transaction(async tx => {
      const diario = await this.diario(tx, uid);
      const ativos = new Set(diario.turmas.flatMap(t => (t.alunos || []).map(a => JSON.stringify([t.id, a.id]))));
      const resultado = await this.store.listarVinculos(uid, { cursor });
      const pagina = Array.isArray(resultado) ? { vinculos: resultado } : resultado;
      const orfaos = [];
      const caminhos = new Set([...pagina.vinculos.map(item => item.path), ...loginKeys.map(key => `alunoLogin/${key}/vinculos/${uid}`)]);
      for (const path of caminhos) {
        const partes = path.split('/');
        if (partes.length !== 4 || partes[0] !== 'alunoLogin' || partes[2] !== 'vinculos' || partes[3] !== uid) continue;
        // Releitura transacional impede apagar vínculo reassociado após a consulta.
        const atual = await tx.get(path);
        if (atual?.professorUid !== uid || !atual.turmaId) continue;
        const turma = diario.turmas.find(t => t.id === atual.turmaId);
        if (!turma || (atual.alunoId && !ativos.has(JSON.stringify([atual.turmaId, atual.alunoId])))) { orfaos.push(path); continue; }
        if (!atual.alunoId && loginKeys.includes(partes[1]) && turma.alunos?.every(a => a.nome && a.dataNascimento)) {
          const chaves = (await Promise.all(turma.alunos.map(chavesLegadasDoAluno))).flat();
          if (chaves.includes(partes[1])) continue;
          const base = await tx.get(`alunoLogin/${partes[1]}`);
          const normalizar = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
          if (base?.nome && !turma.alunos.some(a => normalizar(a.nome) === normalizar(base.nome))) orfaos.push(path);
        }
      }
      const lote = orfaos.slice(0, 200);
      for (const path of lote) {
        tx.delete(path);
        tx.delete(`professores/${uid}/acessosAluno/${path.split('/')[1]}`);
      }
      // Repetir a mesma página enquanto sobram exclusões; só então avançar cursor.
      const proximo = orfaos.length > lote.length ? cursor : pagina.proximoCursor;
      return { removidos: lote.length, ...(orfaos.length > lote.length || pagina.proximoCursor ? { continuar: true, ...(proximo ? { cursor: proximo } : {}) } : {}) };
    });
  }
}
