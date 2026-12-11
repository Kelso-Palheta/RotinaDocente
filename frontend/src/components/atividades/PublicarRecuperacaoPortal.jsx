'use client';
import { useEffect, useRef, useState } from 'react';
import { fmt } from '@/utils/diario/calculos';

export function PublicarRecuperacaoPortal(props) {
  return <PublicacaoDoConjunto key={`${props.user?.uid}:${props.conjuntoId}`} {...props} />;
}

function PublicacaoDoConjunto({ user, conjuntoId, aguardarSalvamento }) {
  const [previa, setPrevia] = useState(null);
  const [selecionados, setSelecionados] = useState([]);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const [resultado, setResultado] = useState(null);
  const vivo = useRef(true), trava = useRef(false);
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; }; }, []);
  const executar = async acao => {
    if (trava.current) return;
    trava.current = true; setOcupado(true); setErro('');
    try {
      if (acao === 'previa') { setPrevia(null); setResultado(null); await aguardarSalvamento?.(); }
      if (!vivo.current) return;
      const token = await user.getIdToken();
      if (!vivo.current) return;
      const body = { acao, conjuntoId, ...(acao === 'publicar' ? { hash: previa.hash, selecionados } : {}) };
      const response = await fetch('/api/recuperacao/publicacao', {
        method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      if (!vivo.current) return;
      const data = await response.json();
      if (!vivo.current) return;
      if (!response.ok) throw Object.assign(new Error(data.error || 'Não foi possível conferir a publicação.'), { status: response.status });
      if (acao === 'previa') {
        setPrevia(data); setSelecionados(data.alunos.filter(a => a.status === 'alterada').map(a => a.alunoId));
      } else { setResultado(data); setPrevia(null); }
    } catch (error) {
      if (vivo.current) { setErro(error.message); if (error.status === 409) setPrevia(null); }
    } finally {
      trava.current = false;
      if (vivo.current) setOcupado(false);
    }
  };
  const valor = nota => nota == null ? '—' : typeof nota === 'number' && Number.isFinite(nota) ? fmt(nota) : 'Inválida: confira';
  return <section aria-label="Publicação da recuperação no Portal" className="border-t border-[#e2d9f7] pt-4 space-y-3 text-sm text-[#25104a]">
    <p>Lançar salva a recuperação no Diário. Para o aluno ver a nota e o novo total no Portal, confira e confirme a publicação abaixo.</p>
    <button type="button" disabled={ocupado} onClick={() => executar('previa')} className="px-4 py-2 rounded-xl border border-[#6315d9] font-semibold disabled:opacity-50">Conferir e publicar recuperação</button>
    {erro && <p role="alert">{erro}</p>}
    {resultado && <p role="status">{resultado.publicados} recuperação(ões) publicada(s) · {resultado.semAlteracao} sem alteração. O aluno pode atualizar o boletim no Portal.</p>}
    {previa && <div className="border border-[#e2d9f7] rounded-xl p-3 space-y-3">
      <h3 className="font-bold">Prévia — somente recuperação</h3>
      <p>Turma {previa.turmaNome} · {previa.semestre}º semestre · {previa.anoLetivo}</p>
      <p className="text-xs">Serão atualizadas somente as recuperações dos alunos selecionados. Os bimestres e o outro semestre publicados serão preservados.</p>
      <div className="overflow-auto"><table className="w-full text-xs text-left"><thead><tr><th>Publicar</th><th>Aluno</th><th>Nota no Diário</th><th>Nota no Portal</th><th>Situação</th></tr></thead><tbody>
        {previa.alunos.map(aluno => <tr key={aluno.alunoId} className="border-t border-[#e2d9f7]">
          <td className="py-2"><input type="checkbox" aria-label={`Publicar recuperação de ${aluno.nome}`} disabled={ocupado || aluno.status !== 'alterada'} checked={selecionados.includes(aluno.alunoId)} onChange={() => setSelecionados(ids => ids.includes(aluno.alunoId) ? ids.filter(id => id !== aluno.alunoId) : [...ids, aluno.alunoId])} /></td>
          <td>{aluno.nome}</td><td>{valor(aluno.nota)}</td><td>{valor(aluno.publicada)}</td><td>{aluno.status === 'pendente' ? 'Sem nota lançada' : aluno.status === 'sem_alteracao' ? 'Já publicada · sem alteração' : 'Alteração para publicar'}</td>
        </tr>)}
      </tbody></table></div>
      <div className="flex flex-wrap gap-2"><button type="button" disabled={ocupado} onClick={() => setPrevia(null)} className="border rounded-lg px-3 py-2">Cancelar prévia</button><button type="button" disabled={ocupado || !selecionados.length} onClick={() => executar('publicar')} className="rounded-lg px-3 py-2 bg-[#6315d9] text-white disabled:opacity-50">Confirmar publicação da recuperação</button></div>
    </div>}
    {ocupado && <p role="status">{previa ? 'Publicando recuperação…' : 'Conferindo recuperação…'}</p>}
  </section>;
}
