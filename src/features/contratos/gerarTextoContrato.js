import { formatDateBR, toISO } from "../../utils/date";
import { formatMoney } from "../../utils/format";

// monta o texto final do contrato a partir dos dados do plano e do aluno
export function gerarTextoContrato(form, aluno) {
  return `CONTRATO DE PRESTAÇÃO DE SERVIÇOS — STUDIO PILATES JULIANA BARROS

CONTRATANTE: ${aluno?.nome || "[nome do aluno]"}
Endereço: ${aluno?.endereco || "[endereço]"}
Telefone: ${aluno?.telefone || "[telefone]"}

CONTRATADA: Studio Pilates Juliana Barros

OBJETO: Prestação de serviços de ${aluno?.modalidade || "atividade"}, plano "${form.planoNome}".

CLÁUSULA 1 — VIGÊNCIA
Início: ${formatDateBR(form.dataInicio)}
Término: ${form.dataFim ? formatDateBR(form.dataFim) : "prazo indeterminado"}

CLÁUSULA 2 — VALOR
Mensalidade de ${formatMoney(form.valorMensal)}, com vencimento todo dia 5 (cinco) de cada mês.

CLÁUSULA 3 — CANCELAMENTO E REPOSIÇÕES
Aulas desmarcadas com antecedência mínima de 24h poderão ser repostas em outro horário disponível, conforme agenda do studio.

CLÁUSULA 4 — RESCISÃO
Qualquer parte pode rescindir este contrato mediante aviso prévio de 30 (trinta) dias.

Local e data: São Paulo, ${formatDateBR(toISO(new Date()))}

_____________________________          _____________________________
       CONTRATANTE                              CONTRATADA`;
}
