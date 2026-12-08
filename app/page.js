"use client";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const colores = [
  "bg-amber-700",
  "bg-emerald-700",
  "bg-orange-700",
  "bg-lime-700",
  "bg-rose-700",
  "bg-teal-700",
];

function colorDe(nombre) {
  let h = 0;
  for (const c of nombre) h = (h * 31 + c.charCodeAt(0)) % colores.length;
  return colores[h];
}

function sitioDe(url) {
  try {
    return new URL(url).hostname.replace("www.", "");
  } catch {
    return "";
  }
}

export default function Home() {
  const [deseos, setDeseos] = useState([]);
  const [persona, setPersona] = useState("");
  const [titulo, setTitulo] = useState("");
  const [enlace, setEnlace] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [comentarios, setComentarios] = useState([]);
  const [abierto, setAbierto] = useState(null);
  const [textoCom, setTextoCom] = useState("");

  async function cargar() {
    const { data, error } = await supabase
      .from("deseos")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) setError(error.message);
    else setDeseos(data);

    const { data: com } = await supabase
      .from("comentarios")
      .select("*")
      .order("created_at", { ascending: true });
    if (com) setComentarios(com);

    setCargando(false);
  }

  useEffect(() => {
    setPersona(localStorage.getItem("persona") || "");
    cargar();
  }, []);

  async function agregar(e) {
    e.preventDefault();
    if (!persona.trim() || !titulo.trim() || enviando) return;
    setEnviando(true);
    setError("");

    let link = enlace.trim();
    if (link && !/^https?:\/\//i.test(link)) link = "https://" + link;

    let imagen = null;
    if (link) {
      try {
        const r = await fetch(`/api/preview?url=${encodeURIComponent(link)}`);
        const p = await r.json();
        imagen = p.imagen || null;
      } catch {}
    }

    const { error } = await supabase.from("deseos").insert({
      persona: persona.trim(),
      titulo: titulo.trim(),
      enlace: link || null,
      imagen,
    });
    setEnviando(false);
    if (error) return setError(error.message);
    setTitulo("");
    setEnlace("");
    cargar();
  }

  async function alternarComprado(d) {
    await supabase.from("deseos").update({ comprado: !d.comprado }).eq("id", d.id);
    cargar();
  }

  async function comentar(deseoId) {
    if (!persona.trim()) return setError("Escribe tu nombre arriba para poder comentar");
    if (!textoCom.trim()) return;
    setError("");
    const { error } = await supabase.from("comentarios").insert({
      deseo_id: deseoId,
      autor: persona.trim(),
      texto: textoCom.trim(),
    });
    if (error) return setError(error.message);
    setTextoCom("");
    cargar();
  }

  const comsDe = (id) => comentarios.filter((c) => c.deseo_id === id);

  const porPersona = deseos.reduce((acc, d) => {
    (acc[d.persona] ||= []).push(d);
    return acc;
  }, {});

  const comprados = deseos.filter((d) => d.comprado).length;

  const inputClase =
    "w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white placeholder:text-white/40 focus:border-yellow-300/60 focus:outline-none focus:ring-2 focus:ring-yellow-300/20";

  return (
    <main className="mx-auto max-w-4xl px-5 pb-20 pt-14">
      {/* Cabecera */}
      <header className="mb-12 text-center">
        <img
          src="/monitos.png"
          alt="Dos monitos abrazados"
          className="mx-auto h-32 w-32 rounded-full object-cover ring-4 ring-yellow-300/60 shadow-lg shadow-yellow-300/10"
        />
        <h1 className="mt-6 font-serif text-5xl font-semibold tracking-tight sm:text-6xl">
          Lista de deseos de pololitos
        </h1>
        <div className="mx-auto mt-5 h-px w-24 bg-gradient-to-r from-transparent via-yellow-300/70 to-transparent" />
        <p className="mt-5 text-white/60">
          {deseos.length === 0
            ? "Agrega el primer deseo 🍌"
            : `🍌 ${comprados} de ${deseos.length} deseos cumplidos`}
        </p>
      </header>

      {/* Formulario */}
      <form
        onSubmit={agregar}
        className="mb-14 rounded-3xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur sm:p-6"
      >
        <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
          <input
            className={inputClase}
            placeholder="¿Nombre?"
            list="nombres"
            value={persona}
            onChange={(e) => {
              setPersona(e.target.value);
              localStorage.setItem("persona", e.target.value);
            }}
          />
          <datalist id="nombres">
            {Object.keys(porPersona).map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
          <input
            className={inputClase}
            placeholder="¿Qué vas a pedir?"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
          />
        </div>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <input
            className={inputClase}
            placeholder="Link"
            value={enlace}
            onChange={(e) => setEnlace(e.target.value)}
          />
          <button
            disabled={enviando}
            className="shrink-0 rounded-xl bg-yellow-300 px-6 py-3 font-semibold text-stone-900 transition hover:bg-yellow-200 active:scale-[0.98] disabled:opacity-60"
          >
            {enviando ? "Agregando…" : "Agregar 🍌"}
          </button>
        </div>
      </form>

      {error && (
        <p className="mb-8 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          Error: {error}
        </p>
      )}

      {cargando && <p className="text-center text-white/40">Cargando…</p>}

      {!cargando && deseos.length === 0 && !error && (
        <p className="text-center text-white/40">
          Todavía no hay deseos. ¡Anímate a agregar el primero!
        </p>
      )}

      {/* Listas por persona */}
      <div className="flex flex-col gap-14">
        {Object.entries(porPersona).map(([nombre, lista]) => (
          <section key={nombre}>
            <div className="mb-5 flex items-center gap-3">
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-full font-serif text-xl font-semibold text-white ring-2 ring-yellow-300/50 ${colorDe(nombre)}`}
              >
                {nombre.charAt(0).toUpperCase()}
              </div>
              <h2 className="font-serif text-2xl">{nombre}</h2>
              <span className="ml-auto text-sm text-yellow-300/80">
                🍌 {lista.filter((d) => d.comprado).length}/{lista.length}
              </span>
            </div>

            <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {lista.map((d) => (
                <li
                  key={d.id}
                  className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] transition hover:border-yellow-300/40"
                >
                  {/* Imagen */}
                  <div className="relative h-44 w-full overflow-hidden bg-gradient-to-br from-amber-900/60 to-emerald-950">
                    {d.imagen ? (
                      <img
                        src={d.imagen}
                        alt={d.titulo}
                        referrerPolicy="no-referrer"
                        onError={(e) => (e.currentTarget.style.display = "none")}
                        className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${d.comprado ? "grayscale opacity-50" : ""}`}
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-5xl opacity-70">
                        🍌
                      </div>
                    )}
                    {d.comprado && (
                      <span className="absolute left-3 top-3 rounded-full bg-yellow-300 px-3 py-1 text-xs font-semibold text-stone-900">
                        ✓ Comprado
                      </span>
                    )}
                  </div>

                  {/* Contenido */}
                  <div className="flex flex-1 flex-col gap-3 p-4">
                    <p
                      className={`font-medium leading-snug ${d.comprado ? "text-white/40 line-through" : ""}`}
                    >
                      {d.titulo}
                    </p>
                    <div className="mt-auto flex items-center justify-between gap-2">
                      {d.enlace ? (
                        <a
                          href={d.enlace}
                          target="_blank"
                          rel="noreferrer"
                          className="truncate text-sm text-yellow-300 hover:underline"
                        >
                          {sitioDe(d.enlace)} ↗
                        </a>
                      ) : (
                        <span />
                      )}
                      <button
                        onClick={() => alternarComprado(d)}
                        className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                          d.comprado
                            ? "bg-white/10 text-white/70 hover:bg-white/20"
                            : "bg-yellow-300/15 text-yellow-200 hover:bg-yellow-300/25"
                        }`}
                      >
                        {d.comprado ? "Deshacer" : "Marcar comprado"}
                      </button>
                    </div>

                    {/* Comentarios */}
                    <div className="border-t border-white/10 pt-3">
                      <button
                        onClick={() => {
                          setAbierto(abierto === d.id ? null : d.id);
                          setTextoCom("");
                        }}
                        className="text-xs text-white/50 hover:text-white/80"
                      >
                        💬 {comsDe(d.id).length} comentario(s)
                      </button>

                      {abierto === d.id && (
                        <div className="mt-3 flex flex-col gap-2">
                          {comsDe(d.id).map((c) => (
                            <p
                              key={c.id}
                              className="rounded-lg bg-white/5 px-3 py-2 text-sm"
                            >
                              <span className="font-semibold text-yellow-300">
                                {c.autor}:{" "}
                              </span>
                              {c.texto}
                            </p>
                          ))}
                          <div className="flex gap-2">
                            <input
                              className="min-w-0 flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:outline-none"
                              placeholder="Ej: ya lo compré / mejor otro color"
                              value={textoCom}
                              onChange={(e) => setTextoCom(e.target.value)}
                              onKeyDown={(e) =>
                                e.key === "Enter" && comentar(d.id)
                              }
                            />
                            <button
                              onClick={() => comentar(d.id)}
                              className="rounded-lg bg-yellow-300 px-3 text-sm font-semibold text-stone-900"
                            >
                              Enviar
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <p className="mt-20 text-center text-sm text-white/30">
        🐒 Hecho con cariño para mi pololita y pololito 🐒
      </p>
    </main>
  );
}