// Login hoje é feito comparando a senha em texto puro contra a lista local
// de usuários — serve para demonstração, mas não deve ir para produção assim.
// Quando o backend (Supabase Auth) entrar, troque o corpo desta função por
// supabase.auth.signInWithPassword(...) — quem chama (LoginScreen) não muda.
export async function login(users, userId, senha) {
  const user = users.find((u) => u.id === userId);
  if (!user || user.senha !== senha) {
    throw new Error("Senha incorreta.");
  }
  return user;
}
