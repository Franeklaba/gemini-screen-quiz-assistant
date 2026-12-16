# Gemini Screen Quiz Assistant

Minimalistyczna wtyczka do Google Chrome (Manifest V3), która po wciśnięciu skrótu klawiszowego robi wycinek ekranu z pytaniem (jedno- lub wielokrotnego wyboru), wysyła go do Gemini API i wyświetla dyskretną podpowiedź w rogu strony (modyfikacja DOM), która automatycznie znika po kilku sekundach.

## Funkcje
- **Zero zależności** — czysty JavaScript (ES Modules), bez bundlerów i zewnętrznych bibliotek.
- **Minimalne uprawnienia** — `activeTab` + `scripting` (uruchamiana wyłącznie po wciśnięciu skrótu).
- **Wycinanie i skalowanie kadru (`CROP`, `MAX_WIDTH`)** — wysyła tylko środkowy fragment okna z pytaniem, oszczędzając tokeny i przyspieszając odpowiedź.
- **Opcjonalny kontekst (`src/context.txt`)** — własna baza pytań/odpowiedzi wysyłana w `systemInstruction` (dopasowywanie po treści odpowiedzi, odporne na tasowanie kolejności).

## Struktura projektu
```text
├── src/
│   ├── manifest.json          # Konfiguracja Manifest V3 i skrót klawiszowy
│   ├── background.js          # Service Worker: screenshot -> Gemini API -> DOM
│   ├── config_template.js     # Szablon konfiguracji (skopiuj jako config.js)
│   └── context.txt            # (Opcjonalnie) własny klucz odpowiedzi
└── test/
    └── index.html             # Przykładowa strona testowa w stylu eNauczania
```

## Instalacja i konfiguracja
1. Skopiuj `src/config_template.js` jako `src/config.js`, uzupełnij `API_KEY` (klucz z [Google AI Studio](https://aistudio.google.com/apikey)), `MODEL` (np. `gemini-3.8-flash` lub `gemini-4-hydrogen`) oraz `THINKING_LEVEL` (np. `low`).
2. *(Opcjonalnie)* Utwórz `src/context.txt` z bazą pytań w formacie `Pytanie => Poprawna odpowiedź`.
3. Otwórz w Chrome `chrome://extensions`, włącz **Tryb programisty** i kliknij **Załaduj rozpakowane**, wskazując folder z wtyczką (`src/`).
4. Skrót klawiszowy możesz zmienić w dowolnym momencie w `chrome://extensions/shortcuts`.

## Testowanie lokalne
Uruchom lokalny serwer w katalogu głównym repozytorium:
```bash
python3 -m http.server 8000
```
Następnie otwórz `http://localhost:8000/test/` w Chrome i wywołaj wtyczkę skrótem klawiszowym.
