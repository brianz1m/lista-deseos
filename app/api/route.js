function meta(html, prop) {
  const a = new RegExp(
    `<meta[^>]+(?:property|name)=["']${prop}["'][^>]*content=["']([^"']*)["']`,
    "i"
  );
  const b = new RegExp(
    `<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${prop}["']`,
    "i"
  );
  const m = html.match(a) || html.match(b);
  return m ? m[1].replace(/&amp;/g, "&") : null;
}

function esPrivado(host) {
  return (
    host === "localhost" ||
    host.endsWith(".local") ||
    /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)
  );
}

async function directo(u) {
  const res = await fetch(u.toString(), {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36",
      "Accept-Language": "es,en;q=0.8",
    },
    signal: AbortSignal.timeout(6000),
    redirect: "follow",
  });
  const html = (await res.text()).slice(0, 300000);
  const img =
    meta(html, "og:image") ||
    meta(html, "og:image:secure_url") ||
    meta(html, "twitter:image");
  return img ? new URL(img, res.url).toString() : null;
}

async function respaldo(u) {
  const res = await fetch(
    `https://api.microlink.io/?url=${encodeURIComponent(u.toString())}`,
    { signal: AbortSignal.timeout(6000) }
  );
  if (!res.ok) return null;

  const data = await res.json();
  return typeof data?.data?.image?.url === "string"
    ? data.data.image.url
    : null;
}