"use client";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const colores = [
  "bg-rose-500",
  "bg-amber-500",
  "bg-emerald-500",
  "bg-sky-500",
  "bg-violet-500",
  "bg-pink-500",
];

function colorDe(nombre) {
  let h = 0;
  for (const c of nombre) h = (h * 31 + c.charCodeAt(0)) % colores.length;
  return colores[h];
}

export default function Home() {
  const [deseos, setDeseos] = useState([]);
  const [persona, setPersona] = useState("");
  const [titulo, setTitulo] = useState("");
  const [enlace, setEnlace] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);

  async function cargar() {
    const { data, error } = await supabase
      .from("deseos")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) setError(error.message);
    else setDeseos(data);
    setCargando(false);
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

  const comprados = deseos.filter((d) => d.comprado).length;

  const inputClase =
    "w-full rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-rose-300";

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <header className="mb-8 text-center">
        <div className="text-5xl mb-2">🎁</div>
        <h1 className="text-3xl font-bold tracking-tight">Lista de deseos familiar</h1>
        <p className="mt-1 text-stone-500">
          {deseos.length === 0
            ? "Agrega el primer deseo"
            : `${comprados} de ${deseos.length} deseos cumplidos`}
        </p>
      </header>

      <form
        onSubmit={agregar}
        className="mb-10 flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200"
      >
        <input
          className={inputClase}
          placeholder="¿Quién eres?"
          value={persona}
          onChange={(e) => setPersona(e.target.value)}
        />
        <input
          className={inputClase}
          placeholder="¿Qué deseas?"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
        />
        <input
          className={inputClase}
          placeholder="Enlace (opcional)"
          value={enlace}
          onChange={(e) => setEnlace(e.target.value)}
        />
        <button className="rounded-xl bg-rose-500 px-4 py-2.5 font-semibold text-white transition hover:bg-rose-600 active:scale-[0.99]">
          Agregar deseo
        </button>
      </form>

      {error && (
        <p className="mb-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
          Error: {error}
        </p>
      )}

      {cargando && <p className="text-center text-stone-400">Cargando…</p>}

      {!cargando && deseos.length === 0 && !error && (
        <p className="text-center text-stone-400">
          Todavía no hay deseos. ¡Anímate a agregar el primero!
        </p>
      )}

      <div className="flex flex-col gap-6">
        {Object.entries(porPersona).map(([nombre, lista]) => (
          <section
            key={nombre}
            className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200"
          >
            <div className="mb-4 flex items-center gap-3">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full text-lg font-bold text-white ${colorDe(nombre)}`}
              >
                {nombre.charAt(0).toUpperCase()}
              </div>
              <h2 className="text-xl font-semibold">{nombre}</h2>
              <span className="ml-auto text-sm text-stone-400">
                {lista.filter((d) => d.comprado).length}/{lista.length}
              </span>
            </div>

            <ul className="flex flex-col gap-2">
              {lista.map((d) => (
                <li
                  key={d.id}
                  className="flex items-center gap-3 rounded-xl bg-stone-50 px-3 py-2.5"
                >
                  <input
                    type="checkbox"
                    checked={d.comprado}
                    onChange={() => alternarComprado(d)}
                    className="h-5 w-5 cursor-pointer accent-emerald-500"
                  />
                  <span
                    className={`flex-1 ${d.comprado ? "text-stone-400 line-through" : ""}`}
                  >
                    {d.titulo}
                  </span>
                  {d.enlace && (
                    <a
                      href={d.enlace}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg bg-sky-100 px-2.5 py-1 text-sm font-medium text-sky-700 hover:bg-sky-200"
                    >
                      Ver
                    </a>
                  )}
                  <button
                    onClick={() => eliminar(d.id)}
                    className="rounded-lg px-2 py-1 text-stone-400 hover:bg-red-50 hover:text-red-500"
                    aria-label="Eliminar"
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}