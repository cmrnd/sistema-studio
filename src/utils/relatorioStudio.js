import { AULA_STATUS, RESPONSAVEIS_FISIO } from "../constants";
import { CONFIG_STUDIO } from "../config/studio";
import { cobrancaPaga, getCobrancasDoMes, valorDaCobranca } from "./financeiro";
import { getReposicoesPendentesPorAluno } from "./reposicoes";

// meses (1–12) que um período toca — as mensalidades são registradas por mês
// (db.pagamentos[].mes/ano), então um período de 15/10 a 10/11 inclui outubro e novembro
function mesesDoPeriodo(dataInicio, dataFim) {
  const meses = [];
  let [ano, mes] = dataInicio.split("-").map(Number);
  const [anoFim, mesFim] = dataFim.split("-").map(Number);
  while (ano < anoFim || (ano === anoFim && mes <= mesFim)) {
    meses.push({ mes, ano });
    mes++;
    if (mes > 12) { mes = 1; ano++; }
  }
  return meses;
}

// resumo do desempenho do studio num período (datas ISO "AAAA-MM-DD", inclusivas),
// usado pelo botão de exportar do Dashboard. Devolve só dados prontos (sem formatação):
// quem transforma em PDF ou planilha é utils/exportarRelatorio.js.
//
// Integração futura: esta é a única função que lê o `db`. Com backend, ela pode virar
// uma chamada (ex: GET /relatorios/studio?inicio=…&fim=…) que devolve este mesmo
// objeto, e a exportação não muda.
//
// O que é "foto de hoje" (não depende do período): alunos ativos e reposições
// pendentes. O resto é filtrado pelo período.
export function getRelatorioStudio(db, dataInicio, dataFim, hojeISO) {
  // --- mensalidades, mês a mês (mesma regra de Mensalidades/Dashboard) ---
  const mensalidades = mesesDoPeriodo(dataInicio, dataFim).map(({ mes, ano }) => {
    const cobrancas = getCobrancasDoMes(db, mes, ano);
    const pagas = cobrancas.filter(cobrancaPaga);
    const pendentes = cobrancas.filter((l) => !cobrancaPaga(l));
    const recebido = pagas.reduce((acc, l) => acc + valorDaCobranca(l), 0);
    const pendente = pendentes.reduce((acc, l) => acc + valorDaCobranca(l), 0);
    return { mes, ano, previsto: recebido + pendente, recebido, pendente, pagamentosFeitos: pagas.length, pagamentosPendentes: pendentes.length };
  });
  const somar = (campo) => mensalidades.reduce((acc, m) => acc + m[campo], 0);
  const totalMensalidades = {
    previsto: somar("previsto"), recebido: somar("recebido"), pendente: somar("pendente"),
    pagamentosFeitos: somar("pagamentosFeitos"), pagamentosPendentes: somar("pagamentosPendentes"),
  };

  // --- aulas com data dentro do período ---
  const aulasPeriodo = db.aulas.filter((a) => a.data >= dataInicio && a.data <= dataFim);
  const aulasPorStatus = AULA_STATUS.map((s) => ({ id: s.id, label: s.label, total: aulasPeriodo.filter((a) => a.status === s.id).length }));
  const contar = (id) => aulasPorStatus.find((s) => s.id === id)?.total || 0;
  // frequência = presenças entre as aulas que deveriam ter acontecido e já têm registro
  // (presença, falta ou desmarque de última hora); pendentes e desmarcadas com
  // antecedência não entram
  const baseFrequencia = contar("presenca") + contar("falta") + contar("desmarcou_ultima_hora");
  const aulas = {
    total: aulasPeriodo.length,
    porStatus: aulasPorStatus,
    taxaPresenca: baseFrequencia > 0 ? contar("presenca") / baseFrequencia : null,
  };

  // --- salário das fisioterapeutas no período (aulas com Presença × valor por aula) ---
  const valorAula = CONFIG_STUDIO.valorAulaFisioterapeuta;
  const salarios = db.users
    .filter((u) => u.papel === "fisio")
    .map((f) => {
      const dadas = aulasPeriodo.filter((a) => a.profissionalId === f.id && a.status === "presenca").length;
      return { id: f.id, nome: f.nome, aulasDadas: dadas, valorAula, valor: dadas * valorAula };
    });

  // --- gastos mês a mês (aba "Gastos" da planilha) ---
  // hoje o único gasto que o sistema conhece é o salário das fisioterapeutas; cada mês
  // conta só as aulas dentro do período (a soma bate com `salarios` acima). Quando
  // existir o cadastro de despesas (tela "Despesas do studio"), elas entram aqui como
  // `outros` — por enquanto null, e a planilha deixa a coluna para preencher à mão.
  const gastosMensais = mensalidades.map(({ mes, ano }) => {
    const prefixo = `${ano}-${String(mes).padStart(2, "0")}`;
    const aulasDoMes = aulasPeriodo.filter((a) => a.data.startsWith(prefixo) && a.status === "presenca");
    const porFisio = salarios.map((s) => {
      const dadas = aulasDoMes.filter((a) => a.profissionalId === s.id).length;
      return { id: s.id, nome: s.nome, aulasDadas: dadas, valor: dadas * valorAula };
    });
    return { mes, ano, porFisio, salarios: porFisio.reduce((acc, f) => acc + f.valor, 0), outros: null };
  });

  // --- alunos (foto de hoje) e novas matrículas no período ---
  const ativos = db.alunos.filter((a) => a.status === "ativo");
  const alunos = {
    ativos: ativos.length,
    inativos: db.alunos.length - ativos.length,
    novosNoPeriodo: db.alunos.filter((a) => a.dataMatricula && a.dataMatricula >= dataInicio && a.dataMatricula <= dataFim).length,
    porFisio: [
      ...RESPONSAVEIS_FISIO.map((r) => ({ label: r.id === "ambas" ? "Ambas (Thais e Juliana)" : r.label, total: ativos.filter((a) => a.responsavelFisio === r.id).length })),
      { label: "Sem fisioterapeuta", total: ativos.filter((a) => !RESPONSAVEIS_FISIO.some((r) => r.id === a.responsavelFisio)).length },
    ],
  };

  // --- planos: iniciados e terminando dentro do período ---
  const planosNaoCancelados = db.planos.filter((p) => p.status !== "cancelado");
  const planos = {
    iniciados: planosNaoCancelados.filter((p) => p.dataInicio >= dataInicio && p.dataInicio <= dataFim).length,
    terminando: planosNaoCancelados
      .filter((p) => p.dataFim && p.dataFim >= dataInicio && p.dataFim <= dataFim)
      .map((p) => ({ aluno: db.alunos.find((a) => a.id === p.alunoId)?.nome || "Aluno removido", dataFim: p.dataFim, valorMensal: p.valorMensal }))
      .sort((a, b) => a.dataFim.localeCompare(b.dataFim)),
  };

  // --- reposições pendentes (foto de hoje, mesma lista da tela Reposições) ---
  const reposicoes = getReposicoesPendentesPorAluno(db, hojeISO)
    .sort((a, b) => b.pendentes - a.pendentes)
    .map((l) => ({ aluno: l.nome, pendentes: l.pendentes, planoDataFim: l.planoDataFim }));

  return {
    studio: CONFIG_STUDIO.nome,
    periodo: { inicio: dataInicio, fim: dataFim },
    geradoEm: hojeISO,
    mensalidades, totalMensalidades, gastosMensais, aulas, salarios, alunos, planos, reposicoes,
  };
}
