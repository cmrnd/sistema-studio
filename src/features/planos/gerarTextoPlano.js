import { formatDateBR, toISO, diaSemanaLabel } from "../../utils/date";
import { formatMoney } from "../../utils/format";
import { getNomePlano } from "../../utils/planos";

// monta o texto final do contrato a partir dos dados do plano e do aluno — `form` já
// vem com `nomePlano`/`profissionalNome` resolvidos pelo chamador (ver PlanoForm.jsx),
// pra esta função não precisar conhecer TIPOS_PLANO nem a lista de fisios.
export function gerarTextoPlano(form, aluno) {
  const linhasAulas = (form.horariosSemana || [])
    .map((h) => `${diaSemanaLabel(h.diaSemana)} às ${h.horario}`)
    .join("\n");

  return `CONTRATO DE PRESTAÇÃO DE SERVIÇOS — STUDIO PILATES JULIANA BARROS

CONTRATANTE: ${aluno?.nome || "[nome do aluno]"}
Endereço: ${aluno?.endereco || "[endereço]"}
Telefone: ${aluno?.telefone || "[telefone]"}

CONTRATADA: Studio Pilates Juliana Barros

OBJETO: Prestação de serviços de ${aluno?.modalidade || "atividade"}, ${getNomePlano(form)}.

CLÁUSULA 1 — VIGÊNCIA
Início: ${formatDateBR(form.dataInicio)}
Término: ${form.dataFim ? formatDateBR(form.dataFim) : "a definir"}
Frequência: ${form.frequenciaSemanal || "—"}
Aulas:
${linhasAulas || "[dias e horários]"}
Profissional padrão: ${form.profissionalNome || "a definir"}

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
