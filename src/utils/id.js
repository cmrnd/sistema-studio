// gera um id único simples (ex: "al_x7g2k9p")
export function uid(prefix) { return prefix + "_" + Math.random().toString(36).slice(2, 9); }
