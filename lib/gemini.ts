const PROMPT = `You are a sign language interpreter. The following frames are sequential snapshots from a webcam, captured over about 2 seconds, of a person making a sign-language gesture. Identify the most likely sign or short phrase being communicated. Reply with ONLY the translated word or short phrase in plain English — no explanation, no quotation marks, no preamble. If you genuinely cannot tell, reply with a single question mark.`;

export class GeminiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'GeminiError';
    this.status = status;
  }
}

type GeminiResponse = {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
  }>;
};

export async function translateSign(
  frames: string[],
  apiKey: string,
  model = 'gemini-2.5-flash',
): Promise<string> {
  if (!apiKey) throw new GeminiError('No API key set');
  if (frames.length === 0) throw new GeminiError('No frames to send');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model,
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const parts: Array<Record<string, unknown>> = [{ text: PROMPT }];
  for (const frame of frames) {
    parts.push({ inline_data: { mime_type: 'image/jpeg', data: frame } });
  }

  const body = {
    contents: [{ parts }],
    generationConfig: { temperature: 0.2, maxOutputTokens: 30 },
  };

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new GeminiError("Can't reach Gemini — check your internet");
  }

  if (res.status === 401 || res.status === 403) {
    throw new GeminiError(
      'API key looks invalid — check it in settings',
      res.status,
    );
  }
  if (res.status === 429) {
    throw new GeminiError(
      "Slow down a bit — Gemini's free tier hit a limit",
      res.status,
    );
  }
  if (!res.ok) {
    throw new GeminiError(`Gemini error (${res.status})`, res.status);
  }

  const json = (await res.json()) as GeminiResponse;
  const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
  return text;
}
