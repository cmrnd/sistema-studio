import { useState } from "react";
import { AlertCircle, FileDown, FileSpreadsheet, FileText, HeartPulse, TrendingUp, Users, Wallet } from "lucide-react";
import { C, inputStyle } from "../../theme";
import { Button, Card, EmptyState, Field, SectionTitle } from "../../components/ui";
import { MESES, RESPONSAVEIS_FISIO } from "../../constants";
import { formatMoney } from "../../utils/format";
import { cobrancaPaga, getCobrancasDoMes, getPrevisaoReceita, getSalarioFisio, valorDaCobranca } from "../../utils/financeiro";
import { pad, toISO } from "../../utils/date";
import { getRelatorioStudio } from "../../utils/relatorioStudio";
import { exportarRelatorioPdf } from "../../utils/exportarRelatorio";
import { exportarRelatorioPlanilha } from "../../utils/exportarRelatorioPlanilha";

const MESES_ABREV = MESES.map((m) => m.slice(0, 3));
const ALTURA_GRAFICO = 160;

// valor curto pra rótulo de barra (ex: "R$ 1,2 mil") — o valor exato fica no tooltip
function formatMoneyCurto(v) {
  return (Number(v) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL", notation: "compact", maximumFractionDigits: 1 });
}

function TituloCard({ icon: Icon, children }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
      <Icon size={16} color={C.accent} />
      <h3 className="ss-display" style={{ fontSize: 14.5, fontWeight: 700, margin: 0 }}>{children}</h3>
    </div>
  );
}

// número de destaque (mesmo visual dos cards de métricas do Resumo em Mensalidades)
function CardMetrica({ titulo, valor, detalhe, children }) {
  return (
    <Card style={{ padding: "16px 18px" }}>
      <div style={{ fontSize: 11.5, fontWeight: 700, color: C.inkSoft, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.4 }}>{titulo}</div>
      <div className="ss-mono" style={{ fontSize: 22, fontWeight: 700, color: C.ink }}>{valor}</div>
      {detalhe && <div style={{ fontSize: 11.5, color: C.inkSoft, marginTop: 4 }}>{detalhe}</div>}
      {children}
    </Card>
  );
}

