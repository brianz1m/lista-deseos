"use client";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export default function Home() {
  const [deseos, setDeseos] = useState([]);
  const [persona, setPersona] = useState("");
  const [titulo, setTitulo] = useState("");
  const [enlace, setEnlace] = useState("");
  const [error, setError] = useState("");

  async function cargar() {
    const { data, error } = await supabase
      .from("deseos")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) setError(error.message);
    else setDeseos(data);
  }

  useEffect(() => {
    cargar();
  }, []);

  async function agregar(e) {
    e.preventDefault();
    if (!persona.trim() || !titulo.trim()) return;
    const { error } = await supabase.from("deseos").insert({
      persona: persona.trim(),
      titulo: titulo.trim(),
      enlace: enlace.trim() || null,
    });
    if (error) return setError(error.message);
    setTitulo("");
    setEnlace("");
    cargar();
  }

  async function alternarComprado(d) {
    await supabase.from("deseos").update({ comprado: !d.comprado }).eq("id", d.id);
    cargar();
  }

  async function eliminar(id) {
    await supabase.from("deseos").delete().eq("id", id);
    cargar();
  }

  const porPersona = deseos.reduce((acc, d) => {
    (acc[d.persona] ||= []).push(d);
    return acc;
  }, {});

  return (
    <main className="max-w-2xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">🎁 Lista de deseos familiar</h1>

      <form onSubmit={agregar} className="flex flex-col gap-2 mb-8">
        <input className="border rounded p-2" placeholder="¿Quién eres?"
          value={persona} onChange={(e) => setPersona(e.target.value)} />
        <input className="border rounded p-2" placeholder="¿Qué deseas?"
          value={titulo} onChange={(e) => setTitulo(e.target.value)} />
        <input className="border rounded p-2" placeholder="Enlace (opcional)"
          value={enlace} onChange={(e) => setEnlace(e.target.value)} />
        <button className="bg-blue-600 text-white rounded p-2">Agregar</button>
      </form>

      {error && <p className="text-red-600 mb-4">Error: {error}</p>}

      {Object.entries(porPersona).map(([nombre, lista]) => (
        <section key={nombre} className="mb-6">
          <h2 className="text-xl font-semibold mb-2">{nombre}</h2>
          <ul className="flex flex-col gap-2">
            {lista.map((d) => (
              <li key={d.id} className="flex items-center gap-2 border rounded p-2">
                <input type="checkbox" checked={d.comprado}
                  onChange={() => alternarComprado(d)} />
                <span className={d.comprado ? "line-through text-gray-400 flex-1" : "flex-1"}>
                  {d.titulo}
                </span>
                {d.enlace && (
                  <a href={d.enlace} target="_blank" rel="noreferrer"
                    className="text-blue-600 underline text-sm">ver</a>
                )}
                <button onClick={() => eliminar(d.id)} className="text-red-500">✕</button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}