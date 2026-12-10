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

function normalizar(link) {
  let l = (link || "").trim();
  if (!l) return "";
  if (!/^https?:\/\//i.test(l)) l = "https://" + l;
  try {
    const u = new URL(l);
    return u.hostname.includes(".") ? u.toString() : "";
  } catch {
    return "";
  }
}

async function buscarImagen(link) {
  try {
    const r = await fetch(`/api/preview?url=${encodeURIComponent(link)}`);
    const p = await r.json();
    return p.imagen || null;
  } catch {
    return null;
  }
}

function Avatar({ nombre, tam = "h-9 w-9", texto = "text-base" }) {
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full font-serif font-semibold text-white ring-2 ring-yellow-300/50 ${tam} ${texto} ${colorDe(nombre)}`}
    >
      {nombre.charAt(0).toUpperCase()}
    </div>
  );
}

export default function Home() {
  const [deseos, setDeseos] = useState([]);
  const [comentarios, setComentarios] = useState([]);
  const [persona, setPersona] = useState("");
  const [titulo, setTitulo] = useState("");
  const [enlace, setEnlace] = useState("");
  const [imagenManual, setImagenManual] = useState("");
  const [prevImg, setPrevImg] = useState(null);
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [abierto, setAbierto] = useState(null);
  const [textoCom, setTextoCom] = useState("");
  const [filtro, setFiltro] = useState(null);
  const [celebrar, setCelebrar] = useState(null);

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

  // Vista previa en vivo al escribir el link
  useEffect(() => {
    const l = normalizar(enlace);
    if (!l) {
      setPrevImg(null);
      setBuscando(false);
      return;
    }
    setBuscando(true);
    const t = setTimeout(async () => {
      setPrevImg(await buscarImagen(l));
      setBuscando(false);
    }, 700);
    return () => clearTimeout(t);
  }, [enlace]);

  async function agregar(e) {
    e.preventDefault();
    if (!persona.trim() || !titulo.trim() || enviando) return;
    setEnviando(true);
    setError("");

    const link = normalizar(enlace);
    let imagen = imagenManual.trim() || prevImg || null;
    if (!imagen && link) imagen = await buscarImagen(link);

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
    setImagenManual("");
    setPrevImg(null);
    cargar();
  }

  async function alternarComprado(d) {
    if (!d.comprado) {
      setCelebrar(d.id);
      setTimeout(() => setCelebrar(null), 1200);
    }
    setDeseos((prev) =>
      prev.map((x) => (x.id === d.id ? { ...x, comprado: !x.comprado } : x))
    );
    await supabase.from("deseos").update({ comprado: !d.comprado }).eq("id", d.id);
    cargar();
  }

  async function comentar(deseoId) {
    if (!persona.trim())
      return setError("Escribe tu nombre arriba para poder comentar");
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

  const nombres = Object.keys(porPersona);
  const visibles = Object.entries(porPersona).filter(
    ([n]) => !filtro || n === filtro
  );
  const comprados = deseos.filter((d) => d.comprado).length;
  const progreso = deseos.length ? Math.round((comprados / deseos.length) * 100) : 0;

  const inputClase =
    "w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white placeholder:text-white/40 focus:border-yellow-300/60 focus:outline-none focus:ring-2 focus:ring-yellow-300/20";

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      {/* Plátanos flotando de fondo */}
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        {[
          ["8%", "12%", "0s", "text-4xl"],
          ["88%", "20%", "1.5s", "text-5xl"],
          ["15%", "62%", "3s", "text-3xl"],
          ["80%", "70%", "2s", "text-4xl"],
          ["50%", "88%", "4s", "text-3xl"],
        ].map(([l, t, delay, size], i) => (
          <span
            key={i}
            className={`float-slow absolute opacity-[0.12] ${size}`}
            style={{ left: l, top: t, animationDelay: delay }}
          >
            🍌
          </span>
        ))}
      </div>

      <main className="relative mx-auto max-w-5xl px-5 pb-20 pt-12">
        {/* Cabecera */}
        <header className="fade-up mb-10 text-center">
          <img
            src="/monitos.png"
            alt="Dos monitos abrazados"
            className="wiggle mx-auto h-32 w-32 cursor-pointer rounded-full object-cover ring-4 ring-yellow-300/60 shadow-xl shadow-yellow-300/20"
          />
          <h1 className="mt-6 font-serif text-4xl font-semibold tracking-tight sm:text-6xl">
            Lista de deseos de{" "}
            <span className="bg-gradient-to-r from-yellow-200 to-amber-400 bg-clip-text text-transparent">
              pololitos
            </span>
          </h1>

          <div className="mx-auto mt-6 max-w-sm">
            <div className="mb-2 flex justify-between text-sm text-white/60">
              <span>
                {deseos.length === 0
                  ? "Agrega el primer deseo 🍌"
                  : `🍌 ${comprados} de ${deseos.length} cumplidos`}
              </span>
              {deseos.length > 0 && (
                <span className="text-yellow-300">{progreso}%</span>
              )}
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-yellow-300 to-amber-500 transition-all duration-700"
                style={{ width: `${progreso}%` }}
              />
            </div>
          </div>
        </header>

        {/* Formulario */}
        <form
          onSubmit={agregar}
          className="fade-up mb-10 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.05] shadow-2xl shadow-black/30 backdrop-blur"
          style={{ animationDelay: "0.1s" }}
        >
          <div className="grid gap-0 md:grid-cols-[1fr_220px]">
            <div className="flex flex-col gap-3 p-5 sm:p-6">
              <p className="font-serif text-xl">✨ Nuevo deseo</p>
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
                  {nombres.map((n) => (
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
              <input
                className={inputClase}
                placeholder="Pega el link del producto"
                value={enlace}
                onChange={(e) => setEnlace(e.target.value)}
              />
              <input
                className={inputClase}
                placeholder="URL de la imagen (opcional, si el link no la trae)"
                value={imagenManual}
                onChange={(e) => setImagenManual(e.target.value)}
              />
              <button
                disabled={enviando}
                className="rounded-xl bg-gradient-to-r from-yellow-300 to-amber-400 px-6 py-3 font-semibold text-stone-900 shadow-lg shadow-amber-500/20 transition hover:scale-[1.01] hover:brightness-105 active:scale-[0.98] disabled:opacity-60"
              >
                {enviando ? "Agregando…" : "Agregar a la lista 🍌"}
              </button>
            </div>

            {/* Vista previa en vivo */}
            <div className="flex min-h-40 items-center justify-center border-t border-white/10 bg-black/20 md:border-l md:border-t-0">
              {imagenManual.trim() || prevImg ? (
                <img
                  src={imagenManual.trim() || prevImg}
                  alt="Vista previa"
                  referrerPolicy="no-referrer"
                  className="slide-down h-full max-h-64 w-full object-cover"
                />
              ) : (
                <div className="p-4 text-center text-sm text-white/40">
                  <div className="mb-2 text-4xl">{buscando ? "🐒" : "🖼️"}</div>
                  {buscando
                    ? "Buscando la foto…"
                    : "Aquí verás la vista previa del producto"}
                </div>
              )}
            </div>
          </div>
        </form>

        {error && (
          <p className="mb-8 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            Error: {error}
          </p>
        )}

        {/* Filtros */}
        {nombres.length > 1 && (
          <div className="mb-8 flex flex-wrap items-center justify-center gap-2">
            <button
              onClick={() => setFiltro(null)}
              className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                !filtro
                  ? "bg-yellow-300 text-stone-900"
                  : "bg-white/10 text-white/70 hover:bg-white/20"
              }`}
            >
              Todos
            </button>
            {nombres.map((n) => (
              <button
                key={n}
                onClick={() => setFiltro(filtro === n ? null : n)}
                className={`flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-sm font-medium transition ${
                  filtro === n
                    ? "bg-yellow-300 text-stone-900"
                    : "bg-white/10 text-white/70 hover:bg-white/20"
                }`}
              >
                <Avatar nombre={n} tam="h-7 w-7" texto="text-xs" />
                {n}
              </button>
            ))}
          </div>
        )}

        {cargando && <p className="text-center text-white/40">Cargando…</p>}

        {!cargando && deseos.length === 0 && !error && (
          <div className="py-10 text-center text-white/40">
            <div className="mb-2 text-5xl">🐒</div>
            Todavía no hay deseos. ¡Agrega el primero!
          </div>
        )}

        {/* Listas por persona */}
        <div className="flex flex-col gap-14">
          {visibles.map(([nombre, lista]) => (
            <section key={nombre} className="fade-up">
              <div className="mb-5 flex items-center gap-3">
                <Avatar nombre={nombre} tam="h-12 w-12" texto="text-xl" />
                <h2 className="font-serif text-2xl">{nombre}</h2>
                <span className="ml-auto rounded-full bg-yellow-300/15 px-3 py-1 text-sm text-yellow-200">
                  🍌 {lista.filter((d) => d.comprado).length}/{lista.length}
                </span>
              </div>

              <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {lista.map((d, i) => {
                  const coms = comsDe(d.id);
                  return (
                    <li
                      key={d.id}
                      style={{ animationDelay: `${i * 60}ms` }}
                      className="fade-up group relative flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.05] shadow-lg shadow-black/20 transition duration-300 hover:-translate-y-1.5 hover:border-yellow-300/40 hover:shadow-2xl hover:shadow-yellow-300/10"
                    >
                      {/* Imagen */}
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-br from-amber-900/70 to-emerald-950">
                        {d.imagen ? (
                          <img
                            src={d.imagen}
                            alt={d.titulo}
                            referrerPolicy="no-referrer"
                            onError={(e) => (e.currentTarget.style.display = "none")}
                            className={`h-full w-full object-cover transition duration-700 group-hover:scale-110 ${
                              d.comprado ? "opacity-40 grayscale" : ""
                            }`}
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-6xl opacity-70 transition group-hover:scale-110">
                            🍌
                          </div>
                        )}

                        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />

                        {d.enlace && (
                          <a
                            href={d.enlace}
                            target="_blank"
                            rel="noreferrer"
                            className="absolute bottom-3 left-3 rounded-full bg-black/60 px-3 py-1 text-xs font-medium text-yellow-200 backdrop-blur transition hover:bg-yellow-300 hover:text-stone-900"
                          >
                            {sitioDe(d.enlace)} ↗
                          </a>
                        )}

                        {d.comprado && (
                          <span className="absolute left-3 top-3 rounded-full bg-yellow-300 px-3 py-1 text-xs font-bold text-stone-900 shadow">
                            ✓ Comprado
                          </span>
                        )}

                        {celebrar === d.id && (
                          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                            {[0, 1, 2, 3, 4, 5].map((n) => (
                              <span
                                key={n}
                                className="banana-fly absolute text-3xl"
                                style={{
                                  "--x": `${(n - 2.5) * 34}px`,
                                  animationDelay: `${n * 40}ms`,
                                }}
                              >
                                🍌
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Contenido */}
                      <div className="flex flex-1 flex-col gap-4 p-5">
                        <p
                          className={`font-serif text-lg leading-snug ${
                            d.comprado ? "text-white/40 line-through" : ""
                          }`}
                        >
                          {d.titulo}
                        </p>

                        <div className="mt-auto flex items-center gap-2">
                          <button
                            onClick={() => alternarComprado(d)}
                            className={`flex-1 rounded-xl px-3 py-2.5 text-sm font-semibold transition active:scale-95 ${
                              d.comprado
                                ? "bg-white/10 text-white/70 hover:bg-white/20"
                                : "bg-yellow-300 text-stone-900 hover:bg-yellow-200"
                            }`}
                          >
                            {d.comprado ? "↩ Deshacer" : "🍌 Marcar comprado"}
                          </button>
                          <button
                            onClick={() => {
                              setAbierto(abierto === d.id ? null : d.id);
                              setTextoCom("");
                            }}
                            className={`relative rounded-xl px-3.5 py-2.5 text-lg transition active:scale-95 ${
                              abierto === d.id
                                ? "bg-yellow-300/25"
                                : "bg-white/10 hover:bg-white/20"
                            }`}
                            aria-label="Comentarios"
                          >
                            💬
                            {coms.length > 0 && (
                              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[11px] font-bold text-white">
                                {coms.length}
                              </span>
                            )}
                          </button>
                        </div>

                        {/* Comentarios tipo chat */}
                        {abierto === d.id && (
                          <div className="slide-down rounded-2xl bg-black/25 p-3">
                            <div className="flex max-h-56 flex-col gap-2.5 overflow-y-auto pr-1">
                              {coms.length === 0 && (
                                <p className="py-3 text-center text-sm text-white/40">
                                  Sin comentarios todavía 🐒
                                </p>
                              )}
                              {coms.map((c) => {
                                const mio =
                                  c.autor.trim().toLowerCase() ===
                                  persona.trim().toLowerCase();
                                return (
                                  <div
                                    key={c.id}
                                    className={`flex items-end gap-2 ${
                                      mio ? "flex-row-reverse" : ""
                                    }`}
                                  >
                                    <Avatar
                                      nombre={c.autor}
                                      tam="h-7 w-7"
                                      texto="text-xs"
                                    />
                                    <div
                                      className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                                        mio
                                          ? "rounded-br-sm bg-yellow-300 text-stone-900"
                                          : "rounded-bl-sm bg-white/10"
                                      }`}
                                    >
                                      {!mio && (
                                        <p className="mb-0.5 text-xs font-semibold text-yellow-300">
                                          {c.autor}
                                        </p>
                                      )}
                                      {c.texto}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            <div className="mt-3 flex gap-2">
                              <input
                                className="min-w-0 flex-1 rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm text-white placeholder:text-white/40 focus:border-yellow-300/60 focus:outline-none"
                                placeholder="Escribe un comentario…"
                                value={textoCom}
                                onChange={(e) => setTextoCom(e.target.value)}
                                onKeyDown={(e) =>
                                  e.key === "Enter" && comentar(d.id)
                                }
                              />
                              <button
                                onClick={() => comentar(d.id)}
                                className="rounded-full bg-yellow-300 px-4 text-sm font-bold text-stone-900 transition hover:bg-yellow-200 active:scale-95"
                              >
                                ➤
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>

        <p className="mt-24 text-center text-sm text-white/30">
          🐒 Hecho con cariño por dos monitos 🐒
        </p>
      </main>
    </div>
  );
}