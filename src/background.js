import {
  API_KEY,
  MODEL,
  THINKING_LEVEL,
  TIMEOUT_MS,
  DISPLAY_MS,
  JPEG_QUALITY,
  MAX_WIDTH,
  CROP
} from './config.js';

const PROMPT = [
  'Na zrzucie ekranu znajduje się pytanie (jedno- lub wielokrotnego wyboru).',
  'Opcje odpowiedzi oznacz kolejnymi wielkimi literami alfabetu (A, B, C, D, E, ...) od góry, nawet jeśli na stronie nie mają wypisanych liter.',
  'Jeśli w instrukcji systemowej znajduje się baza pytań z kluczem odpowiedzi, najpierw poszukaj w niej tego pytania i dopasuj odpowiedź po jej TREŚCI (kolejność opcji na ekranie może być pomieszana).',
  'Jeśli pytania nie ma w bazie, rozwiąż je samodzielnie.',
  'Zwróć WYŁĄCZNIE wielkie litery poprawnych odpowiedzi ze zrzutu ekranu, rozdzielone przecinkiem i spacją (np. "B" albo "A, C").',
  'Bez żadnych wyjaśnień, kropek ani formatowania Markdown. Jeśli nie widać pytania lub nie znasz odpowiedzi, zwróć "?".'
].join(' ');

let busy = false;
let contextCache;

async function loadContext() {
  if (contextCache !== undefined) return contextCache;
  try {
    const res = await fetch(chrome.runtime.getURL('context.txt'));
    contextCache = res.ok ? (await res.text()).trim() : '';
  } catch {
    contextCache = '';
  }
  return contextCache;
}

function renderBadge(text, durationMs) {
  const id = '__ans_hint';
  let el = document.getElementById(id);

  if (!el) {
    el = document.createElement('div');
    el.id = id;
    Object.assign(el.style, {
      position: 'fixed',
      right: '12px',
      bottom: '10px',
      zIndex: '2147483647',
      pointerEvents: 'none',
      userSelect: 'none',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: '12px',
      lineHeight: '1',
      letterSpacing: '0.5px',
      color: 'rgba(128, 128, 128, 0.65)',
      background: 'transparent',
      padding: '2px 4px'
    });
    document.documentElement.appendChild(el);
  }

  clearTimeout(window.__ansHintTimer);
  el.textContent = text;

  if (durationMs > 0) {
    window.__ansHintTimer = setTimeout(() => el.remove(), durationMs);
  }
}

async function showBadge(tabId, text, durationMs = DISPLAY_MS) {
  await chrome.scripting.executeScript({
    target: { tabId },
    func: renderBadge,
    args: [text, durationMs]
  });
}

async function shrinkJpeg(dataUrl, maxWidth = MAX_WIDTH) {
  const raw = atob(dataUrl.slice(dataUrl.indexOf(',') + 1));
  const src = Uint8Array.from(raw, (c) => c.charCodeAt(0));
  const bmp = await createImageBitmap(new Blob([src], { type: 'image/jpeg' }));
  const sx = CROP ? Math.max(0, Math.round(bmp.width * CROP.x)) : 0;
  const sy = CROP ? Math.max(0, Math.round(bmp.height * CROP.y)) : 0;
  const sw = CROP
    ? Math.min(bmp.width - sx, Math.round(bmp.width * CROP.w))
    : bmp.width;
  const sh = CROP
    ? Math.min(bmp.height - sy, Math.round(bmp.height * CROP.h))
    : bmp.height;
  const scale = Math.min(1, maxWidth / sw);
  const canvas = new OffscreenCanvas(
    Math.round(sw * scale),
    Math.round(sh * scale)
  );
  canvas
    .getContext('2d')
    .drawImage(bmp, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  bmp.close();

  const blob = await canvas.convertToBlob({
    type: 'image/jpeg',
    quality: JPEG_QUALITY / 100
  });
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

async function askGemini(base64Jpeg) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
  const context = await loadContext();
  const payload = {
    contents: [
      {
        role: 'user',
        parts: [
          { text: PROMPT },
          { inlineData: { mimeType: 'image/jpeg', data: base64Jpeg } }
        ]
      }
    ],
    generationConfig: {
      thinkingConfig: { thinkingLevel: THINKING_LEVEL }
    }
  };
  if (context) {
    payload.systemInstruction = { parts: [{ text: context }] };
  }

  const res = await fetch(url, {
    method: 'POST',
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': API_KEY
    },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error('Gemini API error:', res.status, errText);
    throw new Error(String(res.status));
  }

  const data = await res.json();
  const parts = data.candidates?.[0]?.content?.parts ?? [];
  const answer = parts
    .filter((p) => !p.thought && typeof p.text === 'string')
    .map((p) => p.text)
    .join('')
    .trim();

  return answer || '?';
}

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'solve-question' || busy) return;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;

  if (!API_KEY || API_KEY === 'WPISZ_SWOJ_KLUCZ_API_GEMINI') {
    await showBadge(tab.id, '!key', DISPLAY_MS).catch(() => {});
    return;
  }

  busy = true;
  const keepAlive = setInterval(() => chrome.runtime.getPlatformInfo(), 20000);
  try {
    const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, {
      format: 'jpeg',
      quality: JPEG_QUALITY
    });
    await showBadge(tab.id, '·', TIMEOUT_MS);

    const base64 = await shrinkJpeg(dataUrl);
    const answer = await askGemini(base64);
    await showBadge(tab.id, answer, DISPLAY_MS);
  } catch (err) {
    console.error('Solve failed:', err);
    const code =
      err.name === 'TimeoutError'
        ? '!time'
        : /^\d{3}$/.test(err.message)
          ? `!${err.message}`
          : '!err';
    await showBadge(tab.id, code, DISPLAY_MS).catch(() => {});
  } finally {
    clearInterval(keepAlive);
    busy = false;
  }
});
