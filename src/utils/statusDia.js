import { PRESENCA_STATUS } from "../constants";

// ordem de prioridade quando um dia tem aulas com mais de um status: o calendário
// sempre destaca a situação mais importante do dia (ex.: 1 falta entre 3 presenças
// ainda pinta o dia inteiro como "falta"). "Pendente" não entra aqui — é o que
// sobra quando nenhum status da lista foi registrado (ver getStatusPrioritarioDoDia).
export const PRIORIDADE_STATUS_DIA = ["falta", "desmarcou_ultima_hora", "desmarcou", "studio_desmarcou", "presenca"];

// status (id/label/color) de uma aula, direto do que foi registrado na tela
// Presenças (`a.presencaStatus`, vindo de db.presencas — ver utils/agenda.js) —
// fonte única da verdade. Sem status registrado, a aula é "pendente" (`null`):
// não se assume presença nem qualquer outro status automaticamente.
export function getStatusDaAula(a) {
  return a.presencaStatus ? PRESENCA_STATUS.find((s) => s.id === a.presencaStatus) : null;
}

// status de maior prioridade entre as aulas do dia, pra colorir a borda do dia
// no calendário — mesma fonte (presencaStatus) e mesmas cores usadas em cada
// aula individualmente (getStatusDaAula) e na tela Presenças, sem lógica própria.
export function getStatusPrioritarioDoDia(aulas) {
  if (aulas.length === 0) return null;
  const ids = new Set(aulas.map((a) => a.presencaStatus).filter(Boolean));
  const prioritarioId = PRIORIDADE_STATUS_DIA.find((id) => ids.has(id));
  return prioritarioId ? PRESENCA_STATUS.find((s) => s.id === prioritarioId) : null;
}