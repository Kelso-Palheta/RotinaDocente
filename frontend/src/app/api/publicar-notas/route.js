import { registrarEventoServidor } from '@/infraestrutura/consumo/telemetriaServidor';
import { NextResponse } from 'next/server';
import { resolverLoginsAlunos } from '@/utils/diario/loginAluno';
import { getAuth } from 'firebase-admin/auth';
import { getAdminApp } from '@/lib/firebase-admin';
import { projetarBimestresAluno } from '@/dominio/diario/notasIndividuais';
import { caminhoNotasPrivadas } from '@/dominio/diario/notasPublicadas';
import { criarRegistroAcessoServidor } from '@/infraestrutura/alunos/registroServidor';
import { lerCorpoJsonLimitado } from '@/infraestrutura/formularios/acessoServidor';

const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'dashboard-gestao-notas';
const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

async function firestorePatch(path, fields, token, mask = []) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const query = new URLSearchParams();
  mask.forEach(field => query.append('updateMask.fieldPaths', field));
  const res = await fetch(`${FIRESTORE_BASE}/${path}${mask.length ? `?${query}` : ''}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Firestore ${res.status}: ${err.slice(0, 200)}`);
  }
  registrarEventoServidor({ modulo: 'diario', gravacoes: 1 });
  return res.json();
}

function toFirestoreValue(v) {
  if (v === null || v === undefined) return { nullValue: 'NULL_VALUE' };
  if (typeof v === 'number') return { doubleValue: v };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) {
    return { arrayValue: { values: v.map(toFirestoreValue) } };
  }
  if (typeof v === 'object') {
    const fields = {};
    for (const [k, val] of Object.entries(v)) {
      if (val !== undefined) fields[k] = toFirestoreValue(val);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(v) };
}

export async function POST(request) {
  try {
    // Extrai o token de autenticação do header
    const authHeader = request.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!token) {
      return NextResponse.json({ error: 'Acesso não autorizado. Token de autenticação ausente.' }, { status: 401 });
    }

    let uid;
    try {
      const identidade = await getAuth(getAdminApp()).verifyIdToken(token, true);
      uid = identidade.uid;
      if (typeof uid !== 'string' || !uid || /[\/\\\x00-\x1f]/.test(uid)) throw new Error();
    } catch {
      return NextResponse.json({ error: 'Sessão inválida ou expirada.' }, { status: 401 });
    }

    const body = await lerCorpoJsonLimitado(request, 5 * 1024 * 1024);
    const { userId, turmas, periodo = 'ano', alvos = null } = body;
    if (userId !== uid) return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });
    if (body.modo !== undefined) {
      if (body.modo !== 'alteradas') return NextResponse.json({ error: 'Modo de publicação inválido.' }, { status: 400 });
      const { criarPublicacaoServidor } = await import('@/infraestrutura/diario/publicacaoServidor');
      const data = await criarPublicacaoServidor().publicar(uid, body);
      return NextResponse.json(data, { headers: { 'Cache-Control': 'private, no-store' } });
    }
    if (periodo !== 'ano' && ![1, 2, 3, 4].includes(Number(periodo))) return NextResponse.json({ error: 'Período inválido.' }, { status: 400 });
    if (alvos !== null && (!Array.isArray(alvos) || alvos.some(a => !a?.turmaId || !a?.alunoId))) return NextResponse.json({ error: 'Alvos inválidos.' }, { status: 400 });

    if (!userId || typeof userId !== 'string' || !Array.isArray(turmas) || turmas.length === 0) {
      return NextResponse.json({ error: 'Dados inválidos ou incompletos.' }, { status: 400 });
    }

    // Monta a lista plana de todos os alunos a serem publicados,
    // já com a resolução de homônimos por turma (RN-45)
    const studentTasks = [];
    for (const turma of turmas) {
      const resolvidos = resolverLoginsAlunos(turma.alunos || []);
      for (const resolvido of resolvidos) {
        if (!alvos || alvos.some(a => a.turmaId === turma.id && a.alunoId === resolvido.aluno.id)) {
          studentTasks.push({ aluno: resolvido.aluno, turma, homonimo: resolvido.homonimo });
        }
      }
    }

    let total = 0;
    let erros = 0;
    let semData = 0;
    const alunosSemData = [];
    const errosDetails = [];
    const resultados = [];

    const publishSingleStudent = async ({ aluno, turma }) => {
      if (!aluno.dataNascimento) {
        return { status: 'semData', aluno: { nome: aluno.nome, turma: turma.nome } };
      }

      try {
        const acesso = await criarRegistroAcessoServidor().registrar(uid, { turmaId: turma.id, alunoId: aluno.id, modulo: 'diario' });
        const now = new Date().toISOString();

        const caminhoNotas = caminhoNotasPrivadas(userId, turma.id, aluno.id);
        const notaFields = toFirestoreValue({
          nome: acesso.nome,
          bimestres: projetarBimestresAluno(periodo === 'ano' ? turma.bimestres || {} : { [periodo]: turma.bimestres?.[periodo] || { atividades: [], notas: {} } }, aluno.id),
          recuperacao: periodo === 'ano' ? turma.recuperacao?.[aluno.id] || {} : (() => {
            const campo = Number(periodo) <= 2 ? 'rec1' : 'rec2';
            const valor = turma.recuperacao?.[aluno.id]?.[campo];
            return { [campo]: valor ?? null };
          })(),
          atualizadoEm: now,
          ...(periodo === 'ano' ? { publicacaoCompleta: true } : {}),
        }).mapValue.fields;

        await firestorePatch(caminhoNotas, notaFields, token, periodo === 'ano' ? [] : [
            'nome', 'atualizadoEm', `bimestres.\`${periodo}\``, `recuperacao.${Number(periodo) <= 2 ? 'rec1' : 'rec2'}`,
          ]);

        return { status: 'ok' };
      } catch (e) {
        const error = [400, 404, 409].includes(e.status) ? 'Confira o aluno, a turma e o acesso no Diário salvo.' : 'Não foi possível publicar. Tente novamente.';
        return { status: 'error', error, nome: aluno.nome };
      }
    };

    // Processa os alunos em lotes concorrentes (chunks de 15 simultâneos)
    const BATCH_SIZE = 15;
    for (let i = 0; i < studentTasks.length; i += BATCH_SIZE) {
      const batch = studentTasks.slice(i, i + BATCH_SIZE);
      const results = await Promise.all(batch.map(publishSingleStudent));

      for (const [index, res] of results.entries()) {
        const task = batch[index];
        resultados.push({ turmaId: task.turma.id, alunoId: task.aluno.id, nome: task.aluno.nome, status: res.status, ...(res.error ? { error: res.error } : {}) });
        if (res.status === 'ok') {
          total++;
        } else if (res.status === 'semData') {
          semData++;
          alunosSemData.push(res.aluno);
        } else if (res.status === 'error') {
          erros++;
          errosDetails.push(res.error);
        }
      }
    }

    return NextResponse.json({ total, erros, errosDetails, semData, alunosSemData, resultados });
  } catch (e) {
    const status = [400, 403, 409, 413, 422].includes(e?.status) ? e.status : 500;
    return NextResponse.json({ error: status === 500 ? 'Não foi possível publicar. Tente novamente.' : e.message }, { status, headers: { 'Cache-Control': 'private, no-store' } });
  }
}
