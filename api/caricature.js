const OPENROUTER_IMAGE_MODELS = [
  'google/gemini-2.5-flash-image',
  'google/gemini-3.1-flash-image-preview',
];

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: 'OPENROUTER_API_KEY is not configured on Vercel.' });
  }

  try {
    const { photoDataUrl, personalityTitle, visualPrompt, email, groupCode } = req.body || {};
    if (!photoDataUrl) {
      return res.status(400).json({ error: 'photoDataUrl is required.' });
    }

    // Server-side guard: check Supabase so an existing email CANNOT regenerate a 2nd AI image,
    // and enforce a hard group cap (30 AI portraits max) to protect OpenRouter credits!
    const sbUrl = process.env.VITE_SUPABASE_URL;
    const sbKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
    if (sbUrl && sbKey) {
      const sbHeaders = { apikey: sbKey, Authorization: `Bearer ${sbKey}` };
      const cleanEmail = (email || '').trim().toLowerCase();
      const cleanGroup = (groupCode || '').trim().toUpperCase();

      if (cleanEmail && cleanGroup) {
        const dupRes = await fetch(
          `${sbUrl}/rest/v1/students?select=caricature_photo_url,caricature_mode&email=eq.${encodeURIComponent(cleanEmail)}&group_code=eq.${encodeURIComponent(cleanGroup)}&limit=1`,
          { headers: sbHeaders }
        );
        if (dupRes.ok) {
          const rows = await dupRes.json();
          if (rows?.[0]?.caricature_mode === 'ai' && rows?.[0]?.caricature_photo_url) {
            return res.status(200).json({ dataUrl: rows[0].caricature_photo_url, cached: true });
          }
        }
      }

      if (cleanGroup) {
        const countRes = await fetch(
          `${sbUrl}/rest/v1/students?select=id&group_code=eq.${encodeURIComponent(cleanGroup)}&caricature_mode=eq.ai`,
          { headers: sbHeaders }
        );
        if (countRes.ok) {
          const existingAiRows = await countRes.json();
          if (Array.isArray(existingAiRows) && existingAiRows.length >= 30) {
            return res.status(429).json({ error: 'AI generation cap reached for this group.' });
          }
        }
      }
    }

    const prompt = [
      'Transform the person in this photo into a joyful, expressive, high-quality humorous caricature portrait (vibrant Pixar-meets-editorial illustration style).',
      'MOST IMPORTANT RULE: Strongly preserve the person\'s real facial identity and recognizable features (face shape, eyes, eyebrows, nose, smile, skin tone, hair or hijab, glasses if worn) so that classmates immediately recognize who this person is!',
      'Keep caricature exaggeration gentle, flattering, and fun — never distorted or unrecognizable.',
      `Personality vibe to express visually ("${personalityTitle || 'Fun Student'}"): ${visualPrompt || 'cheerful energetic Front-End developer student, modern vibrant lighting'}`,
      'Square portrait framing (1:1), vibrant modern dark-studio/colorful lighting, expressive background. Do NOT include any text, letters, or watermarks in the image.',
    ].join('\n');

    let lastError = 'Unknown OpenRouter error';

    for (const model of OPENROUTER_IMAGE_MODELS) {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://group-476.vercel.app',
          'X-Title': 'Front-476 Memories',
        },
        body: JSON.stringify({
          model,
          modalities: ['image', 'text'],
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: prompt },
                { type: 'image_url', image_url: { url: photoDataUrl } },
              ],
            },
          ],
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        lastError = data?.error?.message || `HTTP ${response.status}`;
        continue;
      }

      const msg = data?.choices?.[0]?.message;
      const fromImages =
        msg?.images?.[0]?.image_url?.url ||
        msg?.images?.[0]?.url ||
        (typeof msg?.images?.[0] === 'string' ? msg.images[0] : null);

      if (fromImages) {
        return res.status(200).json({ dataUrl: fromImages, model });
      }

      if (Array.isArray(msg?.content)) {
        const imgPart = msg.content.find((p) => p?.type === 'image_url' && p?.image_url?.url);
        if (imgPart?.image_url?.url) {
          return res.status(200).json({ dataUrl: imgPart.image_url.url, model });
        }
      }

      lastError = `Model ${model} returned no image.`;
    }

    return res.status(502).json({ error: lastError });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Internal server error' });
  }
}
