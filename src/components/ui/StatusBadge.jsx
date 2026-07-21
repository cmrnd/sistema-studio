import { Badge } from "./Badge";

// Badge pré-configurado a partir de um status conhecido (fixa, pago, ativo, etc.)
export function StatusBadge({ status }) {
  const map = {
    fixa: { tone: "sage", label: "Aula fixa" },
    desmarcada: { tone: "danger", label: "Desmarcada" },
    reposicao: { tone: "accent", label: "Reposição" },
    horario_alterado: { tone: "accent", label: "Horário alterado" },
    ativo: { tone: "success", label: "Ativo" },
    inativo: { tone: "neutral", label: "Inativo" },
    pago: { tone: "success", label: "Pago" },
    pendente: { tone: "accent", label: "Pendente" },
  };
  const cfg = map[status] || { tone: "neutral", label: status };
  return <Badge tone={cfg.tone}>{cfg.label}</Badge>;
}
