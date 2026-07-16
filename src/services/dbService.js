import { STORAGE_KEY } from "../constants";
import { buildSeed } from "../data/seed";
import { readItem, writeItem } from "./storage";

// Ponto único de leitura/escrita dos dados do studio (alunos, contratos,
// pagamentos, agenda, usuários). Toda a UI depende só destas duas funções —
// quando o Supabase entrar, elas passam a fazer chamadas às tabelas em vez
// de ler/gravar localStorage, sem precisar tocar em nenhuma tela.
export async function loadDb() {
  const saved = await readItem(STORAGE_KEY);
  return saved || buildSeed();
}

export async function saveDb(db) {
  await writeItem(STORAGE_KEY, db);
}
