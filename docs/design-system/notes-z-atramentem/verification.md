# Weryfikacja dokumentacji v1

Wykonano lokalnie 10.11.2026; aktualizacja v1.1 4.12.2026. Dokument pozostaje wersją do oceny.

## Aktualizacja v1.1 — 4.12.2026

Zakres: wyłącznie C20 „Wiersz aplikacji lub kandydatury” i C21 „Etap, Match Score i badge” po wdrożeniu hierarchii kolorów aplikacji. Pozostałe 28 rodzin pozostaje zapisem v1 z 10.11.2026.

- Zaktualizowano opisy anatomii, wariantów, tokenów, układu, typografii, zachowania, praktyk i dostępności w C20/C21. Usunięto nieaktualne zdanie, że lista kandydata nie pokazuje kolejnego kroku.
- Odświeżono zrzuty S23, S24, S25, S37 oraz wycinki E21 i E24 z bieżącej aplikacji. Manifest zawiera nowe SHA-256, wymiary i znacznik `revision`.
- Sprawdzono 1393 odwołania HTML: brak brakujących plików i kotwic. W Markdownie brak brakujących plików i kotwic.
- Dokument otwarty przez lokalny serwer HTTP: 1440, 390 i 320 CSS px bez poziomego przepełnienia. Wyszukiwarka zawęża indeks, a nowe obrazy i tabele renderują się poprawnie. Axe WCAG A/AA nie zgłosił naruszeń.
- `node docs/design-system/verify-kit.mjs` passed: 67 historycznych plików referencyjnych bez zmian. Pełne `npm run design-system:check` zatrzymuje się na historycznym `agent-kit`, który wymaga Node 24; środowisko używa Node 26.13.1.
- Bramka aplikacji z bieżącego zadania: formatowanie, lint, typecheck, 71 testów jednostkowych, pakiet, build i 50 scenariuszy Chromium — wszystko przeszło.
- Nie powtarzano pełnego audytu 30 rodzin ani testów czytnikiem ekranu. Starsze zrzuty S38/S39 pozostają historycznym kontekstem pracodawcy i nie są bieżącym wzorcem koloru.

Wyniki: [kontrola dokumentu](verification/document.json), [rejestr źródeł](evidence/source-annotations.json).

## Kompletność i spójność

- 30 rodzin × 11 obszarów: 330 sekcji kart, 398 unikalnych kotwic.
- 1386 odwołań HTML; lokalne cele HTML i Markdown istnieją.
- SHA-256 potwierdza 83 materiały wizualne. 29 plików aplikacji ujętych w rejestrze źródeł nie zmieniło się podczas dokumentowania. Kopie fontów są identyczne ze źródłami aplikacji.
- Sprawdzono zachowanie dokładnych wartości tokenów oraz identyfikatora stanu źródłowego.

Wyniki: [kontrola dokumentu](verification/document.json), [rejestr źródeł](evidence/source-annotations.json).

## Render i obsługa dokumentu

Chrome: 1440, 390 i 320 CSS px. Wszystkie karty mają widoczną strukturę i komplet 11 sekcji, bez poziomego przepełnienia całej strony. Szerokie tabele mają własny przewijany obszar.

Sprawdzono odnośniki, font, wczytanie ilustracji, wyszukiwanie (trafienie, brak wyników, wyczyszczenie), dostęp klawiaturą do indeksu i otwarcie bez serwera przez plik lokalny. Brak błędów skryptu i odpowiedzi HTTP 4xx/5xx w raporcie. Axe dla WCAG A/AA nie zgłosił naruszeń w tym dokumencie.

Osobny przegląd wizualny objął źródła wszystkich rodzin oraz reprezentatywne części gotowego dokumentu: okładkę, fundamenty, kontrast, wyszukiwanie, kartę oferty, arkusz aplikacji, pytania i końcowy rejestr. Skorygowano czytelność tekstu, zapis wartości technicznych i odstęp w nazwie na mobile. Ponownie uchwycono pustą listę zapisanych oraz popup przy widocznym polu, aby usunąć artefakty przechwycenia. E22/E31 opisano jako kolejne stany scenariusza.

Wyniki: [kontrola przeglądarkowa](verification/browser.json), [desktop](verification/desktop.png), [mobile](verification/mobile.png).

To weryfikacja dokumentacji. Nie oznacza pełnego audytu dostępności aplikacji, czytników ekranu ani wszystkich kombinacji stanów. Testy wymagane dla produktu pozostają oznaczone [T] w kartach.

## Bramka repozytorium

Wykonano `CI=1 PLAYWRIGHT_CHANNEL=chrome ./scripts/verify` z lokalnym Node.js 24.22.2:

- formatowanie, ESLint, TypeScript, build: wynik pozytywny;
- 27 testów jednostkowych i 34 scenariusze przeglądarkowe: wszystkie przeszły;
- integralność historycznego zestawu: 67 plików zgodnych, 6 testów renderera przeszło;
- pakiet bazowy: 120 ścieżek, zgodny rejestr plików i kolumn.

Build zgłasza istniejące nieblokujące uwagi o komentarzach adnotacji Zod i wielkości bundla. Nie dotyczą nowego dokumentu. Po końcowych korektach dokumentacyjnych powtórzono odpowiednie kontrole treści/renderu i formatowania; kod produktu nie był zmieniany.

Powyższa weryfikacja dokumentuje stan v1 sprzed publikacji; aktualizację v1.1 opisano wyżej. Wersja pozostaje v1.1 do oceny.
