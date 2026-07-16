// Adaptador de persistência. Hoje fala com localStorage; quando o backend
// (Supabase) entrar, só o corpo destas duas funções muda — quem chama
// (dbService) e o resto do app não precisam saber onde os dados moram.
export async function readItem(key) {
  const raw = localStorage.getItem(key);
  return raw ? JSON.parse(raw) : null;
}

export async function writeItem(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}