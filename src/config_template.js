// Wklej swój klucz z Google AI Studio
export const API_KEY = '';

// modele np.: 'gemini-4-hydrogen', 'gemini-3.8-flash', 'gemini-3.5-flash-lite'
export const MODEL = '';

// Poziom rozumowania: 'low', 'medium', 'high'
export const THINKING_LEVEL = '';

// Maksymalny czas oczekiwania na odpowiedź modelu (w milisekundach)
export const TIMEOUT_MS = 90000;

// Czas wyświetlania odpowiedzi w DOM (w milisekundach)
export const DISPLAY_MS = 4000;

// Jakość zrzutu ekranu JPEG (1-100)
export const JPEG_QUALITY = 75;

// Maksymalna szerokość wysyłanego obrazu w px (768 = 1 kafelek Gemini, 1024 = wyższa ostrość)
export const MAX_WIDTH = 768;

// Wycinany prostokąt jako ułamki ekranu (0-1): od lewej (x), od góry (y), szerokość (w), wysokość (h)
// Ustaw null, aby wysyłać cały widoczny ekran
export const CROP = { x: 0.20, y: 0.10, w: 0.60, h: 0.75};
