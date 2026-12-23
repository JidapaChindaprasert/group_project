export default async function handler(req, res) {
  const backendUrl = process.env.BACKEND_URL;

  if (!backendUrl) {
    return res.status(500).json({
      error: "BACKEND_URL environment variable is not configured"
    });
  }

  const prefix = typeof req.query.prefix === "string" ? req.query.prefix : "api";
  const pathValue = req.query.path;
  const path = Array.isArray(pathValue)
    ? pathValue.join("/")
    : (typeof pathValue === "string" ? pathValue : "");

  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(req.query)) {
    if (key === "prefix" || key === "path") continue;
    if (Array.isArray(value)) {
      value.forEach(item => query.append(key, item));
    } else if (typeof value === "string") {
      query.append(key, value);
    }
  }

  const targetPath = path ? `/${prefix}/${path}` : `/${prefix}`;
  const queryString = query.toString();
  const targetUrl = `${backendUrl.replace(/\/$/, "")}${targetPath}${queryString ? `?${queryString}` : ""}`;

  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (!value || ["host", "content-length", "connection"].includes(key.toLowerCase())) continue;
    headers.set(key, Array.isArray(value) ? value.join(", ") : value);
  }

  let body;
  if (!["GET", "HEAD"].includes(req.method || "")) {
    const chunks = [];
    for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    body = Buffer.concat(chunks);
  }

  try {
    const response = await fetch(targetUrl, {
      method: req.method,
      headers,
      body: body && body.length ? body : undefined
    });

    res.status(response.status);

    for (const [key, value] of response.headers.entries()) {
      if (["content-length", "transfer-encoding", "connection"].includes(key.toLowerCase())) continue;
      res.setHeader(key, value);
    }

    if (req.method === "HEAD") return res.end();

    const responseBody = Buffer.from(await response.arrayBuffer());
    return res.send(responseBody);
  } catch (error) {
    console.error("Vercel backend proxy error:", error);
    return res.status(502).json({
      error: "Unable to reach backend",
      target: targetUrl
    });
  }
}
