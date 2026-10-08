import { AULA_STATUS, MESES } from "../constants";
import { formatDateBR } from "./date";

// exporta o relatório do studio (objeto de utils/relatorioStudio.js:getRelatorioStudio)
// como planilha Excel (.xlsx) formatada: aba "Resumo" com destaques e seções, e abas com
// as listas (planos terminando, reposições) como tabelas do Excel com filtro. Só formata
// — não lê o db nem calcula nada, então continua igual quando os dados vierem do backend.
//
// A biblioteca (ExcelJS) é carregada só no clique (import dinâmico), pra não pesar no
// carregamento do sistema.

// cores do sistema (theme.js), no formato ARGB que o Excel usa
const COR = {
  destaque: "FF23A9A3",
  destaqueClaro: "FFE3F4F3",
  texto: "FF111111",
  textoSuave: "FF666666",
  borda: "FFE5E1D5",
  fundo: "FFF6F4EF",
  branco: "FFFFFFFF",
};
const MOEDA = '"R$" #,##0.00';
const PORCENTO = "0%";
const COLUNAS = 6;

const argb = (hex) => `FF${hex.replace("#", "").toUpperCase()}`;
const nomeMes = (m) => `${MESES[m.mes - 1]}/${m.ano}`;
// data ISO -> Date em UTC (o Excel grava datas sem fuso; sem isso o dia pode "voltar um")
const dataExcel = (iso) => {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d));
};
const bordaFina = { bottom: { style: "thin", color: { argb: COR.borda } } };
const preencher = (cor) => ({ type: "pattern", pattern: "solid", fgColor: { argb: cor } });

// ---------------------------------------------------------------- aba Resumo

// escreve uma seção (título + cabeçalho + linhas + total) a partir da linha atual e
// devolve a próxima linha livre. `formatos[i]` é o numFmt da coluna i (ou null).
function secao(ws, linha, { titulo, cabecalho, linhas, total, formatos = [], estiloLinha }) {
  const tituloCel = ws.getCell(linha, 1);
  tituloCel.value = titulo;
  tituloCel.font = { bold: true, size: 12, color: { argb: COR.destaque } };
  ws.getRow(linha).height = 22;
  linha++;

  const cab = ws.getRow(linha);
  cabecalho.forEach((texto, i) => {
    const c = cab.getCell(i + 1);
    c.value = texto;
    c.font = { bold: true, color: { argb: COR.branco }, size: 10 };
    c.fill = preencher(COR.destaque);
    c.alignment = { vertical: "middle", horizontal: i === 0 ? "left" : "right", indent: i === 0 ? 1 : 0 };
  });
  cab.height = 20;
  linha++;

  const inicioDados = linha;
  linhas.forEach((valores, idx) => {
    const r = ws.getRow(linha);
    valores.forEach((v, i) => {
      const c = r.getCell(i + 1);
      c.value = v;
      c.border = bordaFina;
      c.alignment = { vertical: "middle", horizontal: i === 0 ? "left" : "right", indent: i === 0 ? 1 : 0 };
      if (formatos[i]) c.numFmt = formatos[i];
      if (idx % 2 === 1) c.fill = preencher(COR.fundo);
    });
    estiloLinha?.(r, idx);
    linha++;
  });
  const fimDados = linha - 1;

  if (total) {
    const r = ws.getRow(linha);
    total.forEach((v, i) => {
      const c = r.getCell(i + 1);
      c.value = v;
      c.font = { bold: true };
      c.border = { top: { style: "thin", color: { argb: COR.texto } } };
      c.alignment = { horizontal: i === 0 ? "left" : "right", indent: i === 0 ? 1 : 0 };
      if (formatos[i]) c.numFmt = formatos[i];
    });
    linha++;
  }
  return { proxima: linha + 1, inicioDados, fimDados };
}

// barra dentro da célula (formatação condicional) pra comparar quantidades de relance
function barras(ws, coluna, inicio, fim) {
  if (fim < inicio) return;
  ws.addConditionalFormatting({
    ref: `${coluna}${inicio}:${coluna}${fim}`,
    rules: [{ type: "dataBar", minLength: 0, maxLength: 100, gradient: false, cfvo: [{ type: "num", value: 0 }, { type: "max" }], color: { argb: COR.destaque } }],
  });
}

