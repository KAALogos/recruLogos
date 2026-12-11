# recruLogos

Pilotaż rozmowy rekrutacyjnej w SLO nr 5 STO w Milanówku. Aplikacja statyczna obsługuje przebieg ćwiczenia, cztery ścieżki, dwa tryby i zegar prowadzącego.

## Uruchomienie

Otwórz `index.html` przez serwer HTTP. Na przykład `python -m http.server 8000` w katalogu aplikacji, a następnie `http://localhost:8000/`.

Panel prowadzącego ma adres `?view=teacher`, a widok projektora `?view=projector`. Panel prowadzącego zawiera odnośniki do czterech tras w obu trybach. Projektor pobiera stan zegara z drugiej karty w tej samej przeglądarce. Uczniowie przechodzą dalej na sygnał prowadzącego.

## Materiały i ankieta

Wersja elektroniczna otwiera materiały w szkolnym Google Workspace. Informacje i pytania dodatkowe prowadzący podaje z osobnych kart po wysłuchaniu odpowiedzi ucznia. Robocze notatki w wersji elektronicznej pozostają w tej karcie do końca ćwiczenia.

`survey-links.js` wiąże trzy etapy ankiety z przydziałem, np. `1A/analog/old`, `1A/analog/r1` i `1A/analog/r2`. Przy braku linku aplikacja wyświetla informację o niedostępnym formularzu. Po uruchomieniu ankiet na koncie szkolnym do tego pliku trafiają wyłącznie adresy formularzy dla respondentów, z ograniczeniem dostępu do domeny `slo5.edu.pl`.
