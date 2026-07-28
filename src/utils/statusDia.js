import { AULA_STATUS } from "../constants";

// ordem de prioridade quando um dia tem aulas com mais de um status: o calendário
// sempre destaca a situação mais importante do dia (ex.: 1 falta entre 3 presenças
// ainda pinta o dia inteiro como "falta"). "Pendente" e "Reposição" não entram aqui —
// são aulas ainda vão acontecer, sem nenhum registro definitivo ainda (ver
// getStatusPrioritarioDoDia); "Desmarcada" sim, porque sinaliza algo que precisa de ação
// (agendar a reposição).
export const PRIORIDADE_STATUS_DIA = ["falta", "desmarcou_ultima_hora", "desmarcada", "presenca"];

// status (id/label/color) de uma aula, direto de `a.status` — fonte única da verdade,
// sempre presente (toda aula nasce "pendente").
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