function abaResumo(wb, rel) {
  const ws = wb.addWorksheet("Resumo", {
    views: [{ showGridLines: false }],
    pageSetup: { paperSize: 9, orientation: "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  ws.columns = [{ width: 34 }, { width: 17 }, { width: 17 }, { width: 17 }, { width: 14 }, { width: 14 }];

  // título
  ws.mergeCells(1, 1, 1, COLUNAS);
  const titulo = ws.getCell(1, 1);
  titulo.value = `Relatório do studio · ${rel.studio}`;
  titulo.font = { bold: true, size: 16, color: { argb: COR.branco } };
  titulo.fill = preencher(COR.destaque);
  titulo.alignment = { vertical: "middle", indent: 1 };
  ws.getRow(1).height = 34;

  ws.mergeCells(2, 1, 2, COLUNAS);
  const sub = ws.getCell(2, 1);
  sub.value = `Período: ${formatDateBR(rel.periodo.inicio)} a ${formatDateBR(rel.periodo.fim)} · gerado em ${formatDateBR(rel.geradoEm)}`;
  sub.font = { italic: true, color: { argb: COR.textoSuave } };
  sub.alignment = { indent: 1 };

  // destaques: rótulo / valor / detalhe, um por coluna
  const t = rel.totalMensalidades;
  const destaques = [
    { rotulo: "RECEBIDO", valor: t.recebido, formato: MOEDA, detalhe: `${t.pagamentosFeitos} pagamento(s) feito(s)` },
    { rotulo: "FALTA ENTRAR", valor: t.pendente, formato: MOEDA, detalhe: `${t.pagamentosPendentes} pendente(s)` },
    { rotulo: "PREVISTO", valor: t.previsto, formato: MOEDA, detalhe: `${t.previsto > 0 ? Math.round((t.recebido / t.previsto) * 100) : 0}% recebido` },
    { rotulo: "ALUNOS ATIVOS", valor: rel.alunos.ativos, formato: "0", detalhe: `${rel.alunos.novosNoPeriodo} nova(s) matrícula(s)` },
  ];
  destaques.forEach((d, i) => {
    const col = i + 1;
    const rotulo = ws.getCell(4, col);
    rotulo.value = d.rotulo;
    rotulo.font = { bold: true, size: 9, color: { argb: COR.textoSuave } };
    const valor = ws.getCell(5, col);
    valor.value = d.valor;
    valor.numFmt = d.formato;
    valor.font = { bold: true, size: 15, color: { argb: COR.texto } };
    const detalhe = ws.getCell(6, col);
    detalhe.value = d.detalhe;
    detalhe.font = { size: 9, color: { argb: COR.textoSuave } };
    [rotulo, valor, detalhe].forEach((c) => {
      c.fill = preencher(COR.destaqueClaro);
      c.alignment = { horizontal: "left", indent: 1, vertical: "middle" };
    });
    rotulo.border = { top: { style: "medium", color: { argb: COR.destaque } } };
  });
  ws.getRow(5).height = 24;

  let linha = 8;

  // mensalidades
  const mens = secao(ws, linha, {
    titulo: "Mensalidades",
    cabecalho: ["Mês", "Previsto", "Recebido", "Pendente", "Pagos", "Pendentes"],
    linhas: rel.mensalidades.map((m) => [nomeMes(m), m.previsto, m.recebido, m.pendente, m.pagamentosFeitos, m.pagamentosPendentes]),
    total: ["Total", t.previsto, t.recebido, t.pendente, t.pagamentosFeitos, t.pagamentosPendentes],
    formatos: [null, MOEDA, MOEDA, MOEDA, "0", "0"],
  });
  linha = mens.proxima;
  const notaMens = ws.getCell(linha - 1, 1);
  notaMens.value = "As mensalidades são registradas por mês: entram todos os meses que o período toca.";
  notaMens.font = { italic: true, size: 9, color: { argb: COR.textoSuave } };
  linha++;

  // aulas por status — a célula do status leva a mesma cor do sistema
  const totalAulas = rel.aulas.total || 0;
  const aulas = secao(ws, linha, {
    titulo: "Aulas no período",
    cabecalho: ["Status", "Quantidade", "% do total"],
    linhas: rel.aulas.porStatus.map((s) => [s.label, s.total, totalAulas > 0 ? s.total / totalAulas : 0]),
    total: ["Total", totalAulas, totalAulas > 0 ? 1 : 0],
    formatos: [null, "0", PORCENTO],
    estiloLinha: (r, idx) => {
      const status = AULA_STATUS.find((s) => s.label === rel.aulas.porStatus[idx].label);
      if (!status) return;
      const c = r.getCell(1);
      c.fill = preencher(argb(status.bg));
      c.font = { bold: true, color: { argb: argb(status.color) } };
    },
  });
  barras(ws, "B", aulas.inicioDados, aulas.fimDados);
  linha = aulas.proxima;
  const taxa = ws.getRow(linha - 1);
  taxa.getCell(1).value = "Taxa de presença";
  taxa.getCell(1).font = { bold: true };
  taxa.getCell(2).value = rel.aulas.taxaPresenca ?? "—";
  taxa.getCell(2).numFmt = PORCENTO;
  taxa.getCell(2).font = { bold: true, color: { argb: COR.destaque } };
  taxa.getCell(2).alignment = { horizontal: "right" };
  taxa.getCell(3).value = "presenças ÷ (presenças + faltas + desmarques de última hora)";
  taxa.getCell(3).font = { italic: true, size: 9, color: { argb: COR.textoSuave } };
  linha++;

  // salários
  const totalSalarios = rel.salarios.reduce((acc, s) => acc + s.valor, 0);
  const totalAulasDadas = rel.salarios.reduce((acc, s) => acc + s.aulasDadas, 0);
  const sal = secao(ws, linha, {
    titulo: "Salário das fisioterapeutas",
    cabecalho: ["Fisioterapeuta", "Aulas dadas", "Valor por aula", "Salário"],
    linhas: rel.salarios.map((s) => [s.nome, s.aulasDadas, s.valorAula, s.valor]),
    total: ["Total", totalAulasDadas, null, totalSalarios],
    formatos: [null, "0", MOEDA, MOEDA],
  });
  barras(ws, "B", sal.inicioDados, sal.fimDados);
  linha = sal.proxima;

  // alunos
  const alu = secao(ws, linha, {
    titulo: "Alunos",
    cabecalho: ["Indicador", "Quantidade"],
    linhas: [
      ["Ativos (hoje)", rel.alunos.ativos],
      ["Inativos (hoje)", rel.alunos.inativos],
      ["Novas matrículas no período", rel.alunos.novosNoPeriodo],
      ...rel.alunos.porFisio.map((f) => [`Ativos — ${f.label}`, f.total]),
    ],
    formatos: [null, "0"],
  });
  // barras só nas linhas "por fisioterapeuta" (as 3 primeiras são totais gerais)
  barras(ws, "B", alu.inicioDados + 3, alu.fimDados);
  linha = alu.proxima;

  const planos = ws.getRow(linha);
  planos.getCell(1).value = "Planos iniciados no período";
  planos.getCell(2).value = rel.planos.iniciados;
  ws.getRow(linha + 1).getCell(1).value = "Planos terminando no período";
  ws.getRow(linha + 1).getCell(2).value = rel.planos.terminando.length;
  ws.getRow(linha + 2).getCell(1).value = "Alunos com reposições pendentes (hoje)";
  ws.getRow(linha + 2).getCell(2).value = rel.reposicoes.length;
  [linha, linha + 1, linha + 2].forEach((l) => {
    ws.getRow(l).getCell(1).font = { bold: true };
    ws.getRow(l).getCell(2).alignment = { horizontal: "right" };
  });
  const veja = ws.getCell(linha + 3, 1);
  veja.value = "Listas completas nas abas \"Planos terminando\" e \"Reposições\".";
  veja.font = { italic: true, size: 9, color: { argb: COR.textoSuave } };
}

// ---------------------------------------------------------------- abas mês a mês

const letra = (col) => String.fromCharCode(64 + col); // 1 -> "A" (as abas têm < 26 colunas)

// aba com uma linha por mês do período e uma linha de total no fim. Cada coluna é
// { nome, largura, valor(mes) | formula(linha), formato, entrada }: `formula` vira fórmula
// do Excel (recalcula sozinha quando alguém edita a planilha) com `valor` como resultado
// já calculado; `entrada: true` marca a coluna como "para preencher" (fundo amarelo).
// Linha de total: SOMA de cada coluna, ou `totalFormula(linhaTotal, primeira, ultima)`.
function abaMensal(wb, nome, { titulo, nota, meses, colunas, barrasNaColuna }) {
  const ws = wb.addWorksheet(nome, { views: [{ showGridLines: false, state: "frozen", ySplit: 4 }] });
  ws.columns = colunas.map((c) => ({ width: c.largura }));

  const t = ws.getCell(1, 1);
  t.value = titulo;
  t.font = { bold: true, size: 14, color: { argb: COR.destaque } };
  const n = ws.getCell(2, 1);
  n.value = nota;
  n.font = { italic: true, size: 9, color: { argb: COR.textoSuave } };

  const LINHA_CAB = 4;
  const cab = ws.getRow(LINHA_CAB);
  colunas.forEach((c, i) => {
    const cel = cab.getCell(i + 1);
    cel.value = c.nome;
    cel.font = { bold: true, color: { argb: c.entrada ? COR.texto : COR.branco }, size: 10 };
    cel.fill = preencher(c.entrada ? "FFFFE8A3" : COR.destaque);
    cel.alignment = { vertical: "middle", horizontal: i === 0 ? "left" : "right", indent: i === 0 ? 1 : 0, wrapText: true };
  });
  cab.height = 30;

  const primeira = LINHA_CAB + 1;
  meses.forEach((m, idx) => {
    const l = primeira + idx;
    colunas.forEach((c, i) => {
      const cel = ws.getCell(l, i + 1);
      const valor = c.valor ? c.valor(m) : null;
      cel.value = c.formula ? { formula: c.formula(l), result: valor ?? 0 } : valor;
      if (c.formato) cel.numFmt = c.formato;
      cel.border = bordaFina;
      cel.alignment = { vertical: "middle", horizontal: i === 0 ? "left" : "right", indent: i === 0 ? 1 : 0 };
      if (c.entrada) cel.fill = preencher("FFFFF6D6");
      else if (idx % 2 === 1) cel.fill = preencher(COR.fundo);
    });
  });
  const ultima = primeira + meses.length - 1;

  const lt = ultima + 1;
  colunas.forEach((c, i) => {
    const cel = ws.getCell(lt, i + 1);
    if (i === 0) {
      cel.value = "Total";
    } else {
      const resultado = meses.reduce((acc, m) => acc + (Number(c.valor?.(m)) || 0), 0);
      const formula = c.totalFormula ? c.totalFormula(lt, primeira, ultima) : `SUM(${letra(i + 1)}${primeira}:${letra(i + 1)}${ultima})`;
      cel.value = { formula, result: c.totalResultado ?? resultado };
    }
    if (c.formato) cel.numFmt = c.formato;
    cel.font = { bold: true };
    cel.fill = preencher(COR.destaqueClaro);
    cel.border = { top: { style: "thin", color: { argb: COR.texto } } };
    cel.alignment = { horizontal: i === 0 ? "left" : "right", indent: i === 0 ? 1 : 0 };
  });

  if (barrasNaColuna) barras(ws, barrasNaColuna, primeira, ultima);
  return ws;
}

function abaEntradas(wb, rel) {
  const t = rel.totalMensalidades;
  abaMensal(wb, "Entradas", {
    titulo: "Entradas por mês",
    nota: "Mensalidades dos planos ativos em cada mês. Recebido = pagamentos marcados como Pago em Mensalidades.",
    meses: rel.mensalidades,
    colunas: [
      { nome: "Mês", largura: 20, valor: nomeMes },
      { nome: "Recebido", largura: 16, valor: (m) => m.recebido, formato: MOEDA },
      { nome: "Pendente", largura: 16, valor: (m) => m.pendente, formato: MOEDA },
      { nome: "Previsto", largura: 16, valor: (m) => m.previsto, formato: MOEDA, formula: (l) => `B${l}+C${l}` },
      {
        nome: "% recebido", largura: 13, formato: PORCENTO,
        valor: (m) => (m.previsto > 0 ? m.recebido / m.previsto : 0),
        formula: (l) => `IF(D${l}>0,B${l}/D${l},0)`,
        totalFormula: (lt) => `IF(D${lt}>0,B${lt}/D${lt},0)`,
        totalResultado: t.previsto > 0 ? t.recebido / t.previsto : 0,
      },
    ],
    barrasNaColuna: "B",
  });
}

function abaGastos(wb, rel) {
  const fisios = rel.salarios;
  const colOutros = 2 + fisios.length; // coluna "Outros gastos"
  const colunas = [
    { nome: "Mês", largura: 20, valor: nomeMes },
    ...fisios.map((f, i) => ({
      nome: `Salário ${f.nome}`, largura: 17, formato: MOEDA,
      valor: (m) => m.porFisio[i]?.valor ?? 0,
    })),
    // ainda não existe cadastro de despesas no sistema: coluna em branco pra preencher
    { nome: "Outros gastos (preencher)", largura: 19, formato: MOEDA, entrada: true, valor: (m) => m.outros },
    {
      nome: "Total do mês", largura: 17, formato: MOEDA,
      valor: (m) => m.salarios + (m.outros || 0),
      formula: (l) => `SUM(B${l}:${letra(colOutros)}${l})`,
    },
  ];
  abaMensal(wb, "Gastos", {
    titulo: "Gastos por mês",
    nota: "Salários = aulas com Presença no período × valor por aula. Preencha \"Outros gastos\" (aluguel, contas, materiais...) e o total se atualiza sozinho.",
    meses: rel.gastosMensais,
    colunas,
    barrasNaColuna: letra(colunas.length),
  });
}

// ---------------------------------------------------------------- abas de lista

// aba com uma lista como Tabela do Excel (cabeçalho colorido, linhas zebradas, filtro e
// ordenação prontos). Lista vazia vira uma frase, já que o Excel não aceita tabela sem linha.
function abaLista(wb, nome, { titulo, colunas, linhas, larguras, vazio, barrasNaColuna }) {
  const ws = wb.addWorksheet(nome, { views: [{ showGridLines: false, state: "frozen", ySplit: 3 }] });
  ws.columns = larguras.map((width) => ({ width }));
  const t = ws.getCell(1, 1);
  t.value = titulo;
  t.font = { bold: true, size: 14, color: { argb: COR.destaque } };

  if (linhas.length === 0) {
    ws.getCell(3, 1).value = vazio;
    ws.getCell(3, 1).font = { italic: true, color: { argb: COR.textoSuave } };
    return;
  }
  ws.addTable({
    name: nome.replace(/\W/g, ""),
    ref: "A3",
    headerRow: true,
    style: { theme: "TableStyleMedium2", showRowStripes: true },
    columns: colunas.map((c) => ({ name: c.nome, filterButton: true })),
    rows: linhas,
  });
  colunas.forEach((c, i) => {
    if (!c.formato) return;
    for (let l = 4; l < 4 + linhas.length; l++) ws.getCell(l, i + 1).numFmt = c.formato;
  });
  if (barrasNaColuna) barras(ws, barrasNaColuna, 4, 3 + linhas.length);
}

// ---------------------------------------------------------------- exportar

export async function exportarRelatorioPlanilha(rel) {
  const modulo = await import("exceljs");
  const ExcelJS = modulo.default ?? modulo;
  const wb = new ExcelJS.Workbook();
  wb.creator = rel.studio;
  wb.created = new Date();
  // recalcula as fórmulas ao abrir (o arquivo não guarda resultados iguais a zero)
  wb.calcProperties = { fullCalcOnLoad: true };

  abaResumo(wb, rel);
  abaEntradas(wb, rel);
  abaGastos(wb, rel);
  abaLista(wb, "Planos terminando", {
    titulo: `Planos terminando entre ${formatDateBR(rel.periodo.inicio)} e ${formatDateBR(rel.periodo.fim)}`,
    colunas: [{ nome: "Aluno" }, { nome: "Fim do plano", formato: "dd/mm/yyyy" }, { nome: "Mensalidade", formato: MOEDA }],
    linhas: rel.planos.terminando.map((p) => [p.aluno, dataExcel(p.dataFim), p.valorMensal]),
    larguras: [36, 16, 16],
    vazio: "Nenhum plano termina neste período.",
  });
  abaLista(wb, "Reposições", {
    titulo: "Alunos com mais de uma reposição pendente (hoje)",
    colunas: [{ nome: "Aluno" }, { nome: "Reposições pendentes", formato: "0" }, { nome: "Fim do plano", formato: "dd/mm/yyyy" }],
    linhas: rel.reposicoes.map((r) => [r.aluno, r.pendentes, r.planoDataFim ? dataExcel(r.planoDataFim) : null]),
    larguras: [36, 22, 16],
    vazio: "Nenhum aluno com mais de uma reposição pendente.",
    barrasNaColuna: "B",
  });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `relatorio-studio_${rel.periodo.inicio}_a_${rel.periodo.fim}.xlsx`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
