import { Loader2 } from "lucide-react";
import { C } from "../../theme";
import { GlobalStyle } from "../ui";

// tela exibida enquanto os dados ainda estão sendo carregados
export function LoadingScreen() {
  return (
    <div style={{ minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <GlobalStyle />
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, color: C.inkSoft }}>
        <Loader2 size={22} className="ss-mono" style={{ animation: "spin 1s linear infinite" }} />
        <style>{"@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}"}</style>
        <span className="ss-body" style={{ fontSize: 13 }}>Carregando dados do studio...</span>
      </div>
    </div>
  );
}
