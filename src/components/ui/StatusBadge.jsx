import { Badge } from "./Badge";

// Badge pré-configurado a partir de um status conhecido (fixa, pago, ativo, etc.)
export function StatusBadge({ status }) {
  const map = {
    ativo: { tone: "success", label: "Ativo" },
    inativo: { tone: "neutral", label: "Inativo" },
    encerrado: { tone: "neutral", label: "Encerrado" },
    cancelado: { tone: "danger", label: "Cancelado" },
    pago: { tone: "success", label: "Pago" },
    pendente: { tone: "accent", label: "Pendente" },
  };
  const cfg = map[status] || { tone: "neutral", label: status };
  return <Badge tone={cfg.tone}>{cfg.label}</Badge>;
}
