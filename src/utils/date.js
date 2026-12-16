import { FERIADOS, DIAS_SEMANA } from "../constants";

// completa com zero à esquerda (ex: 9 -> "09")
export function pad(n) { return String(n).padStart(2, "0"); }
// Date -> "AAAA-MM-DD"
export function toISO(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
// "AAAA-MM-DD" -> Date
export function parseISO(s) { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); }
// "HH:MM" -> minutos desde a meia-noite (ex: "18:15" -> 1095)
export function horarioEmMinutos(h) { const [hh, mm] = h.split(":").map(Number); return hh * 60 + mm; }
// minutos desde a meia-noite -> "HH:MM"
export function minutosEmHorario(min) { return `${pad(Math.floor(min / 60))}:${pad(min % 60)}`; }
// "AAAA-MM-DD" -> "DD/MM/AAAA" para exibição
export function formatDateBR(s) { if (!s) return "—"; const [y, m, d] = s.split("-"); return `${d}/${m}/${y}`; }
// idade atual a partir da data de nascimento
export function getIdade(dataNasc) {
  if (!dataNasc) return null;
  const nasc = parseISO(dataNasc);
  const hoje = new Date();
  let idade = hoje.getFullYear() - nasc.getFullYear();
  const m = hoje.getMonth() - nasc.getMonth();
  if (m < 0 || (m === 0 && hoje.getDate() < nasc.getDate())) idade--;
  return idade;
}
// próximo feriado a partir de hoje, com dias restantes
export function getProximoFeriado(hojeISO) {
  const upcoming = FERIADOS.filter((f) => f.data >= hojeISO).sort((a, b) => a.data.localeCompare(b.data));
  if (upcoming.length === 0) return null;
  const prox = upcoming[0];
  const diff = Math.round((parseISO(prox.data) - parseISO(hojeISO)) / 86400000);
  return { ...prox, diasRestantes: diff };
}
// total de dias de um mês (usado para montar o calendário)
export function diasNoMes(ano, mes) { return new Date(ano, mes + 1, 0).getDate(); }
// 0-6 -> nome do dia da semana
export function diaSemanaLabel(n) { return DIAS_SEMANA[n]; }
