import { isSupabaseConfigured, supabase } from '../lib/supabase';

const OPENROUTER_IMAGE_MODELS = [
  'google/gemini-2.5-flash-image',
  'google/gemini-3.1-flash-image-preview',
];

const GEMINI_MODELS = [
  'gemini-2.5-flash-image',
  'gemini-3.1-flash-image',
];

/**
 * Compress uploaded photo/selfie to a clean JPEG so it uploads fast & crisp.
 */
export function compressImageFile(file, maxDimension = 768, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Pixel-level Cartoon / Caricature Renderer (local engine):
 * 1. Gentle caricature lens bulge in the center (gives playful big-head/expressive caricature feel
 *    while keeping the student's real face 100% recognizable!).
 * 2. Smooth color quantization (cel-shading / illustrated posterize effect) + vibrant warmth.
 * 3. Sobel edge detection to draw crisp comic ink outlines around eyes, eyebrows, smile, hair, and clothes!
 * 4. Youthful comic sunburst + halftone dots + sticker badges + bottom title banner.
 */
function createCartoonCaricatureCanvas(photoDataUrl, personality) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const workSize = 440;
      const srcCanvas = document.createElement('canvas');
      srcCanvas.width = workSize;
      srcCanvas.height = workSize;
      const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });

      // Center-crop image into square
      const minSide = Math.min(img.width, img.height);
      const sx = (img.width - minSide) / 2;
      const sy = (img.height - minSide) / 2;

      // Slight pre-smooth + vibrant boost before cel-shading
      srcCtx.filter = 'saturate(1.25) contrast(1.08)';
      srcCtx.drawImage(img, sx, sy, minSide, minSide, 0, 0, workSize, workSize);
      srcCtx.filter = 'none';

      const raw = srcCtx.getImageData(0, 0, workSize, workSize);
      const srcData = raw.data;

      // Step A: Gentle Caricature Bulge Warp (subtle playful magnification at face center)
      const warped = new Uint8ClampedArray(srcData.length);
      const cx = workSize * 0.5;
      const cy = workSize * 0.48;
      const maxR = workSize * 0.46;
      const strength = 0.22; // gentle, flattering caricature pop

      for (let y = 0; y < workSize; y++) {
        for (let x = 0; x < workSize; x++) {
          const dx = x - cx;
          const dy = y - cy;
          const dist = Math.sqrt(dx * dx + dy * dy);
          let u = x;
          let v = y;

          if (dist < maxR && dist > 0) {
            const norm = dist / maxR;
            const factor = Math.pow(norm, 1 + strength) / norm;
            u = cx + dx * factor;
            v = cy + dy * factor;
          }

          const ix = Math.max(0, Math.min(workSize - 1, Math.round(u)));
          const iy = Math.max(0, Math.min(workSize - 1, Math.round(v)));
          const dstIdx = (y * workSize + x) * 4;
          const sIdx = (iy * workSize + ix) * 4;

          warped[dstIdx] = srcData[sIdx];
          warped[dstIdx + 1] = srcData[sIdx + 1];
          warped[dstIdx + 2] = srcData[sIdx + 2];
          warped[dstIdx + 3] = 255;
        }
      }

      // Step B: Fast 3x3 box blur for smooth painted regions
      const smooth = new Uint8ClampedArray(warped.length);
      const gray = new Float32Array(workSize * workSize);

      for (let y = 1; y < workSize - 1; y++) {
        for (let x = 1; x < workSize - 1; x++) {
          let r = 0, g = 0, b = 0;
          for (let ky = -1; ky <= 1; ky++) {
            for (let kx = -1; kx <= 1; kx++) {
              const p = ((y + ky) * workSize + (x + kx)) * 4;
              r += warped[p];
              g += warped[p + 1];
              b += warped[p + 2];
            }
          }
          r = r / 9;
          g = g / 9;
          b = b / 9;

          const idx = (y * workSize + x) * 4;
          smooth[idx] = r;
          smooth[idx + 1] = g;
          smooth[idx + 2] = b;
          smooth[idx + 3] = 255;
          gray[y * workSize + x] = 0.299 * r + 0.587 * g + 0.114 * b;
        }
      }

      // Step C: Cel-Shading Posterization + Sobel Comic Ink Outlines
      const outData = srcCtx.createImageData(workSize, workSize);
      const out = outData.data;
      const levels = 7; // smooth cartoon color bands

      for (let y = 1; y < workSize - 1; y++) {
        for (let x = 1; x < workSize - 1; x++) {
          const i = y * workSize + x;
          const idx = i * 4;

          // Sobel gradient for ink line detection
          const gx =
            -gray[i - workSize - 1] + gray[i - workSize + 1] +
            -2 * gray[i - 1] + 2 * gray[i + 1] +
            -gray[i + workSize - 1] + gray[i + workSize + 1];

          const gy =
            -gray[i - workSize - 1] - 2 * gray[i - workSize] - gray[i - workSize + 1] +
            gray[i + workSize - 1] + 2 * gray[i + workSize] + gray[i + workSize + 1];

          const edgeMag = Math.sqrt(gx * gx + gy * gy);

          // Quantize color smoothly (cel-shaded illustration look)
          let r = Math.round((smooth[idx] / 255) * levels) * (255 / levels);
          let g = Math.round((smooth[idx + 1] / 255) * levels) * (255 / levels);
          let b = Math.round((smooth[idx + 2] / 255) * levels) * (255 / levels);

          // Blend 35% original smooth tone so skin tones stay natural & recognizable
          r = r * 0.65 + smooth[idx] * 0.35;
          g = g * 0.65 + smooth[idx + 1] * 0.35;
          b = b * 0.65 + smooth[idx + 2] * 0.35;

          // Apply dark comic ink outline on strong edges
          if (edgeMag > 88) {
            const inkStrength = Math.min(0.88, (edgeMag - 88) / 110);
            r = r * (1 - inkStrength) + 30 * inkStrength;
            g = g * (1 - inkStrength) + 27 * inkStrength;
            b = b * (1 - inkStrength) + 75 * inkStrength;
          }

          out[idx] = Math.min(255, Math.max(0, r));
          out[idx + 1] = Math.min(255, Math.max(0, g));
          out[idx + 2] = Math.min(255, Math.max(0, b));
          out[idx + 3] = 255;
        }
      }

      srcCtx.putImageData(outData, 0, 0);

      // Step D: Compose Final Youthful Comic Caricature Poster (760x760)
      const size = 760;
      const finalCanvas = document.createElement('canvas');
      finalCanvas.width = size;
      finalCanvas.height = size;
      const ctx = finalCanvas.getContext('2d');

      // Vibrant comic gradient background
      const bgGrad = ctx.createLinearGradient(0, 0, size, size);
      bgGrad.addColorStop(0, '#FFE26A');
      bgGrad.addColorStop(0.5, '#FF8FA3');
      bgGrad.addColorStop(1, '#8B5CF6');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, size, size);

      // Comic sunburst rays from center
      ctx.save();
      ctx.translate(size / 2, size / 2 - 20);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      const rays = 16;
      for (let r = 0; r < rays; r++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        const a1 = (r * 2 * Math.PI) / rays;
        const a2 = a1 + Math.PI / rays;
        ctx.arc(0, 0, size * 0.8, a1, a2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Comic halftone dots along corners
      ctx.fillStyle = 'rgba(30, 27, 75, 0.12)';
      for (let y = 18; y < size; y += 24) {
        for (let x = 18; x < size; x += 24) {
          ctx.beginPath();
          ctx.arc(x, y, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Rotated Polaroid / Comic Panel Frame around the toonified caricature
      ctx.save();
      ctx.translate(size / 2, size / 2 - 15);
      ctx.rotate(-0.03);

      // Offset comic drop shadow
      ctx.fillStyle = '#1E1B4B';
      ctx.beginPath();
      ctx.roundRect(-258, -268, 536, 560, 34);
      ctx.fill();

      // White polaroid/comic frame
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(-270, -280, 536, 560, 34);
      ctx.fill();
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#1E1B4B';
      ctx.stroke();

      // Draw toonified caricature portrait inside
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-242, -252, 480, 456, 22);
      ctx.clip();
      ctx.drawImage(srcCanvas, -242, -252, 480, 456);
      ctx.restore();

      // Crisp inner comic outline
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1E1B4B';
      ctx.beginPath();
      ctx.roundRect(-242, -252, 480, 456, 22);
      ctx.stroke();

      // Polaroid bottom caption text
      ctx.fillStyle = '#1E1B4B';
      ctx.font = 'bold 30px Cairo, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(personality?.title || 'نجم الدفعة ✨', -2, 242);

      ctx.restore();

      // Playful Personality Sticker Badges floating at corners
      const emojis = (personality?.badges || ['✨', '⚡', '🎨', '💛'])
        .map((b) => b.split(' ')[0])
        .slice(0, 4);
      const stickerSpots = [
        [92, 95],
        [668, 105],
        [92, 650],
        [668, 645],
      ];
      emojis.forEach((em, idx) => {
        const [x, y] = stickerSpots[idx % stickerSpots.length];
        ctx.save();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(x, y, 42, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#1E1B4B';
        ctx.stroke();
        ctx.font = '44px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(em, x, y + 3);
        ctx.restore();
      });

      resolve(finalCanvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(photoDataUrl);
    img.src = photoDataUrl;
  });
}

async function callDirectGeminiImage(base64Data, mimeType, personality) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) return null;

  const prompt = [
    'Transform the person in this photo into a joyful, expressive, high-quality humorous caricature portrait (vibrant Pixar-meets-comic illustration style).',
    'MOST IMPORTANT RULE: Strongly preserve the person\'s real facial identity and recognizable features (face shape, eyes, eyebrows, nose, smile, skin tone, hair or hijab, glasses if worn) so classmates immediately recognize them!',
    `Personality vibe to express visually ("${personality?.title || 'Fun Student'}"): ${personality?.visualPrompt || 'cheerful energetic student'}`,
    'Square portrait framing (1:1), vibrant youthful colors, expressive background. No text or watermarks.',
  ].join('\n');

  for (const model of GEMINI_MODELS) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inline_data: { mime_type: mimeType, data: base64Data } },
              ],
            },
          ],
          generationConfig: { responseModalities: ['IMAGE', 'TEXT'] },
        }),
      });
      if (!res.ok) continue;
      const data = await res.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const imagePart = parts.find((p) => p.inlineData || p.inline_data);
      const inline = imagePart?.inlineData || imagePart?.inline_data;
      if (inline?.data) {
        const outMime = inline.mimeType || inline.mime_type || 'image/png';
        return `data:${outMime};base64,${inline.data}`;
      }
    } catch {
      continue;
    }
  }
  return null;
}

