
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function SupabaseTest() {
  const [status, setStatus] = useState("Checking connection...");
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    async function testConnection() {
      const { data, error } = await supabase
        .from("products")
        .select("id");

      if (error) {
        setStatus("Connection failed: " + error.message);
      } else {
        setStatus("Supabase connected successfully!");
        setCount(data.length);
      }
    }

    testConnection();
  }, []);

  return (
    <main style={{
      padding: "50px",
      background: "#111",
      color: "#d6b36a",
      minHeight: "100vh"
    }}>
      <h1>Dolphin Aquarium</h1>
      <h2>Supabase Connection Test</h2>
      <p>{status}</p>

      {count !== null && (
        <p>Products found: {count}</p>
      )}
    </main>
  );
}
