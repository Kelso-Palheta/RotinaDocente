"use client";

import { useState, useRef, useEffect } from 'react';
import { imageToBase64 } from '@/utils/atividades/storageUtils';
import { RichTextEditor } from '@/components/ui/RichTextEditor';
import { cleanPdfText } from '@/utils/atividades/textUtils';
import { sugerirRubrica, gerarQuestoesComIA } from '@/utils/atividades/correcaoIA';
import PainelRevisaoArquivoIA from '@/components/ai/PainelRevisaoArquivoIA';
import { useRevisaoArquivoOCR } from '@/hooks/ai/useRevisaoArquivoOCR';

const EXTENSOES_ATIVIDADE = [
  'pdf',
  'docx',
  'doc',
  'txt',
  'jpg',
  'jpeg',
  'png',
  'webp',
];

const dataValida = valor => {
  const match = String(valor).match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::\d{2}(?:\.\d{1,3})?)?)?$/);
  if (!match) return false;
  const data = new Date(valor);
  if (!Number.isFinite(data.getTime())) return false;
  const partes = match[4] ? [data.getFullYear(), data.getMonth()+1, data.getDate(), data.getHours(), data.getMinutes()] : [data.getUTCFullYear(), data.getUTCMonth()+1, data.getUTCDate()];
  return partes.every((n,i) => n === Number(match[i+1]));
};
const BIMESTRES = [1, 2, 3, 4];
const genId = () => `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
const genAtvId = () => `atv_${genId()}`;
const genQId = () => `q_${genId()}`;

const novaQuestao = (tipo = 'discursiva') => ({
  id: genQId(),
  tipo,
  enunciado: '',
  notaMaxima: 2,
  rubrica: '',
  alternativas: [{ id: 'A', texto: '' }, { id: 'B', texto: '' }, { id: 'C', texto: '' }, { id: 'D', texto: '' }, { id: 'E', texto: '' }],
  gabarito: 'A',
  imagensLocais: []
});

function QuestaoEditor({ questao, index, total, onChange, onRemove, materialTexto }) {
  const update = (field, value) => onChange({ ...questao, [field]: value });
  const [sugerindo, setSugerindo] = useState(false);

  const handleSugerirRubrica = async () => {
    if (!questao.enunciado.trim()) {
      alert('Preencha o enunciado da questão antes de sugerir a rubrica.');
      return;
    }
    setSugerindo(true);
    try {
      const rubrica = await sugerirRubrica(questao, materialTexto || '');
      update('rubrica', rubrica);
    } catch (err) {
      alert('Erro ao gerar rubrica: ' + err.message);
    } finally {
      setSugerindo(false);
    }
  };

  const handleEnunciadoPaste = (e) => {
    const plain = e.clipboardData?.getData('text/plain');
    if (!plain) return;
    e.preventDefault();
    const cleaned = cleanPdfText(plain);
    const { selectionStart: start, selectionEnd: end } = e.target;
    update('enunciado', questao.enunciado.slice(0, start) + cleaned + questao.enunciado.slice(end));
    requestAnimationFrame(() => {
      e.target.setSelectionRange(start + cleaned.length, start + cleaned.length);
    });
  };

  const updateAlternativa = (altId, texto) => {
    onChange({ ...questao, alternativas: questao.alternativas.map(a => a.id === altId ? { ...a, texto } : a) });
  };

  const handleImageAdd = (e) => {
    const files = Array.from(e.target.files || []);
    const novas = files.map(file => ({ file, preview: URL.createObjectURL(file) }));
    onChange({ ...questao, imagensLocais: [...questao.imagensLocais, ...novas] });
    e.target.value = '';
  };

  const removeImagem = (i) => {
    onChange({ ...questao, imagensLocais: questao.imagensLocais.filter((_, idx) => idx !== i) });
  };

  const removeImagemSalva = (i) => {
    onChange({ ...questao, imagens: (questao.imagens || []).filter((_, idx) => idx !== i) });
  };

  return (
    <div className="border border-[#E2D9F7] rounded-xl p-4 mb-4 bg-white">
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <span className="w-6 h-6 rounded-full bg-[#6315D9] text-white text-xs font-bold flex items-center justify-center flex-shrink-0">{index + 1}</span>

        <div className="flex shrink-0 rounded-lg overflow-hidden border border-[#E2D9F7] text-xs font-semibold">
          {['discursiva', 'objetiva'].map(tipo => (
            <button
              key={tipo}
              type="button"
              onClick={() => update('tipo', tipo)}
              className={`px-3 py-1.5 capitalize transition-colors ${questao.tipo === tipo ? 'bg-[#6315D9] text-white' : 'bg-white text-[#6E5F94] hover:bg-[#F3EDFF]'}`}
            >
              {tipo}
            </button>
          ))}
        </div>

        <input
          type="number"
          value={questao.notaMaxima}
          onChange={(e) => update('notaMaxima', e.target.value === '' ? '' : Number(e.target.value))}
          min="0.25" max="10" step="0.25"
          title="Nota máxima desta questão"
          className="w-20 ml-auto bg-[#F3EDFF] border border-[#E2D9F7] rounded-lg px-2 py-1.5 text-xs text-[#25104A] text-center outline-none focus:ring-1 focus:ring-[#6315D9]/50"
          placeholder="pts"
        />
        <span className="text-xs text-slate-400">pts</span>

        {total > 1 && (
          <button type="button" onClick={onRemove} className="text-slate-400 hover:text-[#6315D9] transition-colors ml-1 text-lg leading-none">&times;</button>
        )}
      </div>

      <textarea
        value={questao.enunciado}
        onChange={(e) => update('enunciado', e.target.value)}
        onPaste={handleEnunciadoPaste}
        placeholder="Enunciado da questão..."
        rows={3}
        className="w-full bg-[#F3EDFF] border border-[#E2D9F7] rounded-xl px-3 py-2.5 text-sm text-[#25104A] placeholder-[#6E5F94] outline-none focus:bg-white focus:ring-1 focus:ring-[#6315D9]/50 transition-all resize-y mb-3"
      />

      <div className="mb-3">
        {((questao.imagens || []).length > 0 || questao.imagensLocais.length > 0) && (
          <div className="flex flex-wrap gap-2 mb-2">
            {(questao.imagens || []).map((img, i) => (
              <div key={`s-${i}`} className="relative group">
                <img src={img.base64 || img.url} alt="" className="h-20 w-auto rounded-lg border border-[#E2D9F7] object-cover" />
                <button
                  type="button"
                  onClick={() => removeImagemSalva(i)}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-[#6315D9] text-white rounded-full text-xs hidden group-hover:flex items-center justify-center leading-none"
                >&times;</button>
              </div>
            ))}
            {questao.imagensLocais.map((img, i) => (
              <div key={`n-${i}`} className="relative group">
                <img src={img.preview} alt="" className="h-20 w-auto rounded-lg border border-[#E2D9F7] object-cover opacity-75" />
                <button
                  type="button"
                  onClick={() => removeImagem(i)}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-[#6315D9] text-white rounded-full text-xs hidden group-hover:flex items-center justify-center leading-none"
                >&times;</button>
              </div>
            ))}
          </div>
        )}
        <label className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-[#6315D9] cursor-pointer transition-colors">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
          <span>Adicionar imagem</span>
          <input type="file" accept="image/*" multiple onChange={handleImageAdd} className="hidden" />
        </label>
      </div>

      {questao.tipo === 'discursiva' && (
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-[#6315D9]">
              Rubrica de correção <span className="text-slate-400 font-normal">(confidencial — só você e a IA verão)</span>
            </label>
            <button
              type="button"
              onClick={handleSugerirRubrica}
              disabled={sugerindo}
              className="flex items-center gap-1 px-2.5 py-1 bg-[#F3EDFF] hover:bg-[#E7DBFD] hover:text-[#5411B8] disabled:bg-[#F3EDFF] border border-[#E2D9F7] disabled:border-[#E2D9F7] rounded-lg text-[11px] font-semibold text-[#6315D9] disabled:text-slate-400 transition-all"
            >
              {sugerindo ? (
                <>
                  <svg className="animate-spin w-3 h-3" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                  Gerando...
                </>
              ) : (
                <>✦ Sugerir com IA</>
              )}
            </button>
          </div>
          <textarea
            value={questao.rubrica}
            onChange={(e) => update('rubrica', e.target.value)}
            placeholder="Critérios de correção, pontos por seção, o que esperar na resposta ideal... ou clique em &quot;Sugerir com IA&quot; acima."
            rows={3}
            className="w-full bg-[#F3EDFF] border border-[#E2D9F7] rounded-xl px-3 py-2.5 text-sm text-[#25104A] placeholder-[#6E5F94] outline-none focus:bg-white focus:ring-1 focus:ring-[#6315D9]/50 transition-all resize-y"
          />
        </div>
      )}

      {questao.tipo === 'objetiva' && (
        <div>
          <label className="block text-xs font-semibold text-[#25104A] mb-2">Alternativas</label>
          <div className="space-y-2">
            {questao.alternativas.map((alt) => (
              <div key={alt.id} className="flex items-center gap-2">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name={`gabarito-${questao.id}`}
                    checked={questao.gabarito === alt.id}
                    onChange={() => update('gabarito', alt.id)}
                    className="w-4 h-4 accent-[#6315D9]"
                  />
                  <span className="text-xs font-bold text-[#6315D9] w-4">{alt.id}</span>
                </label>
                <input
                  type="text"
                  value={alt.texto}
                  onChange={(e) => updateAlternativa(alt.id, e.target.value)}
                  placeholder={`Alternativa ${alt.id}`}
                  className="flex-1 bg-[#F3EDFF] border border-[#E2D9F7] rounded-lg px-3 py-1.5 text-sm text-[#25104A] placeholder-[#6E5F94] outline-none focus:bg-white focus:ring-1 focus:ring-[#6315D9]/50 transition-all"
                />
              </div>
            ))}
          </div>
          <p className="text-[10px] text-slate-400 mt-1.5">🔒 Selecione o gabarito (rádio) — não será exibido ao aluno</p>
        </div>
      )}
    </div>
  );
}

export const AtividadeForm = ({ turmas, onCreate, onUpdate, onClose, initialData, conteudoInicial = null, contextoInicial = {} }) => {
  const isEdit = !!initialData;
  const modoCopia = !isEdit && !!conteudoInicial;
  const baseConteudo = initialData || conteudoInicial || null;
  const recuperacao = (initialData?.finalidade || contextoInicial.finalidade) === 'recuperacao_semestral';
  const conjuntoId = initialData?.conjuntoRecuperacaoId || contextoInicial.conjuntoRecuperacaoId || null;
  const destinatariosIds = initialData?.destinatariosIds || contextoInicial.destinatariosIds || [];
  const anoLetivo = initialData?.anoLetivo || contextoInicial.anoLetivo || null;
  const conjuntoVersao = initialData?.conjuntoVersao ?? contextoInicial.conjuntoVersao ?? null;
  const pontosRestantes = Number.isFinite(Number(contextoInicial.pontosRestantes))
    ? Number(contextoInicial.pontosRestantes)
    : 10;
  const idEstavel = useRef(initialData?.id || genAtvId());
  const [titulo, setTitulo] = useState(baseConteudo?.titulo || '');
  const [bimestre, setBimestre] = useState(baseConteudo?.bimestre || contextoInicial.bimestre || 1);
  const [semestre, setSemestre] = useState(Number(baseConteudo?.semestre || contextoInicial.semestre || 1));
  const [turmaIds, setTurmaIds] = useState(baseConteudo?.turmaIds || baseConteudo?.turmas || (contextoInicial.turmaId ? [contextoInicial.turmaId] : []));
  const [dataEntrega, setDataEntrega] = useState(() => {
    let d = baseConteudo?.dataEntrega?.toDate?.() || (baseConteudo?.dataEntrega ? new Date(baseConteudo.dataEntrega) : null);
    if (modoCopia) d = contextoInicial.prazoInicial ? new Date(contextoInicial.prazoInicial) : null;
    if (!d && !modoCopia) { d = new Date(); d.setDate(d.getDate() + 7); d.setHours(23, 59, 0, 0); }
    if (!d || !Number.isFinite(d.getTime())) return '';
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });
  const prazoInicial = useRef(dataEntrega);
  const [questoes, setQuestoes] = useState(() =>
    baseConteudo?.questoes?.length > 0
      ? baseConteudo.questoes.map(q => ({ ...q, imagensLocais: [] }))
      : []
  );
  const [textosBase, setTextosBase] = useState(() => {
    if (baseConteudo?.textosBase?.length > 0) return baseConteudo.textosBase;
    if (baseConteudo?.textoBase?.trim()) return [{ id: genId(), html: baseConteudo.textoBase }];
    return [];
  });
  const addTextoBase    = () => setTextosBase(prev => [...prev, { id: genId(), html: '', aposQuestao: null }]);
  const removeTextoBase = (id) => setTextosBase(prev => prev.filter(t => t.id !== id));
  const updateTextoBase = (id, field, val) => setTextosBase(prev => prev.map(t => t.id === id ? { ...t, [field]: val } : t));
  const [materiais, setMateriais] = useState(() =>
    baseConteudo?.materiais?.length > 0
      ? baseConteudo.materiais
      : (baseConteudo?.materialApoio?.textoExtraido
        ? [{ id: genId(), tipo: 'pdf', nome: baseConteudo.materialApoio.nome || 'Material', textoExtraido: baseConteudo.materialApoio.textoExtraido }]
        : [])
  );
  const avisosCopia = modoCopia && Array.isArray(contextoInicial.avisosCopia) ? contextoInicial.avisosCopia : [];
  const [saving, setSaving] = useState(false);
  const [erro, setErro] = useState('');
  const assinatura = JSON.stringify([titulo, bimestre, semestre, conjuntoId, turmaIds, dataEntrega, questoes, textosBase, materiais]);
  const inicial = useRef(assinatura);
  useEffect(() => {
    const proteger = e => { if (assinatura !== inicial.current || saving) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', proteger);
    return () => window.removeEventListener('beforeunload', proteger);
  }, [assinatura, saving]);

  const materialTotal = materiais.map(m => m.textoExtraido || m.texto || '').filter(Boolean).join('\n\n');

  const notaTotalMaxima = questoes.reduce((sum, q) => sum + (Number(q.notaMaxima) || 0), 0);

  const [gerandoQuestoes, setGerandoQuestoes] = useState(false);
  const [gerarPopup, setGerarPopup] = useState(null);

  const revisaoOCR = useRevisaoArquivoOCR({
    finalidade: 'documento',
    chaveContexto: `${initialData?.id || 'nova'}`,
    permitirImagens: true,
    extensoesPermitidas: EXTENSOES_ATIVIDADE,
  });

  const materiaisExistentesRef = useRef(new Set());
  const versaoPorMaterialRef = useRef(new Map());
  const revisaoAtivaIdRef = useRef(null);

  const { limpar: limparRevisaoOCR } = revisaoOCR;
  useEffect(() => {
    revisaoAtivaIdRef.current = null;
  }, [initialData?.id]);

  useEffect(() => {
    const idsAtivos = new Set(materiais.map((m) => m.id));
    materiaisExistentesRef.current = idsAtivos;
    if (revisaoAtivaIdRef.current && !idsAtivos.has(revisaoAtivaIdRef.current)) {
      revisaoAtivaIdRef.current = null;
      limparRevisaoOCR();
    }
  }, [materiais, limparRevisaoOCR]);

  const toggleTurma = (id) => setTurmaIds(prev => prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]);

  const addMaterialTexto = () => setMateriais(prev => [...prev, { id: genId(), tipo: 'texto', nome: 'Texto colado', texto: '' }]);

  const lerMaterial = async (id, file) => {
    if (!file || !materiaisExistentesRef.current.has(id)) return;
    if (revisaoAtivaIdRef.current && revisaoAtivaIdRef.current !== id) {
      setMateriais(prev => prev.map(m => m.id === id ? { ...m, _extracting: false, _erro: '', _aguardandoRevisaoVisual: true } : m));
      return;
    }

    const versaoMaterial = (versaoPorMaterialRef.current.get(id) || 0) + 1;
    versaoPorMaterialRef.current.set(id, versaoMaterial);
    const continuaValido = () =>
      materiaisExistentesRef.current.has(id) &&
      versaoPorMaterialRef.current.get(id) === versaoMaterial;

    setMateriais(prev => prev.map(m => m.id === id ? { ...m, _extracting: true, _erro: '', _aguardandoRevisaoVisual: false } : m));
    try {
      const resultado = await revisaoOCR.prepararArquivo(file, {
        metadadosAlvo: { materialId: id, versaoMaterial },
      });
      if (!continuaValido() || resultado.cancelado) {
        if (continuaValido()) {
          setMateriais(prev => prev.map(m => m.id === id ? { ...m, _extracting: false } : m));
        }
        return;
      }

      if (resultado.tipoResultado === 'texto_local') {
        if (!resultado.textoLocal?.trim()) {
          throw new Error('Nenhum texto legível encontrado no arquivo.');
        }
        setMateriais(prev => prev.map(m => m.id === id ? { ...m, textoExtraido: resultado.textoLocal, _extracting: false, _erro: '', _aguardandoRevisaoVisual: false } : m));
        return;
      }

      revisaoAtivaIdRef.current = id;
      setMateriais(prev => prev.map(m => m.id === id ? { ...m, _extracting: false, _erro: '', _aguardandoRevisaoVisual: true } : m));
    } catch (error) {
      if (!continuaValido()) return;
      setMateriais(prev => prev.map(m => m.id === id ? { ...m, _extracting: false, _erro: error.message } : m));
      setErro('Erro ao extrair arquivo: ' + error.message);
    }
  };
  const addMaterialPDF = () => {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = '.pdf,.docx,.doc,.txt,.jpg,.jpeg,.png,.webp'; input.multiple = true;
    input.onchange = async e => {
      // Registra a fila inteira antes de ler: nenhuma página pode publicar enquanto há arquivo aguardando.
      const fila = Array.from(e.target.files || []).map(file => ({ id: genId(), file }));
      for (const { id } of fila) {
        materiaisExistentesRef.current.add(id);
      }
      setMateriais(prev => [...prev, ...fila.map(({id,file}) => ({ id, tipo: 'arquivo', nome: file.name, textoExtraido: '', _extracting: true, arquivoLocal: file, _aguardandoRevisaoVisual: false }))]);
      for (const {id,file} of fila) await lerMaterial(id,file);
    };
    input.click();
  };

  const updateMaterial = (id, field, val) => setMateriais(prev => prev.map(m => m.id === id ? { ...m, [field]: val } : m));
  const removeMaterial = (id) => {
    materiaisExistentesRef.current.delete(id);
    versaoPorMaterialRef.current.set(id, (versaoPorMaterialRef.current.get(id) || 0) + 1);
    if (revisaoAtivaIdRef.current === id || revisaoOCR.revisaoArquivo?.metadadosAlvo?.materialId === id) {
      revisaoAtivaIdRef.current = null;
      revisaoOCR.limpar();
    }
    setMateriais(prev => prev.filter(m => m.id !== id));
  };

  const abrirGerarPopup = (tipo) => {
    if (revisaoOCR.revisaoArquivo || materiais.some(m => m._extracting || m._erro || m._aguardandoRevisaoVisual)) { setErro('Conclua a revisão ou remova os arquivos com falha.'); return; }
    if (!materialTotal.trim()) {
      setErro('Adicione um PDF ou cole um texto no material de apoio antes de gerar.');
      return;
    }
    setGerarPopup({
      tipo,
      dificuldade: 'medio',
      incluirTextoApoio: tipo === 'objetiva',
      tema: '',
      pontuacao: ''
    });
  };

  const handleGerarQuestao = async () => {
    if (!gerarPopup) return;
    if (revisaoOCR.revisaoArquivo || materiais.some(m => m._extracting || m._erro || m._aguardandoRevisaoVisual)) { setErro('Conclua a revisão ou remova os arquivos com falha antes de gerar.'); return; }
    if (!materialTotal.trim()) {
      setErro('Adicione um PDF ou cole o material de apoio antes de gerar.');
      return;
    }
    if (!gerarPopup.pontuacao || isNaN(parseFloat(gerarPopup.pontuacao.replace(',', '.')))) {
      setErro('Informe uma pontuação válida para a questão (ex: 2.5).');
      return;
    }

    setGerandoQuestoes(true);
    const pontuacao = Number(gerarPopup.pontuacao.replace(',', '.'));
    if (!Number.isFinite(pontuacao) || pontuacao <= 0 || pontuacao > 10) { setGerandoQuestoes(false); setErro('Pontuação deve ser maior que zero e até 10.'); return; }
    const popupAtual = gerarPopup;
    setGerarPopup(null);
    setErro('');
    try {
      const geradas = await gerarQuestoesComIA({
        materialTexto: materialTotal,
        qtdQuestoes: 1,
        notaMaxima: pontuacao,
        incluirObjetivas: popupAtual.tipo === 'objetiva',
        dificuldade: popupAtual.dificuldade,
        incluirTextoApoio: popupAtual.incluirTextoApoio,
        tema: popupAtual.tema || ''
      });
      geradas.forEach(q => {
        addQuestao(q.tipo, {
          enunciado: q.enunciado,
          rubrica: q.rubrica,
          notaMaxima: pontuacao,
          alternativas: q.alternativas,
          gabarito: q.gabarito,
          textoApoio: q.textoApoio || ''
        });
      });
      if (popupAtual.incluirTextoApoio) {
        geradas.forEach(q => {
          if (q.textoApoio?.trim()) {
            // Se questoes.length == 0, null = Início da Atividade
            // Se questoes.length > 0, questoes.length - 1 = Após a última questão ANTES dessa nova
            setTextosBase(prev => [...prev, { 
              id: genId(), 
              html: q.textoApoio.trim(), 
              aposQuestao: questoes.length > 0 ? questoes.length - 1 : null 
            }]);
          }
        });
      }
    } catch (err) {
      setErro(err.message || 'Erro ao gerar questão com IA.');
    } finally {
      setGerandoQuestoes(false);
    }
  };

  const updateQuestao = (index, novaQ) => {
    setQuestoes(prev => prev.map((q, i) => i === index ? novaQ : q));
  };

  const addQuestao = (tipo, initialData) => setQuestoes(prev => [...prev, { ...novaQuestao(tipo), ...(initialData || {}) }]);

  const removeQuestao = (index) => setQuestoes(prev => prev.filter((_, i) => i !== index));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro('');

    if (!titulo.trim()) { setErro('Título obrigatório.'); return; }
    if (!dataValida(dataEntrega)) { setErro('Data de entrega inválida.'); return; }
    if (recuperacao) {
      if (!['1', '2'].includes(String(semestre))) { setErro('Selecione o semestre da recuperação.'); return; }
      if (turmaIds.length !== 1) { setErro('A recuperação pertence a uma única turma.'); return; }
      if (notaTotalMaxima <= 0) { setErro('A atividade precisa valer mais que zero pontos.'); return; }
      if (notaTotalMaxima > pontosRestantes + 0.0001) {
        setErro(`A recuperação vale 10 pontos no total. Restam ${pontosRestantes.toFixed(2).replace('.', ',')} para distribuir.`);
        return;
      }
    } else if (![1,2,3,4].includes(Number(bimestre))) { setErro('Selecione um bimestre válido.'); return; }
    if (turmaIds.length === 0) { setErro('Selecione ao menos uma turma.'); return; }
    if (revisaoOCR.revisaoArquivo || materiais.some(m => m._extracting || m._erro || m._aguardandoRevisaoVisual)) { setErro('Conclua a revisão ou remova os arquivos com falha antes de salvar.'); return; }
    if (!isEdit && questoes.length === 0) { setErro('Adicione ao menos uma questão.'); return; }

    for (let i = 0; i < questoes.length; i++) {
      const q = questoes[i];
      if (!q.enunciado.trim()) { setErro(`Questão ${i + 1}: enunciado obrigatório.`); return; }
      if (!Number.isFinite(Number(q.notaMaxima)) || Number(q.notaMaxima) <= 0 || Number(q.notaMaxima) > 10) { setErro(`Questão ${i + 1}: pontuação deve ser maior que zero e até 10.`); return; }
      if (q.tipo === 'objetiva') {
        if (!q.alternativas.some(a => a.id === q.gabarito && a.texto.trim())) { setErro(`Questão ${i + 1}: gabarito deve indicar uma alternativa preenchida.`); return; }
        const preenchidas = q.alternativas.filter(a => a.texto.trim()).length;
        if (preenchidas < 2) { setErro(`Questão ${i + 1}: preencha ao menos 2 alternativas.`); return; }
      }
    }

    setSaving(true);
    try {
      const atvId = idEstavel.current;

      const hasLocalImages = questoes.some(q => q.imagensLocais?.length > 0);
      let questoesFinais;
      if (hasLocalImages) {
        questoesFinais = await Promise.all(questoes.map(async (q) => {
          const imagens = [...(q.imagens || [])];
          if (q.imagensLocais?.length > 0) {
            for (const { file } of q.imagensLocais) {
              const base64 = await imageToBase64(file);
              imagens.push({ base64 });
            }
          }
          const { imagensLocais: _, ...questaoFinal } = q;
          return { ...questaoFinal, imagens };
        }));
      } else {
        questoesFinais = questoes.map(q => {
          const { imagensLocais: _, ...questaoFinal } = q;
          return { ...questaoFinal, imagens: q.imagens || [] };
        });
      }

      const materiaisFinais = materiais
        .map(({ _extracting, _erro, _aguardandoRevisaoVisual, arquivoLocal, ...m }) => m)
        .filter(m => (m.textoExtraido || m.texto || '').trim());

      const materialApoio = materiaisFinais.length > 0
        ? { nome: materiaisFinais[0].nome, textoExtraido: materiaisFinais.map(m => m.textoExtraido || m.texto || '').join('\n\n') }
        : null;

      const alunosPorTurma = {};
      for (const tid of turmaIds) {
        const turma = turmas.find(t => t.id === tid);
        if (turma) alunosPorTurma[tid] = (turma.alunos || []).filter(aluno => !recuperacao || destinatariosIds.includes(aluno.id));
      }

      const payload = {
        id: atvId,
        titulo: titulo.trim(),
        turmas: turmaIds,
        turmaIds,
        notaMaxima: Math.round(notaTotalMaxima * 100) / 100,
        dataEntrega: isEdit && dataEntrega === prazoInicial.current ? (initialData.dataEntrega?.toDate?.() || new Date(initialData.dataEntrega)) : new Date(dataEntrega),
        textosBase: textosBase.filter(t => t.html.trim() && t.html !== '<p></p>'),
        questoes: questoesFinais,
        materiais: materiaisFinais,
        materialApoio,
        alunosPorTurma,
        ...(recuperacao
          ? {
              finalidade: 'recuperacao_semestral',
              conjuntoRecuperacaoId: conjuntoId,
              conjuntoVersao,
              semestre: String(semestre),
              anoLetivo,
              destinatariosIds,
            }
          : { bimestre }),
      };

      if (isEdit && onUpdate) {
        await onUpdate(atvId, payload);
      } else if (!isEdit && onCreate) {
        await onCreate(payload);
      } else {
        throw new Error('Salvamento indisponível. Reabra a atividade.');
      }

      onClose?.();
    } catch (err) {
      setErro(err.message || 'Erro ao salvar atividade.');
    } finally {
      setSaving(false);
    }
  };
  const renderTextos = (aposIndex) => {
    const texts = textosBase.filter(t => t.aposQuestao === aposIndex);
    if (texts.length === 0) return null;
    return (
      <div className="space-y-3 mb-4 mt-2">
        {texts.map((t, idx) => (
          <div key={t.id} className="border border-[#E2D9F7] rounded-xl p-3 bg-white shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold text-[#6E5F94] uppercase tracking-wider">
                {texts.length > 1 ? `Texto ${idx + 1}` : 'Texto de apoio'}
              </span>
              <div className="flex items-center gap-2">
                <select
                  value={t.aposQuestao ?? ''}
                  onChange={(e) => updateTextoBase(t.id, 'aposQuestao', e.target.value === '' ? null : Number(e.target.value))}
                  className="text-[11px] bg-white border border-[#E2D9F7] rounded-lg px-2 py-1 text-[#25104A] outline-none focus:ring-1 focus:ring-[#6315D9]/50"
                >
                  <option value="">Antes de todas</option>
                  {questoes.map((_, qi) => (
                    <option key={qi} value={qi}>Antes da questão {qi + 2}</option>
                  ))}
                </select>
                <button type="button" onClick={() => removeTextoBase(t.id)}
                  className="text-xs text-slate-400 hover:text-[#6315D9] transition-colors">
                  Excluir
                </button>
              </div>
            </div>
            <RichTextEditor
              value={t.html}
              onChange={(html) => updateTextoBase(t.id, 'html', html)}
              placeholder="Cole aqui o texto base, trecho do livro ou contextualização..."
              rows={4}
            />
          </div>
        ))}
      </div>
    );
  };

  const pedirFechamento = () => {
    if (!saving && (assinatura === inicial.current || window.confirm('Descartar alterações não salvas desta atividade?'))) onClose?.();
  };
  const tecladoCopia = evento => {
    if (evento.key === 'Escape') {
      evento.preventDefault();
      pedirFechamento();
    } else if (evento.key === 'Tab') {
      const controles = [...evento.currentTarget.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [contenteditable="true"], [tabindex="0"]')];
      const primeiro = controles[0];
      const ultimo = controles.at(-1);
      if (primeiro && evento.shiftKey && document.activeElement === primeiro) {
        evento.preventDefault(); ultimo.focus();
      } else if (ultimo && !evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault(); primeiro.focus();
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm">
      <div role={modoCopia ? 'dialog' : undefined} aria-modal={modoCopia ? true : undefined} aria-label={modoCopia ? 'Copiar atividade de recuperação' : undefined} onKeyDown={modoCopia ? tecladoCopia : undefined} className="w-full max-w-2xl bg-white rounded-2xl shadow-lg border border-[#E2D9F7] max-h-[92vh] overflow-y-auto animate-card-in">
        <div className="sticky top-0 z-10 bg-white p-5 border-b border-[#E2D9F7] flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#25104A]">{isEdit ? 'Editar Atividade' : modoCopia ? 'Copiar Atividade de Recuperação' : recuperacao ? 'Nova Atividade de Recuperação' : 'Nova Atividade'}</h2>
          <button onClick={pedirFechamento} disabled={saving} className="text-slate-400 hover:text-[#25104A] text-2xl leading-none">&times;</button>
        </div>

        <form onSubmit={handleSubmit} data-diario-rascunho={assinatura !== inicial.current} data-diario-salvando={saving} className="p-5">
          <fieldset disabled={saving} className="space-y-5 min-w-0">
          {recuperacao && (
            <div role="status" className="bg-[#F3EDFF] border border-[#E2D9F7] rounded-xl p-3 text-xs text-[#25104A]">
              <p className="font-semibold">Recuperação do {semestre}º semestre · {turmas.find(t => t.id === turmaIds[0])?.nome || 'turma'}</p>
              <p className="mt-1">Vale 10 pontos no total. Esta atividade pode valer até <strong>{pontosRestantes.toFixed(2).replace('.', ',')}</strong> pontos. As notas são somadas, sem média.</p>
            </div>
          )}
          {modoCopia && Math.round(notaTotalMaxima * 100) === Math.round(pontosRestantes * 100) && (
            <p className="text-xs font-semibold text-[#25104A] bg-[#F3EDFF] border border-[#E2D9F7] rounded-xl p-3">Esta cópia fechará os 10 pontos e liberará o conjunto para os alunos destinatários.</p>
          )}
          {avisosCopia.length > 0 && (
            <div role="status" className="bg-[#F3EDFF] border border-[#E2D9F7] rounded-xl p-3 text-xs text-[#25104A]">
              <p className="font-semibold">Revise o conteúdo copiado antes de salvar</p>
              <ul className="list-disc pl-4 mt-1 space-y-0.5">
                {avisosCopia.map((aviso, indice) => (
                  <li key={`${aviso.codigo || 'aviso'}-${indice}`}>{aviso.mensagem}</li>
                ))}
              </ul>
              <p className="mt-1">Confira textos e imagens para o novo público. A cópia não anonimiza automaticamente nomes ou informações visíveis.</p>
            </div>
          )}
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#25104A] mb-1">Título *</label>
              <input type="text" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={120}
                placeholder="Ex: Redação — A Amazônia no Século XXI"
                className="w-full bg-[#F3EDFF] border border-[#E2D9F7] rounded-xl px-3 py-2.5 text-sm text-[#25104A] placeholder-[#6E5F94] outline-none focus:bg-white focus:ring-1 focus:ring-[#6315D9]/50 transition-all" />
            </div>

            <div className={modoCopia ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : 'grid grid-cols-2 gap-3'}>
              {!recuperacao && (
                <div>
                  <label htmlFor="atividade-bimestre" className="block text-xs font-semibold text-[#25104A] mb-1">Bimestre *</label>
                  <select id="atividade-bimestre" value={bimestre} onChange={e => setBimestre(Number(e.target.value))} className="w-full border rounded-lg p-2 text-sm">
                    {BIMESTRES.map(b => <option key={b} value={b}>{b}º bimestre</option>)}
                  </select>
                </div>
              )}
              {recuperacao && (
                <div>
                  <label htmlFor="atividade-semestre" className="block text-xs font-semibold text-[#25104A] mb-1">Semestre *</label>
                  <select id="atividade-semestre" value={semestre} disabled={modoCopia} onChange={e => setSemestre(Number(e.target.value))} className="w-full border rounded-lg p-2 text-sm disabled:bg-[#F3EDFF] disabled:text-[#5B4B86]">
                    <option value={1}>1º semestre</option>
                    <option value={2}>2º semestre</option>
                  </select>
                </div>
              )}
              <div>
                <label htmlFor="dataEntrega" className="block text-xs font-semibold text-[#25104A] mb-1">Data de entrega *</label>
                <input id="dataEntrega" type={modoCopia ? 'datetime-local' : 'text'} placeholder={modoCopia ? undefined : 'AAAA-MM-DDTHH:mm'} value={dataEntrega} onChange={(e) => setDataEntrega(e.target.value)}
                  className="w-full bg-[#F3EDFF] border border-[#E2D9F7] rounded-xl px-3 py-2.5 text-sm text-[#25104A] outline-none focus:bg-white focus:ring-1 focus:ring-[#6315D9]/50 transition-all" />
              </div>
            </div>

            {recuperacao ? (
              <div>
                <p className="block text-xs font-semibold text-[#25104A] mb-1">Turma e destinatários</p>
                <p className="text-sm text-[#25104A] bg-[#F3EDFF] border border-[#E2D9F7] rounded-xl px-3 py-2.5">
                  {turmas.find(t => t.id === turmaIds[0])?.nome || 'Turma não encontrada'} · {destinatariosIds.length} {destinatariosIds.length === 1 ? 'aluno' : 'alunos'} em recuperação
                </p>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-[#25104A] mb-1">Turmas *</label>
                <div className="bg-[#F3EDFF] border border-[#E2D9F7] rounded-xl p-2 max-h-28 overflow-y-auto space-y-0.5">
                  {turmas.length === 0 && <p className="text-xs text-slate-400 p-2">Nenhuma turma.</p>}
                  {turmas.map(t => (
                    <label key={t.id} className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-white cursor-pointer transition-colors">
                      <input type="checkbox" checked={turmaIds.includes(t.id)} onChange={() => toggleTurma(t.id)}
                        className="w-4 h-4 rounded accent-[#6315D9]" />
                      <span className="text-sm text-[#25104A]">{t.nome}</span>
                      <span className="text-xs text-slate-400">({t.alunos?.length || 0} alunos)</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="border border-dashed border-[#E2D9F7] rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-xs font-semibold text-[#25104A]">Material de apoio para a IA</p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  {materialTotal
                    ? `~${Math.round(materialTotal.length / 1000)}k caracteres disponíveis`
                    : 'Anexe PDF, Word ou imagem, ou cole textos — a IA usará como base para gerar questões'}
                </p>
              </div>
              <div className="flex gap-1.5">
                <button type="button" onClick={addMaterialTexto}
                  className="flex items-center gap-1 px-2.5 py-1.5 bg-[#F3EDFF] hover:bg-[#E2D9F7] border border-[#E2D9F7] rounded-lg text-xs text-slate-400 hover:text-[#25104A] transition-all">
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="12" y2="16"/></svg>
                  Colar texto
                </button>
                <button type="button" onClick={addMaterialPDF}
                  className="flex items-center gap-1 px-2.5 py-1.5 bg-[#F3EDFF] hover:bg-[#E2D9F7] border border-[#E2D9F7] rounded-lg text-xs text-slate-400 hover:text-[#25104A] transition-all">
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                  PDF / imagem
                </button>
              </div>
            </div>

            {materiais.length > 0 && (
              <div className="space-y-2">
                {materiais.map((mat, i) => (
                  <div key={mat.id} className="border border-[#E2D9F7] rounded-lg p-3 bg-white">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {mat._extracting ? (
                          <svg className="animate-spin w-4 h-4 text-[#6315D9]" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                        ) : (
                          <svg className="w-4 h-4 text-[#6315D9]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
                        )}
                        <span className="text-xs font-medium text-[#25104A]">{mat.nome}</span>
                        {(mat.textoExtraido || mat.texto) && !mat._extracting && (
                          <span className="text-[10px] text-slate-400">({Math.round((mat.textoExtraido || mat.texto || '').length / 1000)}k chars)</span>
                        )}
                      </div>
                      <button type="button" aria-label={`Remover material ${mat.nome}`} onClick={() => removeMaterial(mat.id)}
                        className="text-slate-400 hover:text-[#6315D9] text-xs transition-colors">&times;</button>
                    </div>
                    {mat._extracting && <p role="status" className="text-xs text-[#5411B8]">Preparando arquivo localmente. Aguarde antes de gerar ou salvar.</p>}
                    {mat._erro && <div role="alert" className="text-xs text-[#5411B8]">{mat._erro} <button type="button" onClick={() => lerMaterial(mat.id, mat.arquivoLocal)} className="underline" aria-label={`Tentar ler ${mat.nome} novamente`}>Tentar novamente</button></div>}
                    {mat._aguardandoRevisaoVisual && !mat._extracting && revisaoOCR.revisaoArquivo?.metadadosAlvo?.materialId !== mat.id && (
                      <div className="text-xs text-[#5411B8] flex items-center justify-between gap-2">
                        <span>Aguardando revisão visual antes do OCR.</span>
                        <button type="button" onClick={() => lerMaterial(mat.id, mat.arquivoLocal)} className="underline font-semibold">
                          Revisar imagem antes do OCR
                        </button>
                      </div>
                    )}
                    {revisaoOCR.propsPainel && revisaoOCR.revisaoArquivo?.metadadosAlvo?.materialId === mat.id && (
                      <div className="mt-2">
                        <PainelRevisaoArquivoIA
                          {...revisaoOCR.propsPainel}
                          onCancelar={() => {
                            revisaoAtivaIdRef.current = null;
                            revisaoOCR.limpar();
                          }}
                          onConfirmarOCR={() =>
                            revisaoOCR.confirmarOCR({
                              validarAlvoAtivo: ({ materialId, versaoMaterial }) =>
                                materiaisExistentesRef.current.has(materialId) &&
                                versaoPorMaterialRef.current.get(materialId) === versaoMaterial,
                              onConcluido: ({ textoFinal, metadadosAlvo }) => {
                                revisaoAtivaIdRef.current = null;
                                const targetId = metadadosAlvo?.materialId;
                                const targetVersao = metadadosAlvo?.versaoMaterial;
                                if (
                                  !targetId ||
                                  !materiaisExistentesRef.current.has(targetId) ||
                                  versaoPorMaterialRef.current.get(targetId) !== targetVersao
                                ) {
                                  return;
                                }
                                setMateriais(prev =>
                                  prev.map(m =>
                                    m.id === targetId
                                      ? { ...m, textoExtraido: textoFinal, _extracting: false, _erro: '', _aguardandoRevisaoVisual: false }
                                      : m
                                  )
                                );
                              },
                            })
                          }
                        />
                      </div>
                    )}
                    {mat.tipo === 'texto' && !mat._extracting && (
                      <textarea
                        value={mat.texto || ''}
                        onChange={(e) => updateMaterial(mat.id, 'texto', e.target.value)}
                        placeholder="Cole aqui o conteúdo do livro, artigo, ou qualquer texto de apoio..."
                        rows={4}
                        className="w-full bg-[#F3EDFF] border border-[#E2D9F7] rounded-lg px-3 py-2 text-xs text-[#25104A] placeholder-[#6E5F94] outline-none focus:ring-1 focus:ring-[#6315D9]/50 resize-y"
                      />
                    )}
                    {['pdf', 'arquivo'].includes(mat.tipo) && mat.textoExtraido && !mat._extracting && (
                      <textarea aria-label={`Texto extraído de ${mat.nome}`} value={mat.textoExtraido} onChange={(e) => updateMaterial(mat.id, 'textoExtraido', e.target.value)} rows={5} className="w-full text-xs text-[#4A3B7C] leading-relaxed bg-[#F3EDFF] rounded-lg p-2" />
                    )}
                  </div>
                ))}
              </div>
            )}

            {materiais.length === 0 && (
              <div className="flex gap-2">
                <button type="button" onClick={addMaterialTexto}
                  className="flex-1 py-3 border border-dashed border-[#E2D9F7] rounded-xl text-xs text-slate-400 hover:text-[#6315D9] hover:border-[#B9A6EF] transition-colors text-center">
                  Colar texto de apoio
                </button>
                <button type="button" onClick={addMaterialPDF}
                  className="flex-1 py-3 border border-dashed border-[#E2D9F7] rounded-xl text-xs text-slate-400 hover:text-[#6315D9] hover:border-[#B9A6EF] transition-colors text-center">
                  Carregar PDF / imagem
                </button>
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-xs font-semibold text-[#25104A]">Questões *</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Nota total: <span className="font-bold text-[#6315D9]">{notaTotalMaxima.toFixed(1).replace('.', ',')} pts</span></p>
              </div>
              <div className="flex gap-1.5 flex-wrap">
                <button type="button" onClick={() => abrirGerarPopup('discursiva')} disabled={gerandoQuestoes}
                  className="px-2.5 py-1.5 bg-[#F3EDFF] hover:bg-[#E7DBFD] disabled:bg-[#F3EDFF] border border-[#E2D9F7] disabled:border-[#E2D9F7] text-[#6315D9] disabled:text-slate-400 rounded-lg text-xs font-semibold transition-all flex items-center gap-1">
                  {gerandoQuestoes ? (
                    <><svg className="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg> Gerando...</>
                  ) : (
                    <><svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg> IA Discursiva</>
                  )}
                </button>
                <button type="button" onClick={() => abrirGerarPopup('objetiva')} disabled={gerandoQuestoes}
                  className="px-2.5 py-1.5 bg-[#F3EDFF] hover:bg-[#E7DBFD] disabled:bg-[#F3EDFF] border border-[#E2D9F7] disabled:border-[#E2D9F7] text-[#6315D9] disabled:text-slate-400 rounded-lg text-xs font-semibold transition-all flex items-center gap-1">
                  {gerandoQuestoes ? null : (
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                  )}
                  IA Objetiva
                </button>
                <span className="text-[#B9A6EF] mx-0.5 self-center">|</span>
                <button type="button" onClick={() => addQuestao('discursiva')}
                  className="px-2.5 py-1.5 bg-[#F3EDFF] hover:bg-[#E7DBFD] hover:text-[#5411B8] border border-[#E2D9F7] text-[#6315D9] rounded-lg text-xs font-semibold transition-all">
                  + Discursiva
                </button>
                <button type="button" onClick={() => addQuestao('objetiva')}
                  className="px-2.5 py-1.5 bg-[#F3EDFF] hover:bg-[#E7DBFD] border border-[#E2D9F7] text-[#6315D9] rounded-lg text-xs font-semibold transition-all">
                  + Objetiva
                </button>
              </div>

              {gerarPopup && (
                <div className="bg-[#F3EDFF] border border-[#E2D9F7] rounded-xl p-4 mt-2 animate-card-in">
                  <p className="text-xs font-semibold text-[#5411B8] mb-3">
                    Configurar geração — {gerarPopup.tipo === 'discursiva' ? 'Discursiva' : 'Objetiva'}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                    <div>
                      <label className="block text-[10px] font-semibold text-[#25104A] mb-1">Tema da questão</label>
                      <input
                        type="text"
                        value={gerarPopup.tema || ''}
                        onChange={(e) => setGerarPopup(p => ({ ...p, tema: e.target.value }))}
                        placeholder="Ex: Revolução Industrial..."
                        className="w-full bg-white border border-[#E2D9F7] rounded-lg px-3 py-2 text-xs text-[#25104A] placeholder-[#6E5F94] outline-none focus:ring-1 focus:ring-[#6315D9]/50"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-[#25104A] mb-1">Pontuação da questão *</label>
                      <input
                        type="number"
                        min="0.1"
                        step="0.1"
                        value={gerarPopup.pontuacao || ''}
                        onChange={(e) => setGerarPopup(p => ({ ...p, pontuacao: e.target.value }))}
                        placeholder="Ex: 2.5"
                        className="w-full bg-white border border-[#E2D9F7] rounded-lg px-3 py-2 text-xs text-[#25104A] placeholder-[#6E5F94] outline-none focus:ring-1 focus:ring-[#6315D9]/50"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                    <div>
                      <label className="block text-[10px] font-semibold text-[#25104A] mb-1">Dificuldade</label>
                      <div className="flex gap-1">
                        {[
                          { v: 'facil', l: 'Fácil' },
                          { v: 'medio', l: 'Médio' },
                          { v: 'dificil', l: 'Difícil' }
                        ].map(({ v, l }) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => setGerarPopup(p => ({ ...p, dificuldade: v }))}
                            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                              gerarPopup.dificuldade === v
                                ? 'bg-[#6315D9] text-white border-[#6315D9]'
                                : 'bg-white text-[#6E5F94] border-[#E2D9F7] hover:border-[#B9A6EF]'
                            }`}
                          >
                            {l}
                          </button>
                        ))}
                      </div>
                    </div>
                    {gerarPopup.tipo === 'discursiva' && (
                      <div className="flex items-end">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={gerarPopup.incluirTextoApoio}
                            onChange={(e) => setGerarPopup(p => ({ ...p, incluirTextoApoio: e.target.checked }))}
                            className="w-4 h-4 rounded accent-[#6315D9]"
                          />
                          <span className="text-xs text-[#25104A] font-medium">Incluir texto de apoio</span>
                        </label>
                      </div>
                    )}
                    {gerarPopup.tipo === 'objetiva' && (
                      <div className="flex items-end">
                        <p className="text-[10px] text-slate-400">Texto de apoio sempre incluso em objetivas</p>
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setGerarPopup(null)}
                      className="flex-1 py-2 bg-white border border-[#E2D9F7] rounded-lg text-xs text-[#6E5F94] font-medium transition-all hover:bg-[#F3EDFF]"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={handleGerarQuestao}
                      disabled={gerandoQuestoes}
                      className="flex-1 py-2 bg-[#6315D9] hover:bg-[#6315D9] disabled:bg-[#E2D9F7] text-white rounded-lg text-xs font-semibold transition-all"
                    >
                      Gerar Questão
                    </button>
                  </div>
                </div>
              )}
            </div>

            {questoes.length === 0 && (
              <div className="py-10 border-2 border-dashed border-[#E2D9F7] rounded-xl flex flex-col items-center justify-center gap-1">
                <p className="text-sm text-slate-400 font-medium">Nenhuma questão adicionada</p>
                <p className="text-xs text-[#B9A6EF]">Use os botões acima para criar questões</p>
              </div>
            )}
            {questoes.map((q, i) => (
              <div key={q.id} className="contents">
                {renderTextos(i === 0 ? null : i - 1)}
                <QuestaoEditor
                  questao={q}
                  index={i}
                  total={questoes.length}
                  onChange={(novaQ) => updateQuestao(i, novaQ)}
                  onRemove={() => removeQuestao(i)}
                  materialTexto={materialTotal}
                />
                {i === questoes.length - 1 && renderTextos(i)}
              </div>
            ))}

            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => { addTextoBase(); }}
                className="flex-1 py-3 border border-dashed border-[#E2D9F7] rounded-xl text-xs text-slate-400 hover:text-[#6315D9] hover:border-[#B9A6EF] transition-colors text-center">
                + Adicionar texto de apoio
              </button>
            </div>
          </div>

          {materialTotal.length > 4000 && <p role="status" className="text-xs text-[#25104A] bg-[#F3EDFF] p-3 rounded-xl">Material: {materialTotal.length} caracteres. A IA usa até 8.000 para gerar, 6.000 para corrigir e 4.000 para sugerir critérios. Revise os trechos iniciais usados.</p>}
          {erro && (
            <div className="p-3 bg-[#F3EDFF] border border-[#E7DBFD] rounded-xl">
              <p className="text-xs text-[#6315D9]">{erro}</p>
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={() => { if (!saving && (assinatura === inicial.current || window.confirm('Descartar alterações não salvas desta atividade?'))) onClose?.(); }} disabled={saving}
              className="flex-1 py-2.5 bg-[#F3EDFF] hover:bg-[#E2D9F7] border border-[#E2D9F7] rounded-xl text-sm text-[#6E5F94] font-medium transition-all">
              Cancelar
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 py-2.5 bg-[#6315D9] hover:bg-[#5411B8] disabled:bg-[#E2D9F7] disabled:text-slate-400 rounded-xl text-white text-sm font-semibold transition-all btn-3d-primary">
              {saving ? 'Salvando...' : isEdit ? 'Salvar Alterações' : modoCopia ? 'Criar cópia' : 'Criar Atividade'}
            </button>
          </div>
          </fieldset>
        </form>
      </div>
    </div>
  );
};

export default AtividadeForm;
