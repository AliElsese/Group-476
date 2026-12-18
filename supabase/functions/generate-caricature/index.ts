// Supabase Edge Function: generate-caricature
// Deploy: supabase functions deploy generate-caricature
// Secret: supabase secrets set GEMINI_API_KEY=your_gemini_api_key

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const MODELS = [
  'gemini-2.5-flash-image',
  'gemini-2.0-flash-exp-image-generation',
];

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('GEMINI_API_KEY');
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'GEMINI_API_KEY is not configured in Supabase Secrets.' }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { imageBase64, mimeType = 'image/jpeg', visualPrompt, personalityTitle } = await req.json();

    if (!imageBase64 || !visualPrompt) {
      return new Response(
        JSON.stringify({ error: 'imageBase64 and visualPrompt are required.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const prompt = [
      'Transform the person in this photo into a joyful, expressive, high-quality humorous caricature portrait (warm illustrated editorial / Pixar-meets-caricature style).',
      'MOST IMPORTANT RULE: Strongly preserve the person\'s real facial identity and recognizable features (face shape, eyes, eyebrows, nose, smile, skin tone, hair or hijab, glasses if worn) so that classmates and teachers IMMEDIATELY recognize who this person is!',
      'Keep caricature exaggeration gentle, flattering, and fun — never distorted or unrecognizable.',
      `Personality vibe to express visually ("${personalityTitle || 'Fun Student'}"): ${visualPrompt}`,
      'Use warm, vibrant lighting, a clean expressive background that matches their personality, and square portrait framing (1:1). Do NOT include any text, letters, or watermarks in the image.',
    ].join('\n');

    let lastError = 'Unknown error';

    for (const model of MODELS) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inline_data: {
                    mime_type: mimeType,
                    data: imageBase64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            responseModalities: ['IMAGE', 'TEXT'],
          },
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        lastError = data?.error?.message || `HTTP ${response.status} from ${model}`;
        continue;
      }

      const parts = data?.candidates?.[0]?.content?.parts || [];
      const imagePart = parts.find((p: Record<string, unknown>) => p.inlineData || p.inline_data);
      const inline = imagePart?.inlineData || imagePart?.inline_data;

      if (inline?.data) {
        return new Response(
          JSON.stringify({
            imageBase64: inline.data,
            mimeType: inline.mimeType || inline.mime_type || 'image/png',
            model,
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      lastError = `Model ${model} returned no image data.`;
    }

    return new Response(
      JSON.stringify({ error: lastError }),
      { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
