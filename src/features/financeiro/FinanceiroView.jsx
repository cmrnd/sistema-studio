import { useState } from "react";
import { DollarSign, AlertCircle, ShieldAlert } from "lucide-react";
import { C, inputStyle } from "../../theme";
import { Card, Button, SectionTitle, EmptyState } from "../../components/ui";
import { MESES } from "../../constants";
import { toISO } from "../../utils/date";
import { formatMoney } from "../../utils/format";
import { uid } from "../../utils/id";
import { getNomePlano } from "../../utils/planos";

// tela "Financeiro": sub-abas de Pagamentos e Resumo geral
export function FinanceiroView({ db, setDb }) {
  const hoje = new Date();
  const mesAtual = hoje.getMonth() + 1;
  const anoAtual = hoje.getFullYear();

  const [aba, setAba] = useState("pagamentos");
  const [mes, setMes] = useState(mesAtual);
  const [ano, setAno] = useState(anoAtual);

  const planosAtivos = db.planos.filter((p) => p.status === "ativo");

  // --- dados da aba Pagamentos ---
  const linhas = planosAtivos.map((p) => {
    const aluno = db.alunos.find((a) => a.id === p.alunoId);
    const pagamento = db.pagamentos.find((pg) => pg.alunoId === p.alunoId && pg.mes === mes && pg.ano === ano);
    return { plano: p, aluno, pagamento };
  });

  const totalPago = linhas.reduce((acc, l) => acc + (l.pagamento?.status === "pago" ? (l.pagamento.valor ?? l.plano.valorMensal) : 0), 0);
  const totalPendente = linhas.reduce((acc, l) => acc + (l.pagamento?.status !== "pago" ? (l.pagamento?.valor ?? l.plano.valorMensal) : 0), 0);

  function atualizarPagamento(alunoId, valorPadrao, patch) {
    setDb((prev) => {
      const existente = prev.pagamentos.find((p) => p.alunoId === alunoId && p.mes === mes && p.ano === ano);
      if (existente) {
        return { ...prev, pagamentos: prev.pagamentos.map((p) => (p === existente ? { ...p, ...patch } : p)) };
      }
      const novo = { id: uid("pg"), alunoId, mes, ano, valor: valorPadrao, status: "pendente", formaPagamento: "", dataPagamento: null, ...patch };
      return { ...prev, pagamentos: [...prev.pagamentos, novo] };
    });
  }

  // --- dados da aba Resumo ---
  // planos ativos sem pagamento "pago" no mês atual = contas a vencer
  const linhasResumoMes = planosAtivos.map((p) => {
    const aluno = db.alunos.find((a) => a.id === p.alunoId);
    const pg = db.pagamentos.find((pag) => pag.alunoId === p.alunoId && pag.mes === mesAtual && pag.ano === anoAtual);
    return { plano: p, aluno, pagamento: pg };
  });
  const contasAVencer = linhasResumoMes
    .filter((l) => !l.pagamento || l.pagamento.status !== "pago")
    .reduce((acc, l) => acc + (l.pagamento?.valor ?? l.plano.valorMensal), 0);

  // receita recorrente esperada todo mês (soma dos planos ativos)
  const receitaMensalEsperada = planosAtivos.reduce((acc, p) => acc + p.valorMensal, 0);

  // total pendente: todos os registros de pagamento com status pendente
  const totalPendenteGeral = db.pagamentos
    .filter((p) => p.status === "pendente")
    .reduce((acc, p) => acc + (p.valor || 0), 0);

  // total faturado: todos os registros de pagamento com status pago
  const totalFaturado = db.pagamentos
    .filter((p) => p.status === "pago")
    .reduce((acc, p) => acc + (p.valor || 0), 0);

  // lista de pendentes do mês atual para exibir no resumo
  const pendentesMesAtual = linhasResumoMes.filter((l) => !l.pagamento || l.pagamento.status !== "pago");

  return (
    <div className="ss-fade">
      <SectionTitle subtitle="Pagamentos de alunos e visão geral do financeiro.">Financeiro</SectionTitle>

      {/* seletor de sub-aba */}
      <div style={{ display: "flex", gap: 4, background: C.borderSoft, borderRadius: 9, padding: 3, marginBottom: 20, width: "fit-content" }}>
        {[["pagamentos", "Pagamentos"], ["resumo", "Resumo"]].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setAba(id)}
            style={{
              padding: "7px 20px", borderRadius: 7, border: "none", cursor: "pointer",
              fontSize: 13, fontWeight: 600,
              background: aba === id ? "#fff" : "transparent",
              color: aba === id ? C.ink : C.inkSoft,
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ======= ABA PAGAMENTOS ======= */}
      {aba === "pagamentos" && (
        <>
          <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
            <select className="ss-input" style={{ ...inputStyle, width: 160 }} value={mes} onChange={(e) => setMes(Number(e.target.value))}>
              {MESES.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
            </select>
            <select className="ss-input" style={{ ...inputStyle, width: 110 }} value={ano} onChange={(e) => setAno(Number(e.target.value))}>
              {[ano - 1, ano, ano + 1].map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>

          <Card style={{ padding: 0, overflow: "hidden", marginBottom: 16 }}>
            {linhas.length === 0 ? (
              <div style={{ padding: 20 }}><EmptyState icon={DollarSign} text="Nenhum plano ativo para cobrar." /></div>
            ) : (
              // colunas de largura fixa (valor/status/forma) não cabem numa tela de
              // celular ao lado do nome do aluno — em vez de espremer ou cortar,
              // rola de lado (mesmo padrão já usado no histórico da Ficha do Aluno).
              <div style={{ overflowX: "auto" }}>
                <div style={{ minWidth: 640 }}>
                  <div style={{ display: "flex", padding: "10px 16px", borderBottom: `1px solid ${C.borderSoft}`, fontSize: 11.5, fontWeight: 700, color: C.inkSoft }}>
                    <div style={{ flex: 1 }}>ALUNO</div>
                    <div style={{ width: 110 }}>VALOR</div>
                    <div style={{ width: 130 }}>STATUS</div>
                    <div style={{ width: 140 }}>FORMA / DATA</div>
                  </div>
                  {linhas.map((l, idx) => {
                    const valorAtual = l.pagamento?.valor ?? l.plano.valorMensal;
                    const statusAtual = l.pagamento?.status || "pendente";
                    return (
                      <div key={l.plano.id} style={{ display: "flex", alignItems: "center", padding: "10px 16px", borderBottom: idx < linhas.length - 1 ? `1px solid ${C.borderSoft}` : "none" }}>
                        <div style={{ flex: 1, fontSize: 13, fontWeight: 600 }}>{l.aluno?.nome || "—"}</div>
                        <div style={{ width: 110 }}>
                          <input
                            type="number" className="ss-mono"
                            style={{ ...inputStyle, padding: "5px 8px", fontSize: 12.5, width: 90 }}
                            value={valorAtual}
                            onChange={(e) => atualizarPagamento(l.aluno.id, l.plano.valorMensal, { valor: Number(e.target.value) })}
                          />
                        </div>
                        <div style={{ width: 130 }}>
                          <select
                            style={{ ...inputStyle, padding: "5px 8px", fontSize: 12.5, width: 110 }}
                            value={statusAtual}
                            onChange={(e) => atualizarPagamento(l.aluno.id, l.plano.valorMensal, { status: e.target.value, dataPagamento: e.target.value === "pago" ? toISO(new Date()) : null })}
                          >
                            <option value="pendente">Pendente</option>
                            <option value="pago">Pago</option>
                          </select>
                        </div>
                        <div style={{ width: 140 }}>
                          <input
                            placeholder="Pix, cartão..."
                            style={{ ...inputStyle, padding: "5px 8px", fontSize: 12 }}
                            value={l.pagamento?.formaPagamento || ""}
                            onChange={(e) => atualizarPagamento(l.aluno.id, l.plano.valorMensal, { formaPagamento: e.target.value })}
                          />
                        </div>
                      </div>
                    );
                  })}
                  <div style={{ display: "flex", padding: "12px 16px", background: C.bg, gap: 24 }}>
                    <div><span style={{ fontSize: 11.5, color: C.inkSoft }}>Recebido: </span><span className="ss-mono" style={{ fontWeight: 700, color: C.success }}>{formatMoney(totalPago)}</span></div>
                    <div><span style={{ fontSize: 11.5, color: C.inkSoft }}>Pendente: </span><span className="ss-mono" style={{ fontWeight: 700, color: C.accent }}>{formatMoney(totalPendente)}</span></div>
                    <div><span style={{ fontSize: 11.5, color: C.inkSoft }}>Total do mês: </span><span className="ss-mono" style={{ fontWeight: 700 }}>{formatMoney(totalPago + totalPendente)}</span></div>
                  </div>
                </div>
              </div>
            )}
          </Card>

          <Card>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <DollarSign size={16} color={C.inkSoft} />
              <h3 className="ss-display" style={{ fontSize: 14.5, fontWeight: 700, margin: 0 }}>Salário automático</h3>
            </div>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "12px 14px", background: C.bg, borderRadius: 10 }}>
              <AlertCircle size={16} color={C.inkSoft} style={{ marginTop: 2, flexShrink: 0 }} />
              <p style={{ fontSize: 12.5, color: C.inkSoft, margin: 0 }}>
                A regra de cálculo do salário ainda não foi definida. Quando a lógica (por aula dada, porcentagem, fixo etc.) for combinada, esse espaço vira o gerador automático.
              </p>
            </div>
            <div style={{ marginTop: 12 }}>
              <Button variant="secondary" disabled icon={ShieldAlert}>Configurar regra de cálculo (em breve)</Button>
            </div>
          </Card>
        </>
      )}

      {/* ======= ABA RESUMO ======= */}
      {aba === "resumo" && (
        <>
          {/* 4 cards de métricas — auto-fit/minmax reflui sozinho conforme o espaço
              disponível, sem precisar de breakpoint (mesmo padrão já usado no card
              "Resumo" da Ficha do Aluno). */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12, marginBottom: 24 }}>
            <Card style={{ padding: "16px 18px" }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: C.inkSoft, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.4 }}>Contas a vencer</div>
              <div className="ss-mono" style={{ fontSize: 22, fontWeight: 700, color: contasAVencer > 0 ? C.accent : C.ink }}>{formatMoney(contasAVencer)}</div>
              <div style={{ fontSize: 11.5, color: C.inkSoft, marginTop: 4 }}>pendentes em {MESES[mesAtual - 1]}</div>
            </Card>

            <Card style={{ padding: "16px 18px" }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: C.inkSoft, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.4 }}>Receita futura</div>
              <div className="ss-mono" style={{ fontSize: 22, fontWeight: 700, color: C.sage }}>{formatMoney(receitaMensalEsperada)}</div>
              <div style={{ fontSize: 11.5, color: C.inkSoft, marginTop: 4 }}>recorrência mensal esperada</div>
            </Card>

            <Card style={{ padding: "16px 18px" }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: C.inkSoft, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.4 }}>Pendentes total</div>
              <div className="ss-mono" style={{ fontSize: 22, fontWeight: 700, color: totalPendenteGeral > 0 ? C.danger : C.ink }}>{formatMoney(totalPendenteGeral)}</div>
              <div style={{ fontSize: 11.5, color: C.inkSoft, marginTop: 4 }}>em aberto (todos os meses)</div>
            </Card>

            <Card style={{ padding: "16px 18px" }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: C.inkSoft, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.4 }}>Faturado</div>
              <div className="ss-mono" style={{ fontSize: 22, fontWeight: 700, color: C.success }}>{formatMoney(totalFaturado)}</div>
              <div style={{ fontSize: 11.5, color: C.inkSoft, marginTop: 4 }}>total recebido (todos os meses)</div>
            </Card>
          </div>

          {/* lista de pendentes do mês atual */}
          <Card>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
              <AlertCircle size={15} color={C.accent} />
              <h3 className="ss-display" style={{ fontSize: 14.5, fontWeight: 700, margin: 0 }}>
                Pendentes em {MESES[mesAtual - 1]} · {anoAtual}
              </h3>
            </div>
            {pendentesMesAtual.length === 0 ? (
              <EmptyState icon={DollarSign} text="Todos os alunos estão com o mês atual em dia." />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                {pendentesMesAtual.map((l) => (
                  <div key={l.plano.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", background: C.bg, borderRadius: 9, borderLeft: `3px solid ${C.accent}` }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: C.ink }}>{l.aluno?.nome || "—"}</div>
                      <div style={{ fontSize: 11.5, color: C.inkSoft }}>{getNomePlano(l.plano)}</div>
                    </div>
                    <span className="ss-mono" style={{ fontSize: 13, fontWeight: 700, color: C.accent }}>
                      {formatMoney(l.pagamento?.valor ?? l.plano.valorMensal)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