// gráfico de barras da previsão de receita: uma série só (sem legenda — o título do
// card nomeia), valor escrito em cima de cada barra (a cor de destaque tem contraste
// baixo contra o branco, então a barra não pode ser a única forma de ler o valor) e
// tooltip com o valor exato ao passar o mouse ou focar pelo teclado.
function GraficoPrevisao({ meses }) {
  const [ativo, setAtivo] = useState(null);
  const maximo = Math.max(1, ...meses.map((m) => m.valor));
  return (
    <div role="list" aria-label="Previsão de receita por mês" style={{ display: "flex", alignItems: "flex-end", gap: 8 }}>
      {meses.map((m, i) => {
        const altura = Math.max(m.valor > 0 ? 4 : 0, (m.valor / maximo) * ALTURA_GRAFICO);
        const rotulo = `${MESES[m.mes - 1]} ${m.ano}: ${formatMoney(m.valor)} · ${m.planos} plano${m.planos !== 1 ? "s" : ""} vigente${m.planos !== 1 ? "s" : ""}`;
        return (
          <div
            key={`${m.ano}-${m.mes}`}
            role="listitem"
            tabIndex={0}
            aria-label={rotulo}
            onPointerEnter={() => setAtivo(i)}
            onPointerLeave={() => setAtivo(null)}
            onFocus={() => setAtivo(i)}
            onBlur={() => setAtivo(null)}
            style={{ position: "relative", flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", outline: "none" }}
          >
            {ativo === i && (
              <div style={{ position: "absolute", bottom: altura + 44, left: "50%", transform: "translateX(-50%)", zIndex: 2, whiteSpace: "nowrap", background: C.ink, color: "#fff", borderRadius: 8, padding: "6px 9px", fontSize: 11.5, pointerEvents: "none" }}>
                <div className="ss-mono" style={{ fontWeight: 700 }}>{formatMoney(m.valor)}</div>
                <div style={{ opacity: 0.8 }}>{MESES[m.mes - 1]} {m.ano} · {m.planos} plano{m.planos !== 1 ? "s" : ""}</div>
              </div>
            )}
            <span className="ss-mono" style={{ fontSize: 10.5, color: C.ink, fontWeight: 600, marginBottom: 4, whiteSpace: "nowrap" }}>{formatMoneyCurto(m.valor)}</span>
            <div
              style={{
                width: "100%", maxWidth: 44, height: altura, background: C.accent, borderRadius: "4px 4px 0 0",
                opacity: ativo === null || ativo === i ? 1 : 0.55, transition: "opacity .12s",
              }}
            />
            <span className="ss-mono" style={{ fontSize: 10.5, color: C.inkSoft, marginTop: 6, borderTop: `1px solid ${C.border}`, width: "100%", textAlign: "center", paddingTop: 4 }}>
              {MESES_ABREV[m.mes - 1]}{m.mes === 1 || i === 0 ? ` ${String(m.ano).slice(2)}` : ""}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// linha de uma barra horizontal (alunos por fisioterapeuta): rótulo e número em texto,
// comprimento da barra mostra a proporção — uma cor só, a identidade vem do rótulo
function BarraContagem({ rotulo, valor, total }) {
  const pct = total > 0 ? (valor / total) * 100 : 0;
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, marginBottom: 4 }}>
        <span style={{ color: C.ink, fontWeight: 600 }}>{rotulo}</span>
        <span className="ss-mono" style={{ color: C.ink, fontWeight: 700 }}>{valor}</span>
      </div>
      <div style={{ height: 8, background: C.borderSoft, borderRadius: 4, overflow: "hidden" }}>
        <div style={{ width: `${pct}%`, height: "100%", background: C.accent, borderRadius: 4 }} />
      </div>
    </div>
  );
}

// exportar o resumo do studio num período escolhido (data inicial e final, inclusivas).
// O relatório vem de utils/relatorioStudio.js e é só formatado aqui na hora de exportar.
function ExportarRelatorio({ db }) {
  const hoje = new Date();
  const hojeISO = toISO(hoje);
  const [dataInicio, setDataInicio] = useState(`${hoje.getFullYear()}-${pad(hoje.getMonth() + 1)}-01`);
  const [dataFim, setDataFim] = useState(hojeISO);
  const periodoValido = dataInicio && dataFim && dataInicio <= dataFim;
  // a planilha é montada de forma assíncrona (a biblioteca do Excel é carregada no clique)
  const [gerandoPlanilha, setGerandoPlanilha] = useState(false);
  const [erro, setErro] = useState(null);

  async function exportar(formato) {
    if (!periodoValido) return;
    setErro(null);
    const relatorio = getRelatorioStudio(db, dataInicio, dataFim, hojeISO);
    if (formato === "pdf") {
      exportarRelatorioPdf(relatorio);
      return;
    }
    setGerandoPlanilha(true);
    try {
      await exportarRelatorioPlanilha(relatorio);
    } catch (e) {
      console.error(e);
      setErro("Não foi possível gerar a planilha. Tente de novo.");
    } finally {
      setGerandoPlanilha(false);
    }
  }

  return (
    <Card style={{ marginBottom: 16 }}>
      <TituloCard icon={FileDown}>Exportar relatório do período</TituloCard>
      <div style={{ display: "flex", alignItems: "flex-end", gap: "0 12px", flexWrap: "wrap" }}>
        <div style={{ width: 170 }}>
          <Field label="Data inicial">
            <input type="date" className="ss-input" style={inputStyle} value={dataInicio} max={dataFim || undefined} onChange={(e) => setDataInicio(e.target.value)} />
          </Field>
        </div>
        <div style={{ width: 170 }}>
          <Field label="Data final">
            <input type="date" className="ss-input" style={inputStyle} value={dataFim} min={dataInicio || undefined} onChange={(e) => setDataFim(e.target.value)} />
          </Field>
        </div>
        {/* mesmo recuo inferior do Field, pra os botões alinharem com os campos */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
          <Button icon={FileText} onClick={() => exportar("pdf")} disabled={!periodoValido}>Exportar PDF</Button>
          <Button variant="secondary" icon={FileSpreadsheet} onClick={() => exportar("planilha")} disabled={!periodoValido || gerandoPlanilha}>
            {gerandoPlanilha ? "Gerando planilha..." : "Exportar planilha (Excel)"}
          </Button>
        </div>
      </div>
      <p style={{ fontSize: 11.5, color: periodoValido && !erro ? C.inkSoft : C.danger, margin: 0 }}>
        {erro || (periodoValido
          ? "Mensalidades, aulas, salários, alunos, planos e reposições. No PDF, escolha \"Salvar como PDF\" na janela de impressão."
          : "A data inicial precisa ser igual ou anterior à data final.")}
      </p>
    </Card>
  );
}

// tela "Dashboard" (só administração): fluxo de caixa do mês, previsão de receita pelos
// planos vigentes, alunos ativos por fisioterapeuta e salário das fisioterapeutas. Tudo
// é calculado na hora a partir do db (sem cache), então qualquer pagamento lançado em
// Mensalidades ou presença registrada em Frequência já aparece aqui.
export function PainelView({ db }) {
  const hoje = new Date();
  const [mes, setMes] = useState(hoje.getMonth() + 1);
  const [ano, setAno] = useState(hoje.getFullYear());

  const cobrancas = getCobrancasDoMes(db, mes, ano);
  const pagas = cobrancas.filter(cobrancaPaga);
  const pendentes = cobrancas.filter((l) => !cobrancaPaga(l));
  const recebido = pagas.reduce((acc, l) => acc + valorDaCobranca(l), 0);
  const faltaEntrar = pendentes.reduce((acc, l) => acc + valorDaCobranca(l), 0);
  const previstoMes = recebido + faltaEntrar;
  const pctRecebido = previstoMes > 0 ? Math.round((recebido / previstoMes) * 100) : 0;

  const previsao = getPrevisaoReceita(db.planos, hoje.getMonth() + 1, hoje.getFullYear(), 6);

  const alunosAtivos = db.alunos.filter((a) => a.status === "ativo");
  const inativos = db.alunos.length - alunosAtivos.length;
  const porFisio = RESPONSAVEIS_FISIO.map((r) => ({ ...r, total: alunosAtivos.filter((a) => a.responsavelFisio === r.id).length }));
  const semResponsavel = alunosAtivos.filter((a) => !RESPONSAVEIS_FISIO.some((r) => r.id === a.responsavelFisio)).length;

  const fisios = db.users.filter((u) => u.papel === "fisio");
  const salarios = fisios.map((f) => ({ fisio: f, ...getSalarioFisio(db.aulas, f.id, mes, ano) }));

  return (
    // lineHeight explícito: o :root (index.css) fixa 26px de altura de linha, alto demais pros números
    <div className="ss-fade" style={{ lineHeight: 1.35 }}>
      <SectionTitle subtitle="Fluxo de caixa, previsão de receita, alunos e salários do studio.">Dashboard</SectionTitle>

      <ExportarRelatorio db={db} />

      <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
        <select className="ss-input" style={{ ...inputStyle, width: 160 }} value={mes} onChange={(e) => setMes(Number(e.target.value))}>
          {MESES.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
        </select>
        <select className="ss-input" style={{ ...inputStyle, width: 110 }} value={ano} onChange={(e) => setAno(Number(e.target.value))}>
          {[ano - 1, ano, ano + 1].map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>

      {/* auto-fit/minmax reflui sozinho conforme a largura, sem breakpoint */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, marginBottom: 16 }}>
        <CardMetrica titulo="Recebido" valor={formatMoney(recebido)} detalhe={`${pagas.length} pagamento${pagas.length !== 1 ? "s" : ""} feito${pagas.length !== 1 ? "s" : ""} em ${MESES[mes - 1]}`} />
        <CardMetrica titulo="Falta entrar" valor={formatMoney(faltaEntrar)} detalhe={`${pendentes.length} pagamento${pendentes.length !== 1 ? "s" : ""} pendente${pendentes.length !== 1 ? "s" : ""}`} />
        <CardMetrica titulo="Previsto no mês" valor={formatMoney(previstoMes)} detalhe={`${pctRecebido}% já recebido`}>
          <div style={{ height: 6, background: C.borderSoft, borderRadius: 3, marginTop: 8, overflow: "hidden" }} aria-hidden>
            <div style={{ width: `${pctRecebido}%`, height: "100%", background: C.accent, borderRadius: 3 }} />
          </div>
        </CardMetrica>
        <CardMetrica titulo="Alunos ativos" valor={alunosAtivos.length} detalhe={`${inativos} inativo${inativos !== 1 ? "s" : ""} no cadastro`} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 16, marginBottom: 16 }} className="ss-grid-dash">
        <Card>
          <TituloCard icon={TrendingUp}>Previsão dos próximos meses</TituloCard>
          <GraficoPrevisao meses={previsao} />
          <p style={{ fontSize: 11.5, color: C.inkSoft, margin: "12px 0 0" }}>
            Soma das mensalidades dos planos em vigência em cada mês. Quando um plano termina, ele sai da previsão até ser renovado.
          </p>
        </Card>

        <Card>
          <TituloCard icon={Users}>Alunos por fisioterapeuta</TituloCard>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {porFisio.map((r) => (
              <BarraContagem key={r.id} rotulo={r.id === "ambas" ? "Ambas (Thais e Juliana)" : r.label} valor={r.total} total={alunosAtivos.length} />
            ))}
            {semResponsavel > 0 && <BarraContagem rotulo="Sem fisioterapeuta" valor={semResponsavel} total={alunosAtivos.length} />}
          </div>
          <p style={{ fontSize: 11.5, color: C.inkSoft, margin: "12px 0 0" }}>Só alunos ativos. Cada aluno conta uma vez.</p>
        </Card>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }} className="ss-grid-dash">
        <Card>
          <TituloCard icon={HeartPulse}>Salário das fisioterapeutas · {MESES[mes - 1]}</TituloCard>
          {salarios.length === 0 ? (
            <EmptyState icon={HeartPulse} text="Nenhuma fisioterapeuta cadastrada." />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {salarios.map((s) => (
                <div key={s.fisio.id} style={{ padding: "12px 14px", borderRadius: 10, background: C.bg }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 13.5, fontWeight: 700, color: C.ink }}>{s.fisio.nome}</span>
                    <span className="ss-mono" style={{ fontSize: 18, fontWeight: 700, color: C.ink }}>{formatMoney(s.valor)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", fontSize: 11.5, color: C.inkSoft, marginTop: 4 }}>
                    <span>{s.dadas} aula{s.dadas !== 1 ? "s" : ""} dada{s.dadas !== 1 ? "s" : ""} × {formatMoney(s.valorAula)}</span>
                    <span>previsão do mês: <span className="ss-mono" style={{ color: C.ink, fontWeight: 600 }}>{formatMoney(s.previsao)}</span></span>
                  </div>
                </div>
              ))}
            </div>
          )}
          <p style={{ fontSize: 11.5, color: C.inkSoft, margin: "12px 0 0" }}>
            Conta as aulas com Presença registrada em Frequência. A previsão inclui as aulas dela ainda pendentes no mês.
          </p>
        </Card>

        <Card>
          <TituloCard icon={Wallet}>Pagamentos pendentes · {MESES[mes - 1]}</TituloCard>
          {pendentes.length === 0 ? (
            <EmptyState icon={Wallet} text="Todos os pagamentos do mês foram feitos." />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
              {pendentes.map((l) => (
                <div key={l.plano.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "9px 12px", background: C.bg, borderRadius: 9 }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 0, fontSize: 13, fontWeight: 600, color: C.ink }}>
                    <AlertCircle size={13} color={C.inkSoft} style={{ flexShrink: 0 }} />
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{l.aluno?.nome || "Aluno removido"}</span>
                  </span>
                  <span className="ss-mono" style={{ fontSize: 12.5, fontWeight: 700, color: C.ink, whiteSpace: "nowrap" }}>{formatMoney(valorDaCobranca(l))}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
