# Wyspa Królika 🐰

Przytulna gra edukacyjna (PWA) dla dzieci: królik chodzi po wyspie i pomaga mieszkańcom.

- **Lisica Ruda** – liczenie przedmiotów do 100 (koszyczki po 10)
- **Żabka Kumka** – kolejność liczb, porównywanie, uzupełnianie ciągów
- **Wiewiórka Pestka** – dodawanie i odejmowanie w sklepie + sklep z ubrankami
- **Sowa Mądrala** – ortografia: ó/u, ż/rz, h/ch

Polski lektor (synteza mowy urządzenia), monety i gwiazdki, 3 poziomy trudności rosnące automatycznie, zapis postępu w przeglądarce.

## Uruchomienie
Wystarczy dowolny serwer statyczny (np. GitHub Pages) – pliki w katalogu głównym.
Lokalnie: `python3 -m http.server` i otwórz `http://localhost:8000`.
Na iPadzie/iPhonie: Safari → Udostępnij → „Dodaj do ekranu początkowego” – działa jak aplikacja, także offline.


## Wersja 3D
Świat 3D (Three.js) w stylu plastikowych zabawek: lewe kółko – chodzenie, różowy przycisk – skok (przytrzymaj w powietrzu, żeby szybować), dymek 💬 – rozmowa. Przeciągnij palcem po prawej stronie ekranu, żeby obrócić kamerę. Na wyspie są 3 ukryte gwiazdki do zdobycia skokami.

Kod świata: `src/w3d.js`, budowanie: `npm install && npm run build` (tworzy `game3d.js`). Logika zadań, dialogów i sklepu: `core.js`.
