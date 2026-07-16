import { Badge } from "./Badge";

// Badge pré-configurado a partir de um status conhecido (fixa, pago, ativo, etc.)
export function StatusBadge({ status }) {
  const map = {
    fixa: { tone: "sage", label: "Aula fixa" },
    desmarcada: { tone: "danger", label: "Desmarcada" },
    remanejada: { tone: "neutral", label: "Remanejada" },
    reposicao: { tone: "accent", label: "Reposição" },
    ativo: { tone: "success", label: "Ativo" },
    inativo: { tone: "neutral", label: "Inativo" },
    pago: { tone: "success", label: "Pago" },
    pendente: { tone: "accent", label: "Pendente" },
  };
  const cfg = map[status] || { tone: "neutral", label: status };
  return <Badge tone={cfg.tone}>{cfg.label}</Badge>;
}
