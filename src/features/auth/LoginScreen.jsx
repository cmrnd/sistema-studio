import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { C } from "../../theme";
import { PAPEL_LABEL } from "../../constants";
import { Card, Field, Button, GlobalStyle } from "../../components/ui";
import { inputStyle } from "../../theme";
import { useAuth } from "../../context/AuthContext";
import logo from "../../assets/logo-juliana-barros.png";

// tela de login: escolher usuário da lista, depois digitar a senha
export function LoginScreen({ users }) {
  const { login } = useAuth();
  const [selected, setSelected] = useState(null);
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");

  async function tentarEntrar() {
    if (!selected) return;
    try {
      await login(selected.id, senha);
    } catch (e) {
      setErro(e.message || "Senha incorreta.");
    }
  }

  return (
    <div className="ss-body" style={{ minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <GlobalStyle />
      <div style={{ width: 400, maxWidth: "100%" }}>
        <div style={{ textAlign: "center", marginBottom: 26 }}>
          <img src={logo} alt="Logo Juliana Barros" style={{ width: 46, height: 46, borderRadius: 12, margin: "0 auto 12px", display: "block", objectFit: "cover" }} />
          <h1 className="ss-display" style={{ fontSize: 21, fontWeight: 700, color: C.ink, margin: 0 }}>Sistema do Studio</h1>
          <p style={{ fontSize: 13, color: C.inkSoft, marginTop: 4 }}>Agenda, alunos, fisio, contratos e financeiro</p>
        </div>

        <Card>
          {!selected ? (
            <>
              <p className="ss-body" style={{ fontSize: 12.5, fontWeight: 600, color: C.inkSoft, marginBottom: 12 }}>QUEM É VOCÊ?</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {users.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => { setSelected(u); setErro(""); }}
                    className="ss-row"
                    style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", borderRadius: 10, border: `1px solid ${C.borderSoft}`, background: "#fff", cursor: "pointer", textAlign: "left" }}
                  >
                    <div style={{ width: 34, height: 34, borderRadius: "50%", background: C.sageSoft, color: "#3F4A3D", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 13 }}>
                      {u.nome.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13.5, color: C.ink }}>{u.nome}</div>
                      <div style={{ fontSize: 11.5, color: C.inkSoft }}>{PAPEL_LABEL[u.papel]}</div>
                    </div>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div>
              <button type="button" onClick={() => { setSelected(null); setSenha(""); setErro(""); }} style={{ display: "flex", alignItems: "center", gap: 5, background: "none", border: "none", color: C.inkSoft, fontSize: 12.5, marginBottom: 14, cursor: "pointer", padding: 0 }}>
                <ArrowLeft size={13} /> trocar usuário
              </button>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
                <div style={{ width: 38, height: 38, borderRadius: "50%", background: C.sageSoft, color: "#3F4A3D", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 14 }}>
                  {selected.nome.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14.5 }}>{selected.nome}</div>
                  <div style={{ fontSize: 11.5, color: C.inkSoft }}>{PAPEL_LABEL[selected.papel]}</div>
                </div>
              </div>
              <Field label="Senha">
                <input
                  autoFocus type="password" className="ss-input" style={inputStyle} value={senha}
                  onChange={(e) => { setSenha(e.target.value); setErro(""); }}
                  onKeyDown={(e) => { if (e.key === "Enter") tentarEntrar(); }}
                />
              </Field>
              {erro && <p style={{ color: C.danger, fontSize: 12.5, marginTop: -6, marginBottom: 12 }}>{erro}</p>}
              <Button onClick={tentarEntrar} full>Entrar</Button>
            </div>
          )}
        </Card>
        <p style={{ textAlign: "center", fontSize: 11.5, color: C.inkSoft, marginTop: 14 }}>
          Login simples para uso interno do studio · senha de demonstração: 1234
        </p>
      </div>
    </div>
  );
}