async function callOpenRouterCaricature(photoDataUrl, personality) {
  const apiKey = import.meta.env.VITE_OPENROUTER_API_KEY;
  if (!apiKey) return null;

  const prompt = [
    'Transform the person in this photo into a joyful, expressive, high-quality humorous caricature portrait (vibrant Pixar-meets-editorial illustration style).',
    'MOST IMPORTANT RULE: Strongly preserve the person\'s real facial identity and recognizable features (face shape, eyes, eyebrows, nose, smile, skin tone, hair or hijab, glasses if worn) so that classmates immediately recognize who this person is!',
    'Keep caricature exaggeration gentle, flattering, and fun — never distorted or unrecognizable.',
    `Personality vibe to express visually ("${personality?.title || 'Fun Student'}"): ${personality?.visualPrompt || 'cheerful energetic Front-End developer student, modern vibrant lighting'}`,
    'Square portrait framing (1:1), vibrant modern dark-studio/colorful lighting, expressive background. Do NOT include any text, letters, or watermarks in the image.',
  ].join('\n');

  for (const model of OPENROUTER_IMAGE_MODELS) {
    try {
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': typeof window !== 'undefined' ? window.location.origin : 'https://group-476.vercel.app',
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

      if (!res.ok) {
        console.warn(`OpenRouter ${model} HTTP ${res.status}`);
        continue;
      }

      const data = await res.json();
      const msg = data?.choices?.[0]?.message;

      // Standard OpenRouter image response format: message.images[0].image_url.url
      const fromImages =
        msg?.images?.[0]?.image_url?.url ||
        msg?.images?.[0]?.url ||
        (typeof msg?.images?.[0] === 'string' ? msg.images[0] : null);
      if (fromImages) return fromImages;

      // Alternative multimodal content array format
      if (Array.isArray(msg?.content)) {
        const imgPart = msg.content.find((p) => p?.type === 'image_url' && p?.image_url?.url);
        if (imgPart?.image_url?.url) return imgPart.image_url.url;
      }
    } catch (err) {
      console.warn(`OpenRouter ${model} error:`, err);
    }
  }
  return null;
}

