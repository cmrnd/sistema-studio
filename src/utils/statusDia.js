import { AULA_STATUS } from "../constants";

// ordem de prioridade quando um dia tem aulas com mais de um status: o calendário
// sempre destaca a situação mais importante do dia (ex.: 1 falta entre 3 presenças
// ainda pinta o dia inteiro como "falta"). "Agendada" não entra aqui — é o estado
// inicial de toda aula, equivalente ao "pendente" de antes (ver getStatusPrioritarioDoDia).
export const PRIORIDADE_STATUS_DIA = ["falta", "desmarcou_ultima_hora", "desmarcou", "studio_desmarcou", "presenca"];

// status (id/label/color) de uma aula, direto de `a.status` — fonte única da verdade,
// sempre presente (toda aula nasce "agendada").
export function getStatusDaAula(a) {
  return AULA_STATUS.find((s) => s.id === a.status) || null;
}

// status de maior prioridade entre as aulas do dia, pra colorir a borda do dia no
// calendário — mesma fonte (status) e mesmas cores usadas em cada aula individualmente
// (getStatusDaAula) e na tela Presenças, sem lógica própria.
export function getStatusPrioritarioDoDia(aulas) {
  if (aulas.length === 0) return null;
  const ids = new Set(aulas.map((a) => a.status).filter(Boolean));
  const prioritarioId = PRIORIDADE_STATUS_DIA.find((id) => ids.has(id));
  return prioritarioId ? AULA_STATUS.find((s) => s.id === prioritarioId) : null;
}
