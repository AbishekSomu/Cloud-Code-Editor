const languageIds = new Set([50, 51, 54, 62, 71]);
const maxBodySize = 100 * 1024;

export const maxDuration = 30;

export default async function handler(request) {
  if (request.method !== "POST") {
    return Response.json({ message: "Method not allowed" }, { status: 405 });
  }

  const rapidApiKey = process.env.RAPIDAPI_KEY;
  const rapidApiHost = process.env.RAPIDAPI_HOST;
  if (!rapidApiKey || !rapidApiHost) {
    return Response.json(
      { message: "Code execution service is not configured on Vercel." },
      { status: 503 }
    );
  }

  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).length > maxBodySize) {
      return Response.json({ message: "Request body is too large." }, { status: 413 });
    }

    const payload = JSON.parse(rawBody);
    if (
      typeof payload.source_code !== "string" ||
      payload.source_code.length > maxBodySize ||
      !languageIds.has(Number(payload.language_id))
    ) {
      return Response.json({ message: "Invalid code execution request." }, { status: 400 });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);
    let upstream;
    try {
      upstream = await fetch(
        `https://${rapidApiHost}/submissions?base64_encoded=false&wait=true`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-RapidAPI-Host": rapidApiHost,
            "X-RapidAPI-Key": rapidApiKey,
          },
          body: JSON.stringify({
            source_code: payload.source_code,
            language_id: Number(payload.language_id),
          }),
          signal: controller.signal,
        }
      );
    } finally {
      clearTimeout(timeout);
    }

    const body = await upstream.text();
    return new Response(body, {
      status: upstream.status,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  } catch (error) {
    if (error.name === "AbortError") {
      return Response.json(
        { message: "The code execution service timed out. Try again or run a smaller program." },
        { status: 504 }
      );
    }
    return Response.json(
      { message: error.message || "Code execution failed." },
      { status: 502 }
    );
  }
}
