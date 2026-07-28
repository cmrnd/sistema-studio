import { TIPOS_PLANO } from "../constants";
import { parseISO, toISO } from "./date";

// data de término sugerida a partir do tipo de plano (soma os meses de TIPOS_PLANO) —
// "personalizado" não tem duração fixa, então devolve null (obrigatório preencher
// manualmente no formulário, ver features/planos/PlanoForm.jsx).
export function calcularDataFimPlano(tipoPlano, dataInicio) {
  const tipo = TIPOS_PLANO.find((t) => t.id === tipoPlano);
  if (!tipo?.meses || !dataInicio) return null;
  const d = parseISO(dataInicio);
  // -1 dia: um plano "mensal" começando 01/04 termina 30/04, não 01/05.
  const fim = new Date(d.getFullYear(), d.getMonth() + tipo.meses, d.getDate() - 1);
  return toISO(fim);
}

// nome de exibição do plano, derivado do tipo (ex.: "Plano Trimestral") — não existe
// mais um campo de nome livre (ver constants.js:TIPOS_PLANO).
export function getNomePlano(plano) {
  const tipo = TIPOS_PLANO.find((t) => t.id === plano?.tipoPlano);
  return tipo ? `Plano ${tipo.label}` : "Plano";
}

// status de EXIBIÇÃO do plano: "cancelado" é o único status gravado manualmente
// (ver features/planos/PlanosView.jsx); "encerrado" é sempre derivado da data de término
// (nunca gravado) — assim que `dataFim` passa, o plano já aparece como encerrado sem
// nenhuma ação manual. Sem essa distinção, teríamos que ficar re-gravando status por
// tempo passar, o que é frágil e duplica a mesma informação que já está em `dataFim`.
export function getStatusPlanoExibicao(plano, hojeISO) {
  if (plano.status === "cancelado") return "cancelado";
  if (plano.dataFim && plano.dataFim < hojeISO) return "encerrado";
  return "ativo";
}

// planos ativos cujo término (vencimento) cai dentro do mês vigente, a partir de hoje —
// pra dar visibilidade de quem precisa renovar em breve (ver getStatusPlanoExibicao).
// Ordenado do vencimento mais próximo pro mais distante.
export function getPlanosVencendoNoMes(planos, hojeISO) {
  const anoMes = hojeISO.slice(0, 7);
  return planos
    .filter((p) => getStatusPlanoExibicao(p, hojeISO) === "ativo")
    .filter((p) => p.dataFim && p.dataFim >= hojeISO && p.dataFim.slice(0, 7) === anoMes)
    .sort((a, b) => a.dataFim.localeCompare(b.dataFim));
}

// plano "atual" de um aluno: o mais recente entre os que ainda estão em vigência
// (status ativo e dataFim >= hoje); se nenhum estiver em vigência (aluno só tem
// histórico encerrado/cancelado), cai pro plano de início mais recente — assim a aba
// Planos e o card Resumo sempre têm algo pra mostrar por padrão.
export function getPlanoAtual(planos, alunoId, hojeISO) {
  const doAluno = planos.filter((p) => p.alunoId === alunoId);
  if (doAluno.length === 0) return null;
  const emVigencia = doAluno
    .filter((p) => getStatusPlanoExibicao(p, hojeISO) === "ativo")
    .sort((a, b) => b.dataInicio.localeCompare(a.dataInicio));
  if (emVigencia.length > 0) return emVigencia[0];
  return [...doAluno].sort((a, b) => b.dataInicio.localeCompare(a.dataInicio))[0];
}
