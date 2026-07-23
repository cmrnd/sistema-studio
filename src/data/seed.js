import { pad, toISO } from "../utils/date";
import { calcularDataFimPlano } from "../utils/planos";
import { gerarAulasPlano } from "../utils/aulas";

// dados de exemplo carregados quando não há nada salvo ainda — alunos, planos (com
// tipo/dias/horário/profissional padrão) e as aulas já geradas a partir deles (ver
// utils/aulas.js), pra testar Agenda/Presenças/Histórico de Aulas sem nenhuma
// configuração manual.
export function buildSeed() {
  const hoje = new Date();
  const mm = pad(hoje.getMonth() + 1);
  const dd = pad(hoje.getDate());
  const dow = hoje.getDay();
  const dowAlt = (dow + 2) % 7;
  // planos começam ~30 dias atrás, pra já existir histórico passado (aulas prováveis
  // de já terem status registrado) além das futuras "agendada".
  const inicioPlano = toISO(new Date(hoje.getTime() - 30 * 86400000));

  const alunos = [
    {
      id: "al_001", nome: "Beatriz Lacerda", dataNascimento: `1990-${mm}-${dd}`,
      telefone: "(11) 98212-3344", email: "beatriz.lacerda@email.com",
      endereco: "Rua das Acácias, 120 - São Paulo, SP", dataMatricula: "2024-03-10",
      status: "ativo", modalidade: "Pilates Aparelhos", instrutor: "Carla Mendes",
      responsavelFisio: "thais", observacoes: "Histórico de hérnia de disco L4-L5. Evitar flexão lombar acentuada.",
    },
    {
      id: "al_002", nome: "Henrique Tavares", dataNascimento: "1985-11-02",
      telefone: "(11) 99876-1212", email: "h.tavares@email.com",
      endereco: "Av. Paulista, 900 - São Paulo, SP", dataMatricula: "2023-07-22",
      status: "ativo", modalidade: "Pilates Aparelhos", instrutor: "Carla Mendes",
      responsavelFisio: null, observacoes: "",
    },
    {
      id: "al_003", nome: "Marina Costa Ribeiro", dataNascimento: "1978-09-30",
      telefone: "(11) 97654-3322", email: "marina.ribeiro@email.com",
      endereco: "Rua Augusta, 1500 - São Paulo, SP", dataMatricula: "2022-01-15",
      status: "ativo", modalidade: "Pilates Aparelhos", instrutor: "Carla Mendes",
      responsavelFisio: "juliana", observacoes: "Pós-operatório de manguito rotador (ombro direito). Liberada para cargas leves.",
    },
    {
      id: "al_004", nome: "Pedro Almeida", dataNascimento: "1995-04-18",
      telefone: "(11) 96543-2211", email: "pedro.almeida@email.com",
      endereco: "Rua Oscar Freire, 300 - São Paulo, SP", dataMatricula: "2024-09-02",
      status: "inativo", modalidade: "Pilates Aparelhos", instrutor: "Carla Mendes",
      responsavelFisio: null, observacoes: "Trancou matrícula temporariamente.",
    },
    {
      id: "al_005", nome: "Renata Prado", dataNascimento: "1988-06-25",
      telefone: "(11) 95432-1100", email: "renata.prado@email.com",
      endereco: "Alameda Santos, 45 - São Paulo, SP", dataMatricula: "2023-11-30",
      status: "ativo", modalidade: "Pilates Aparelhos", instrutor: "Carla Mendes",
      responsavelFisio: "thais", observacoes: "Gestante (2º trimestre). Adaptação de exercícios de impacto.",
    },
  ];

  function montarPlano(id, alunoId, tipoPlano, horariosSemana, frequenciaSemanal, valorMensal, profissionalPadraoId, status = "ativo") {
    return {
      id, alunoId, tipoPlano, dataInicio: inicioPlano,
      dataFim: calcularDataFimPlano(tipoPlano, inicioPlano),
      frequenciaSemanal, horariosSemana, profissionalPadraoId: profissionalPadraoId || null,
      valorMensal, status,
    };
  }

  // planos de exemplo: só o de Pedro fica "cancelado" (matrícula trancada), então não
  // gera nenhuma aula (ver utils/aulas.js:garantirAulasGeradas, que só gera pra ativos).
  const planos = [
    montarPlano("pl_001", "al_001", "trimestral", [{ diaSemana: dow, horario: "08:00" }], "1x", 280, "thais"),
    montarPlano("pl_002", "al_002", "semestral", [{ diaSemana: dow, horario: "09:00" }, { diaSemana: dowAlt, horario: "09:00" }], "2x", 420, null),
    montarPlano("pl_003", "al_003", "trimestral", [{ diaSemana: dow, horario: "10:00" }], "1x", 280, "juliana"),
    montarPlano("pl_004", "al_004", "mensal", [{ diaSemana: dowAlt, horario: "18:00" }], "1x", 280, null, "cancelado"),
    montarPlano("pl_005", "al_005", "anual", [{ diaSemana: dow, horario: "19:00" }], "1x", 280, "thais"),
  ];

  const aulas = planos
    .filter((p) => p.status === "ativo")
    .reduce((acc, p) => [...acc, ...gerarAulasPlano(p)], []);

  const users = [
    { id: "admin", nome: "Administração", papel: "admin", senha: "1234" },
    { id: "thais", nome: "Thais", papel: "fisio", senha: "1234" },
    { id: "juliana", nome: "Juliana", papel: "fisio", senha: "1234" },
  ];

  return { users, alunos, planos, aulas, pagamentos: [] };
}
