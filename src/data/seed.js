import { pad } from "../utils/date";

// dados de exemplo carregados quando não há nada salvo ainda — só alunos e
// horários fixos, pra testar a Agenda sem nenhum desmarque/reposição/contrato/
// pagamento fake já pré-carregado.
export function buildSeed() {
  const hoje = new Date();
  const mm = pad(hoje.getMonth() + 1);
  const dd = pad(hoje.getDate());
  const dow = hoje.getDay();
  const dowAlt = (dow + 2) % 7;

  const alunos = [
    {
      id: "al_001", nome: "Beatriz Lacerda", dataNascimento: `1990-${mm}-${dd}`,
      telefone: "(11) 98212-3344", email: "beatriz.lacerda@email.com",
      endereco: "Rua das Acácias, 120 - São Paulo, SP", dataMatricula: "2024-03-10",
      status: "ativo", modalidade: "Pilates Aparelhos", instrutor: "Carla Mendes",
      responsavelFisio: "thais", observacoes: "Histórico de hérnia de disco L4-L5. Evitar flexão lombar acentuada.",
      aulasFixas: [{ id: "af1", diaSemana: dow, horario: "08:00", duracao: 50 }],
      historicoReposicoes: [], reposicoesDisponiveis: 2,
    },
    {
      id: "al_002", nome: "Henrique Tavares", dataNascimento: "1985-11-02",
      telefone: "(11) 99876-1212", email: "h.tavares@email.com",
      endereco: "Av. Paulista, 900 - São Paulo, SP", dataMatricula: "2023-07-22",
      status: "ativo", modalidade: "Pilates Aparelhos", instrutor: "Carla Mendes",
      responsavelFisio: null, observacoes: "",
      aulasFixas: [
        { id: "af2", diaSemana: dow, horario: "09:00", duracao: 50 },
        { id: "af3", diaSemana: dowAlt, horario: "09:00", duracao: 50 },
      ],
      historicoReposicoes: [], reposicoesDisponiveis: 0,
    },
    {
      id: "al_003", nome: "Marina Costa Ribeiro", dataNascimento: "1978-09-30",
      telefone: "(11) 97654-3322", email: "marina.ribeiro@email.com",
      endereco: "Rua Augusta, 1500 - São Paulo, SP", dataMatricula: "2022-01-15",
      status: "ativo", modalidade: "Pilates Aparelhos", instrutor: "Carla Mendes",
      responsavelFisio: "juliana", observacoes: "Pós-operatório de manguito rotador (ombro direito). Liberada para cargas leves.",
      aulasFixas: [{ id: "af4", diaSemana: dow, horario: "10:00", duracao: 50 }],
      historicoReposicoes: [], reposicoesDisponiveis: 1,
    },
    {
      id: "al_004", nome: "Pedro Almeida", dataNascimento: "1995-04-18",
      telefone: "(11) 96543-2211", email: "pedro.almeida@email.com",
      endereco: "Rua Oscar Freire, 300 - São Paulo, SP", dataMatricula: "2024-09-02",
      status: "inativo", modalidade: "Pilates Aparelhos", instrutor: "Carla Mendes",
      responsavelFisio: null, observacoes: "Trancou matrícula temporariamente.",
      aulasFixas: [{ id: "af5", diaSemana: dowAlt, horario: "18:00", duracao: 50 }],
      historicoReposicoes: [], reposicoesDisponiveis: 0,
    },
    {
      id: "al_005", nome: "Renata Prado", dataNascimento: "1988-06-25",
      telefone: "(11) 95432-1100", email: "renata.prado@email.com",
      endereco: "Alameda Santos, 45 - São Paulo, SP", dataMatricula: "2023-11-30",
      status: "ativo", modalidade: "Pilates Aparelhos", instrutor: "Carla Mendes",
      responsavelFisio: "thais", observacoes: "Gestante (2º trimestre). Adaptação de exercícios de impacto.",
      aulasFixas: [{ id: "af6", diaSemana: dow, horario: "19:00", duracao: 50 }],
      historicoReposicoes: [], reposicoesDisponiveis: 0,
    },
  ];

  const users = [
    { id: "admin", nome: "Administração", papel: "admin", senha: "1234" },
    { id: "thais", nome: "Thais", papel: "fisio", senha: "1234" },
    { id: "juliana", nome: "Juliana", papel: "fisio", senha: "1234" },
  ];

  // `presencas`: status oficial de cada aula (presença/falta/desmarcou/...),
  // registrado exclusivamente pela tela Presenças — fonte única da verdade
  // consumida pela Agenda e por qualquer outra tela que precise desse status.
  return { users, alunos, contratos: [], pagamentos: [], exceptions: {}, presencas: {} };
}
