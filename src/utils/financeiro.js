import { CONFIG_STUDIO } from "../config/studio";
import { diasNoMes, pad } from "./date";

// cobranças de um mês: uma linha por plano ativo, com o aluno e o registro de
// pagamento daquele mês (se já existir). Fonte única das telas Mensalidades
// (FinanceiroView) e Dashboard (PainelView) — as duas somam "recebido"/"pendente"
// exatamente do mesmo jeito.
export function getCobrancasDoMes(db, mes, ano) {
  return db.planos
    .filter((p) => p.status === "ativo")
    .map((p) => ({
      plano: p,
      aluno: db.alunos.find((a) => a.id === p.alunoId),
      pagamento: db.pagamentos.find((pg) => pg.alunoId === p.alunoId && pg.mes === mes && pg.ano === ano),
    }));
}

// valor cobrado numa linha: o valor gravado no pagamento (pode ter sido ajustado à
// mão em Mensalidades) ou, sem registro ainda, o valor mensal do plano
export function valorDaCobranca(linha) {
  return linha.pagamento?.valor ?? linha.plano.valorMensal;
}

export function cobrancaPaga(linha) {
  return linha.pagamento?.status === "pago";
}

// previsão de receita dos próximos `quantidade` meses (a partir de `mes`/`ano`, 1–12):
// soma o valor mensal dos planos não cancelados cuja vigência (dataInicio–dataFim)
// cobre pelo menos um dia de cada mês. Plano que termina antes de um mês deixa de
// contar nele — a queda no gráfico mostra quanto depende de renovação.
export function getPrevisaoReceita(planos, mes, ano, quantidade = 6) {
  const meses = [];
  for (let i = 0; i < quantidade; i++) {
    const indice = mes - 1 + i;
    const m = (indice % 12) + 1;
    const a = ano + Math.floor(indice / 12);
    const inicioMes = `${a}-${pad(m)}-01`;
    const fimMes = `${a}-${pad(m)}-${pad(diasNoMes(a, m - 1))}`;
    const vigentes = planos.filter((p) => p.status !== "cancelado" && p.dataInicio <= fimMes && (!p.dataFim || p.dataFim >= inicioMes));
    meses.push({ mes: m, ano: a, valor: vigentes.reduce((acc, p) => acc + (p.valorMensal || 0), 0), planos: vigentes.length });
  }
  return meses;
}

// salário de uma fisioterapeuta no mês (regra: valor fixo por aula dada — ver
// config/studio.js:valorAulaFisioterapeuta). "Aula dada" = aula com status Presença
// registrada em Frequência com ela como profissional; o valor sobe a cada presença
// registrada. A previsão soma também as aulas dela ainda pendentes no mês.
export function getSalarioFisio(aulas, profissionalId, mes, ano) {
  const prefixo = `${ano}-${pad(mes)}`;
  const doMes = aulas.filter((a) => a.profissionalId === profissionalId && a.data.startsWith(prefixo));
  const dadas = doMes.filter((a) => a.status === "presenca").length;
  const pendentes = doMes.filter((a) => a.status === "pendente").length;
  const valorAula = CONFIG_STUDIO.valorAulaFisioterapeuta;
  return { dadas, pendentes, valorAula, valor: dadas * valorAula, previsao: (dadas + pendentes) * valorAula };
}
