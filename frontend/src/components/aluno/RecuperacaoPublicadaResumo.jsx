import { calcSemestre, fmt } from '@/utils/diario/calculos';

/** Usa exclusivamente o snapshot publicado, com a fórmula comum do Diário. */
export function RecuperacaoPublicadaResumo({ numero, notas, recuperacao }) {
  const publicada = typeof recuperacao === 'number' && Number.isFinite(recuperacao)
    && recuperacao >= 0 && recuperacao <= 10;
  if (!publicada) return <p className="mt-3 text-xs text-[#5b4b86]">Sem nota de recuperação publicada.</p>;

  const [primeira, segunda] = notas;
  const completo = primeira != null && segunda != null;
  const antes = calcSemestre(primeira, segunda, null);
  const depois = calcSemestre(primeira, segunda, recuperacao);
  const indice = depois.substituted === 'first' ? 0 : 1;
  const bimestre = (numero - 1) * 2 + indice + 1;

  return (
    <div className="mt-3 border-t border-[#d7c8f3] pt-3 space-y-1 text-xs text-[#25104a]">
      <p className="font-bold">Recuperação publicada: {fmt(recuperacao)} / 10,00</p>
      {completo ? <>
        <p className="font-semibold tabular-nums">Total do semestre: {fmt(antes.total)} → {fmt(depois.total)}</p>
        <p>{depois.substituted
          ? `No cálculo do semestre, ${bimestre}º bimestre: ${fmt(notas[indice])} → ${fmt(recuperacao)}. A nota original do bimestre permanece registrada.`
          : 'A recuperação não melhorou a menor nota; o total do semestre foi mantido.'}</p>
      </> : <p>O efeito da recuperação aguarda as notas dos dois bimestres.</p>}
    </div>
  );
}