async function callColabServer(base64Data, personality) {
  const colabUrl = (import.meta.env.VITE_COLAB_API_URL || '').replace(/\/+$/, '');
  if (!colabUrl) return null;

  try {
    const res = await fetch(`${colabUrl}/generate-caricature`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageBase64: base64Data,
        visualPrompt: personality?.visualPrompt || '',
        personalityTitle: personality?.title || '',
        strength: 0.48,
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.imageBase64) {
      const outMime = data.mimeType || 'image/png';
      return `data:${outMime};base64,${data.imageBase64}`;
    }
  } catch (err) {
    console.warn('Colab server unavailable:', err);
  }
  return null;
}

async function callVercelCaricatureApi(photoDataUrl, personality, meta = {}) {
  try {
    const res = await fetch('/api/caricature', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        photoDataUrl,
        personalityTitle: personality?.title || '',
        visualPrompt: personality?.visualPrompt || '',
        email: meta.email || '',
        groupCode: meta.groupCode || '',
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.dataUrl || null;
  } catch {
    return null;
  }
}

/**
 * Generates a caricature merging the student's real photo with their personality answers:
 * 1) Tries secure Vercel Serverless API `/api/caricature` (OPENROUTER_API_KEY stays 100% hidden on server!).
 * 2) Tries direct OpenRouter (`VITE_OPENROUTER_API_KEY`) for local Vite dev testing.
 * 3) Tries Google Colab / Supabase Edge Function / Gemini fallback.
 * 4) Falls back to local Canvas caricature engine.
 */
export async function generateCaricature({ photoDataUrl, studentName, email, groupCode, personality }) {
  const [header, base64Data] = photoDataUrl.split(',');
  const mimeMatch = header?.match(/data:(.*?);base64/);
  const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';

  // 1. Secure Vercel Serverless Route (Production)
  if (photoDataUrl) {
    const vercelImg = await callVercelCaricatureApi(photoDataUrl, personality, { email, groupCode });
    if (vercelImg) {
      return { dataUrl: vercelImg, mode: 'ai' };
    }
  }

  // 2. Direct OpenRouter (Local dev convenience)
  if (photoDataUrl && import.meta.env.VITE_OPENROUTER_API_KEY) {
    const orImg = await callOpenRouterCaricature(photoDataUrl, personality);
    if (orImg) {
      return { dataUrl: orImg, mode: 'ai' };
    }
  }

  // 2. Free Google Colab GPU Server (if configured)
  if (base64Data && import.meta.env.VITE_COLAB_API_URL) {
    const colabImg = await callColabServer(base64Data, personality);
    if (colabImg) {
      return { dataUrl: colabImg, mode: 'ai' };
    }
  }

  // 2. Supabase Edge Function (Production AI)
  if (isSupabaseConfigured && supabase && base64Data) {
    try {
      const { data, error } = await supabase.functions.invoke('generate-caricature', {
        body: {
          imageBase64: base64Data,
          mimeType,
          studentName,
          personalityTitle: personality.title,
          visualPrompt: personality.visualPrompt,
        },
      });
      if (!error && data?.imageBase64) {
        const outMime = data.mimeType || 'image/png';
        return {
          dataUrl: `data:${outMime};base64,${data.imageBase64}`,
          mode: 'ai',
        };
      }
    } catch (err) {
      console.warn('Edge function fallback:', err);
    }
  }

  // 2. Optional direct Gemini API key in local .env
  if (base64Data && import.meta.env.VITE_GEMINI_API_KEY) {
    const directUrl = await callDirectGeminiImage(base64Data, mimeType, personality);
    if (directUrl) {
      return { dataUrl: directUrl, mode: 'ai' };
    }
  }

  // 3. Built-in Cel-Shaded Cartoon Caricature Engine (works 100% locally!)
  const cartoonUrl = await createCartoonCaricatureCanvas(photoDataUrl, personality);
  return {
    dataUrl: cartoonUrl,
    mode: 'fallback',
  };
}
