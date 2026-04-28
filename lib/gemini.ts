const PROMPT = `أنت مترجم لغة الإشارة. الصور التالية هي لقطات متتالية من كاميرا الويب، التُقطت خلال حوالي ثانيتين، لشخص يقوم بإيماءة بلغة الإشارة. حدد الإشارة أو العبارة القصيرة الأكثر احتمالًا التي يحاول إيصالها.

أجب فقط بالكلمة أو العبارة القصيرة باللغة العربية — بدون شرح، بدون علامات اقتباس، بدون مقدمات. إذا لم تستطع التعرف على الإشارة بثقة، أجب بعلامة استفهام واحدة فقط: ؟

أمثلة على الإجابات الصحيحة: مرحبًا، شكرًا، نعم، لا، أحبك، السلام عليكم، توقف، تعال.`;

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
  if (!apiKey) throw new GeminiError('لم يتم ضبط مفتاح API');
  if (frames.length === 0) throw new GeminiError('لا توجد صور للإرسال');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model,
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const parts: Array<Record<string, unknown>> = [{ text: PROMPT }];
  for (const frame of frames) {
    parts.push({ inline_data: { mime_type: 'image/jpeg', data: frame } });
  }

  const body = {
    contents: [{ parts }],
    generationConfig: { temperature: 0.2, maxOutputTokens: 40 },
  };

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new GeminiError('تعذّر الوصول إلى Gemini — تحقق من الإنترنت');
  }

  if (res.status === 401 || res.status === 403) {
    throw new GeminiError(
      'مفتاح API غير صالح — تحقق من ملف .env.local',
      res.status,
    );
  }
  if (res.status === 429) {
    throw new GeminiError(
      'تمهّل قليلًا — تجاوزت الطبقة المجانية لـ Gemini',
      res.status,
    );
  }
  if (!res.ok) {
    throw new GeminiError(`خطأ من Gemini (${res.status})`, res.status);
  }

  const json = (await res.json()) as GeminiResponse;
  const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
  return text;
}
