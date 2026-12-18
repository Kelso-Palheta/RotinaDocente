import { criarLinhasCaderneta } from './caderneta-dados';
import { ROTULOS_APROVACAO } from '@/dominio/diario/aprovacao';
import { fmt, titleCase } from "@/utils/diario/calculos";
export { generateRelatorioBimestrePDF, exportBimestreCSV } from './bimestre-export';

/**
 * Gera a Caderneta Escolar Oficial da Turma em PDF (formato Paisagem A4).
 */
export const generateCadernetaPDF = async (turma, professorNome = "Professor(a)") => {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF("landscape", "mm", "a4");

  const pageWidth = doc.internal.pageSize.getWidth(); // 297mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 210mm
  const margin = 12;
  const maxLineWidth = pageWidth - margin * 2;

  // ── CABEÇALHO OFICIAL NAVY ──
  // Medir e quebrar metadados com a mesma fonte/tamanho usados na impressão (helvetica normal 9).
  const agora = new Date();
  const nomeTurma = String(turma?.nome ?? "").toUpperCase();
  const listaAlunos = Array.isArray(turma?.alunos) ? turma.alunos : [];
  const camposMetadados = [
    `TURMA: ${nomeTurma}`,
    `TOTAL DE ALUNOS: ${listaAlunos.length}`,
    `PROFESSOR(A): ${professorNome}`,
    `EMISSÃO: ${agora.toLocaleDateString("pt-BR")} às ${agora.toLocaleTimeString("pt-BR", { hour: '2-digit', minute: '2-digit' })}`,
  ];

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const linhasMetadados = camposMetadados.flatMap((campo) =>
    doc.splitTextToSize(campo, maxLineWidth)
  );

  const inicioMetadadosY = 20;
  const passoMetadadosY = 4.2;
  const ultimoBaselineMetadadosY =
    inicioMetadadosY + Math.max(0, linhasMetadados.length - 1) * passoMetadadosY;
  const faixaY = ultimoBaselineMetadadosY + 4;
  const alturaFaixa = 1.5;
  const alturaCabecalho = faixaY + alturaFaixa;

  doc.setFillColor(37, 16, 74); // #25104a
  doc.rect(0, 0, pageWidth, alturaCabecalho, "F");

  // Faixa decorativa
  doc.setFillColor(99, 21, 217); // #6315d9
  doc.rect(0, faixaY, pageWidth, alturaFaixa, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text("Rotina Docente — Caderneta de Rendimento Escolar Anual", margin, 13);

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(213, 227, 220);
  linhasMetadados.forEach((linha, idx) => {
    doc.text(linha, margin, inicioMetadadosY + idx * passoMetadadosY);
  });

  let cursorY = alturaCabecalho + 6;

  // ── TABELA DE RENDIMENTO ──
  const cols = [
    { label: "Nº / NOME DO ESTUDANTE", w: 75, align: "left" },
    { label: "1º BIM", w: 14, align: "center" },
    { label: "2º BIM", w: 14, align: "center" },
    { label: "REC. 1º SEM", w: 24, align: "center" },
    { label: "1º SEM", w: 18, align: "center" },
    { label: "3º BIM", w: 14, align: "center" },
    { label: "4º BIM", w: 14, align: "center" },
    { label: "REC. 2º SEM", w: 24, align: "center" },
    { label: "2º SEM", w: 18, align: "center" },
    { label: "REC. FIN.", w: 14, align: "center" },
    { label: "TOT. ANUAL", w: 19, align: "center" },
    { label: "SITUAÇÃO", w: 25, align: "center" },
  ];

  const renderTableHeader = (y) => {
    doc.setFillColor(243, 247, 245);
    doc.rect(margin, y, maxLineWidth, 7, "F");
    doc.setDrawColor(213, 227, 220);
    doc.rect(margin, y, maxLineWidth, 7, "S");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(18, 60, 58);

    let curX = margin;
    cols.forEach(col => {
      if (col.align === "center") {
        doc.text(col.label, curX + col.w / 2, y + 4.8, { align: "center" });
      } else {
        doc.text(col.label, curX + 2, y + 4.8);
      }
      curX += col.w;
    });
  };

  renderTableHeader(cursorY);
  cursorY += 7;

  const dadosAlunos = criarLinhasCaderneta(turma);

  dadosAlunos.forEach((d, idx) => {
    const nomeCompleto = `${String(d.ordem).padStart(2, '0')}. ${titleCase(d.aluno?.nome ? String(d.aluno.nome) : '')}`;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    const linhasNome = doc.splitTextToSize(nomeCompleto, cols[0].w - 4);
    const passoLinha = 3.5;
    const alturaLinha = Math.max(12, 4.5 + (linhasNome.length - 1) * passoLinha + 4);

    if (cursorY + alturaLinha > pageHeight - 11) {
      doc.addPage();
      cursorY = 15;
      renderTableHeader(cursorY);
      cursorY += 7;
    }

    // Fundo zebrado
    if (idx % 2 === 1) {
      doc.setFillColor(243, 248, 245);
      doc.rect(margin, cursorY, maxLineWidth, alturaLinha, "F");
    }
    doc.setDrawColor(213, 227, 220);
    doc.line(margin, cursorY + alturaLinha, margin + maxLineWidth, cursorY + alturaLinha);

    let curX = margin;

    // Nome
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(18, 60, 58);
    linhasNome.forEach((linha, lIdx) => {
      doc.text(linha, curX + 2, cursorY + 4.5 + lIdx * passoLinha);
    });
    curX += cols[0].w;

    const statusMap = {
      good: { label: "APROVADO", color: [22, 101, 52] },
      warn: { label: "EM ANDAMENTO", color: [79, 107, 99] },
      bad: { label: "RECUPERAÇÃO", color: [153, 27, 27] }
    };
    const st = statusMap[d.statusFinal] || statusMap.warn;
    const celulas = [
      { valor: fmt(d.bimTotais[0]) },
      { valor: fmt(d.bimTotais[1]) },
      { valor: fmt(d.recuperacoes[0].nota), detalhe: d.recuperacoes[0].substituicao },
      { valor: fmt(d.S1.total), detalhe: ROTULOS_APROVACAO[d.S1.status], cor: statusMap[d.S1.status]?.color || [79, 107, 99] },
      { valor: fmt(d.bimTotais[2]) },
      { valor: fmt(d.bimTotais[3]) },
      { valor: fmt(d.recuperacoes[1].nota), detalhe: d.recuperacoes[1].substituicao },
      { valor: fmt(d.S2.total), detalhe: ROTULOS_APROVACAO[d.S2.status], cor: statusMap[d.S2.status]?.color || [79, 107, 99] },
      { valor: fmt(d.recFinal), cor: [79, 107, 99] },
      { valor: fmt(d.totalAnual) },
      { valor: st.label, cor: st.color }
    ];
    celulas.forEach((celula, i) => {
      const col = cols[i + 1];
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(...(celula.cor || [37, 16, 74]));
      doc.text(celula.valor, curX + col.w / 2, cursorY + 4.5, { align: "center" });
      if (celula.detalhe) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(5.5);
        const linhas = doc.splitTextToSize(celula.detalhe, col.w - 2);
        linhas.forEach((linha, n) => doc.text(linha, curX + col.w / 2, cursorY + 8.5 + n * 2.5, { align: "center" }));
      }
      curX += col.w;
    });

    cursorY += alturaLinha;
  });

  if (cursorY + 6 > pageHeight - 11) { doc.addPage(); cursorY = 15; }
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(79, 107, 99);
  doc.text("Recuperações: bimestre e nota original > nota utilizada. Os totais já incluem as substituições aplicáveis.", margin, cursorY + 5);
  cursorY += 6;

  // ── ASSINATURAS NO FINAL ──
  if (cursorY + 12 > pageHeight - 16) {
    doc.addPage();
    cursorY = 15;
  } else {
    cursorY += 12;
  }
  doc.setDrawColor(183, 211, 200);
  doc.line(margin + 20, cursorY, margin + 90, cursorY);
  doc.line(pageWidth - margin - 90, cursorY, pageWidth - margin - 20, cursorY);

  doc.setFontSize(7.5);
  doc.setTextColor(79, 107, 99);
  doc.text("Assinatura do(a) Professor(a) Regente", margin + 55, cursorY + 4, { align: "center" });
  doc.text("Assinatura da Coordenação / Direção", pageWidth - margin - 55, cursorY + 4, { align: "center" });

  doc.save(`caderneta_${turma.nome.replace(/\s+/g, "_")}_${new Date().toISOString().slice(0, 10)}.pdf`);
};

