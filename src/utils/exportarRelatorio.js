import { MESES } from "../constants";
import { formatDateBR } from "./date";
import { formatMoney } from "./format";

// exporta o relatório do studio (objeto de utils/relatorioStudio.js:getRelatorioStudio)
// em PDF (a planilha fica em exportarRelatorioPlanilha.js). Só formata — não lê o db nem calcula nada, então continua igual
// quando os dados passarem a vir do backend.

const nomeMes = (m) => `${MESES[m.mes - 1]}/${m.ano}`;
const formatPct = (v) => (v === null ? "—" : `${Math.round(v * 100)}%`);
const nomeArquivo = (rel, ext) => `relatorio-studio_${rel.periodo.inicio}_a_${rel.periodo.fim}.${ext}`;

// ---------------------------------------------------------------- PDF

// texto vindo dos dados (nomes de aluno etc.) entra escapado no HTML do relatório
function esc(valor) {
  return String(valor ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function tabela(cabecalho, linhas, rodape) {
  const tr = (cols, tag = "td") => `<tr>${cols.map((c, i) => `<${tag}${i > 0 ? ' class="num"' : ""}>${esc(c)}</${tag}>`).join("")}</tr>`;
  return `<table><thead>${tr(cabecalho, "th")}</thead><tbody>${linhas.map((l) => tr(l)).join("")}</tbody>${rodape ? `<tfoot>${tr(rodape)}</tfoot>` : ""}</table>`;
}

function htmlRelatorio(rel) {
  const t = rel.totalMensalidades;
  const pctRecebido = t.previsto > 0 ? Math.round((t.recebido / t.previsto) * 100) : 0;
  const destaque = (titulo, valor, detalhe) => `<div class="destaque"><div class="rotulo">${esc(titulo)}</div><div class="valor">${esc(valor)}</div><div class="detalhe">${esc(detalhe)}</div></div>`;

  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<title>${esc(nomeArquivo(rel, "pdf").replace(".pdf", ""))}</title>
<style>
  @page { size: A4; margin: 16mm 14mm; }
  * { box-sizing: border-box; }
  body { font-family: "Segoe UI", Roboto, Arial, sans-serif; color: #111; font-size: 11.5px; line-height: 1.4; margin: 0; }
  h1 { font-size: 19px; margin: 0; }
  h2 { font-size: 13px; margin: 20px 0 8px; padding-bottom: 4px; border-bottom: 1.5px solid #23a9a3; break-after: avoid; }
  .sub { color: #555; margin-top: 3px; }
  .destaques { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 14px; }
  .destaque { border: 1px solid #e5e1d5; border-radius: 8px; padding: 8px 10px; }
  .rotulo { font-size: 9.5px; font-weight: 700; color: #555; text-transform: uppercase; letter-spacing: .3px; }
  .valor { font-size: 15px; font-weight: 700; margin-top: 2px; }
  .detalhe { font-size: 10px; color: #555; margin-top: 2px; }
  table { width: 100%; border-collapse: collapse; break-inside: auto; }
  tr { break-inside: avoid; }
  th { text-align: left; font-size: 10px; color: #555; text-transform: uppercase; letter-spacing: .3px; border-bottom: 1px solid #ccc; padding: 5px 6px; }
  td { padding: 5px 6px; border-bottom: 1px solid #eee; }
  tfoot td { font-weight: 700; border-top: 1px solid #ccc; border-bottom: none; }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  .nota { color: #666; font-size: 10px; margin-top: 6px; }
  .vazio { color: #666; }
</style></head><body>
  <h1>Relatório do studio · ${esc(rel.studio)}</h1>
  <div class="sub">Período: ${esc(formatDateBR(rel.periodo.inicio))} a ${esc(formatDateBR(rel.periodo.fim))} · gerado em ${esc(formatDateBR(rel.geradoEm))}</div>

  <div class="destaques">
    ${destaque("Recebido", formatMoney(t.recebido), `${t.pagamentosFeitos} pagamento(s) feito(s)`)}
    ${destaque("Falta entrar", formatMoney(t.pendente), `${t.pagamentosPendentes} pagamento(s) pendente(s)`)}
    ${destaque("Previsto", formatMoney(t.previsto), `${pctRecebido}% já recebido`)}
    ${destaque("Alunos ativos", String(rel.alunos.ativos), `${rel.alunos.novosNoPeriodo} nova(s) matrícula(s) no período`)}
  </div>

  <h2>Mensalidades</h2>
  ${tabela(
    ["Mês", "Previsto", "Recebido", "Pendente", "Pagos", "Pendentes"],
    rel.mensalidades.map((m) => [nomeMes(m), formatMoney(m.previsto), formatMoney(m.recebido), formatMoney(m.pendente), m.pagamentosFeitos, m.pagamentosPendentes]),
    rel.mensalidades.length > 1 ? ["Total", formatMoney(t.previsto), formatMoney(t.recebido), formatMoney(t.pendente), t.pagamentosFeitos, t.pagamentosPendentes] : null,
  )}
  <div class="nota">As mensalidades são registradas por mês: entram todos os meses que o período toca.</div>

  <h2>Aulas no período</h2>
  ${tabela(["Status", "Quantidade"], rel.aulas.porStatus.map((s) => [s.label, s.total]), ["Total", rel.aulas.total])}
  <div class="nota">Taxa de presença: <strong>${esc(formatPct(rel.aulas.taxaPresenca))}</strong> (presenças entre aulas com presença, falta ou desmarque de última hora).</div>

  <h2>Salário das fisioterapeutas</h2>
  ${tabela(["Fisioterapeuta", "Aulas dadas", "Valor por aula", "Salário"], rel.salarios.map((s) => [s.nome, s.aulasDadas, formatMoney(s.valorAula), formatMoney(s.valor)]))}

  <h2>Alunos</h2>
  ${tabela(
    ["Indicador", "Quantidade"],
    [["Ativos (hoje)", rel.alunos.ativos], ["Inativos (hoje)", rel.alunos.inativos], ["Novas matrículas no período", rel.alunos.novosNoPeriodo], ...rel.alunos.porFisio.map((f) => [`Ativos — ${f.label}`, f.total])],
  )}

  <h2>Planos</h2>
  <div>Iniciados no período: <strong>${rel.planos.iniciados}</strong> · Terminando no período: <strong>${rel.planos.terminando.length}</strong></div>
  ${rel.planos.terminando.length > 0
    ? `<div style="margin-top:8px">${tabela(["Aluno", "Fim do plano", "Mensalidade"], rel.planos.terminando.map((p) => [p.aluno, formatDateBR(p.dataFim), formatMoney(p.valorMensal)]))}</div>`
    : ""}

  <h2>Reposições pendentes (hoje)</h2>
  ${rel.reposicoes.length === 0
    ? `<div class="vazio">Nenhum aluno com mais de uma reposição pendente.</div>`
    : tabela(["Aluno", "Reposições pendentes", "Fim do plano"], rel.reposicoes.map((r) => [r.aluno, r.pendentes, r.planoDataFim ? formatDateBR(r.planoDataFim) : "—"]))}
</body></html>`;
}

// abre a janela de impressão do navegador com o relatório formatado — o usuário escolhe
// "Salvar como PDF" no destino. Usa um iframe escondido em vez de uma janela nova, pra
// não esbarrar no bloqueador de pop-up.
export function exportarRelatorioPdf(rel) {
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  Object.assign(iframe.style, { position: "fixed", right: "0", bottom: "0", width: "0", height: "0", border: "0" });
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  doc.open();
  doc.write(htmlRelatorio(rel));
  doc.close();

  const janela = iframe.contentWindow;
  const remover = () => setTimeout(() => iframe.remove(), 500);
  janela.addEventListener("afterprint", remover);
  // pequena espera pro navegador terminar o layout antes de imprimir
  setTimeout(() => {
    janela.focus();
    janela.print();
  }, 250);
  // garantia caso o navegador não dispare "afterprint"
  setTimeout(() => iframe.isConnected && iframe.remove(), 60000);
}
