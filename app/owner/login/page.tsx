
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function OwnerLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    router.replace("/owner");
  }

  return (
    <main style={{
      minHeight: "100vh",
      background: "#11110f",
      color: "#d6b36a",
      display: "grid",
      placeItems: "center",
      padding: 20
    }}>
      <form onSubmit={handleLogin} style={{
        width: "100%",
        maxWidth: 400,
        padding: 35,
        border: "1px solid #8d713e",
        borderRadius: 12,
        background: "#191916"
      }}>
        <h1 style={{fontFamily: "Georgia", fontSize: 30}}>
          DOLPHIN AQUARIUM
        </h1>
        <p style={{color: "#aaa"}}>Owner Portal Login</p>

        <label>Email address</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={inputStyle}
        />

        <label>Password</label>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={inputStyle}
        />

        {error && <p style={{color: "#ff7777"}}>{error}</p>}

        <button disabled={loading} style={buttonStyle}>
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>
    </main>
  );
}

const inputStyle = {
  display: "block",
  width: "100%",
  padding: 12,
  margin: "10px 0 20px",
  background: "#252520",
  color: "white",
  border: "1px solid #76613d",
  borderRadius: 5
};

const buttonStyle = {
  width: "100%",
  padding: 14,
  background: "#c8a45d",
  color: "#111",
  border: 0,
  borderRadius: 5,
  cursor: "pointer",
  fontWeight: "bold" as const
};