/**
 * Gera e dispara o download do arquivo CSV / Excel formatado com as notas da turma.
 */
export const montarCadernetaCSV = (turma) => {
  const dadosAlunos = criarLinhasCaderneta(turma);

  const cabecalho = [
    "Ordem",
    "Nome do Aluno",
    "1º Bimestre",
    "2º Bimestre",
    "1º Semestre",
    "3º Bimestre",
    "4º Bimestre",
    "2º Semestre",
    "Recuperacao Final",
    "Total Anual",
    "Situacao Final",
    "Situacao 1º Semestre",
    "Situacao 2º Semestre",
    "Recuperação 1º Semestre",
    "Nota substituída 1º Semestre",
    "Recuperação 2º Semestre",
    "Nota substituída 2º Semestre"
  ];

  const linhas = dadosAlunos.map(d => [
    d.ordem,
    `"${titleCase(d.aluno.nome)}"`,
    d.bimTotais[0] !== null ? fmt(d.bimTotais[0]) : "",
    d.bimTotais[1] !== null ? fmt(d.bimTotais[1]) : "",
    d.S1.total !== null ? fmt(d.S1.total) : "",
    d.bimTotais[2] !== null ? fmt(d.bimTotais[2]) : "",
    d.bimTotais[3] !== null ? fmt(d.bimTotais[3]) : "",
    d.S2.total !== null ? fmt(d.S2.total) : "",
    d.recFinal !== null ? fmt(d.recFinal) : "",
    d.totalAnual !== null ? fmt(d.totalAnual) : "",
    ROTULOS_APROVACAO[d.statusFinal].toUpperCase(),
    ROTULOS_APROVACAO[d.S1.status],
    ROTULOS_APROVACAO[d.S2.status],
    d.recuperacoes[0].nota !== null ? fmt(d.recuperacoes[0].nota) : "",
    d.recuperacoes[0].substituicao,
    d.recuperacoes[1].nota !== null ? fmt(d.recuperacoes[1].nota) : "",
    d.recuperacoes[1].substituicao
  ]);

  const csvContent = "\uFEFF" + [cabecalho.join(";"), ...linhas.map(e => e.join(";"))].join("\n");
  return csvContent;
};

export const exportCadernetaCSV = (turma) => {
  const csvContent = montarCadernetaCSV(turma);
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `notas_${turma.nome.replace(/\s+/g, "_")}_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
