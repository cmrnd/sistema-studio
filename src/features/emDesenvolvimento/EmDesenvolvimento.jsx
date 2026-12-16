import { Construction } from "lucide-react";
import { Card, EmptyState, SectionTitle } from "../../components/ui";

// tela provisória para submenus que já existem na navegação mas ainda não têm
// funcionalidade (Despesas do studio, Lista de fisioterapeutas)
export function EmDesenvolvimento({ titulo, subtitle }) {
  return (
    <div className="ss-fade">
      <SectionTitle subtitle={subtitle}>{titulo}</SectionTitle>
      <Card>
        <EmptyState icon={Construction} text="Em desenvolvimento" />
      </Card>
    </div>
  );
}
