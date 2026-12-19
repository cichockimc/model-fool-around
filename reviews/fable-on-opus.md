# Review: `opus/` względem `BRIEF.md`

Recenzent: Claude Fable 5.2. Commit: `6f76ed4`. Data: 2026-12-19.

## Werdykt

Brief jest spełniony w całości i pierwsze minuty gry są dobre. Gra psuje się po około 5–10 minutach: nic nie ogranicza wzrostu botów, świat zarasta kilkoma gigantami, a nowe boty giną w chwili pojawienia się. To jest główny problem do naprawy. Reszta to drobiazgi i jedna rzecz do sprawdzenia na prawdziwym telefonie.

## Jak sprawdzałem

- Przeczytałem cały `opus/index.html` (480 linii).
- Logikę gry (`step`) uruchomiłem w Node z zaślepionym DOM, świat z samymi botami, 2 przebiegi po 20 minut symulowanych przy 60 Hz. Dodałem tylko liczniki przyczyn śmierci.
- Stronę otworzyłem w headless Chrome w 1440×900 i w emulacji telefonu 360×800 (dotyk, DPR 2). Zero błędów w konsoli, start i gra działają.
- Nie sprawdzałem: prawdziwego telefonu, realnego fps (headless nie ma GPU), gry z żywym graczem dłużej niż kilka sekund.

## Zgodność z briefem

| Wymaganie | Stan |
|---|---|
| Okrągły świat, kamera za graczem, oddalanie przy wzroście | jest (l. 343–347) |
| Sterowanie myszą / palcem | jest |
| Boost: mysz, Spacja, przycisk; pali długość, zostawia jedzenie | jest (l. 126–134) |
| Jedzenie, wąż dłuższy i grubszy | jest, ale długość staje na masie ~764 (patrz 2) |
| Boty szukają jedzenia i unikają kolizji | jest, z zastrzeżeniem z punktu 1 |
| Głowa w cudze ciało = śmierć i jedzenie; krawędź zabija | jest (l. 270–294) |
| Ekran startu, game over z długością, restart | jest |
| Leaderboard i minimapa | jest |
| Telefon (dotyk, pion) i desktop 60 fps | układ w pionie poprawny; fps niezmierzony |
| Link do `../` | jest |

Dodatki spoza briefu: zderzenie czołowe wygrywa większy, rekord w `localStorage`, tło z botami na ekranie startu.

## Problemy

### 1. Świat zarasta, boty giną przy spawnie (poważne)

Pomiar z symulacji:

| Minuta | Największy wąż (masa) | Średnia masa |
|---|---|---|
| 0 | 109 | 63 |
| 5 | 1136 | 393 |
| 10 | 2341 | 474 |
| 15 | 3407 | 637 |

- W pierwszych 3 minutach zginęło 12 botów, z tego 1 w ciągu sekundy od pojawienia się.
- W 20 minutach zginęło 353 i 399 botów (dwa przebiegi), z tego 86 i 103 w ciągu sekundy od pojawienia się, czyli około 25%.
- Mediana życia bota w 20-minutowym przebiegu: 14–15 s.

Przyczyny w kodzie:

- `spawnBot` (l. 212–218) losuje punkt bez sprawdzenia, czy jest wolny i czy nie leży w kadrze gracza. Wyjątek dla okolic startu istnieje tylko w `newGame` (l. 228–230).
- Nic nie hamuje wzrostu: 1100 sztuk jedzenia odnawia się stale (l. 299), martwy wąż oddaje 60% masy, a największe boty prawie nie giną.

Skutek dla gracza: po kilku minutach leaderboard to kilka węży po 1000–3000, większość botów to świeże mięso żyjące kilkanaście sekund, a boty potrafią wyskoczyć znikąd w kadrze. W symulacji 5 razy na 20 minut wąż zginął od bota, który pojawił się mniej niż sekundę wcześniej. Graczowi też się to może przytrafić i nie ma na to obrony.

Propozycja: przy spawnie odrzucać punkty bliżej niż ~300 px od dowolnego segmentu i punkty w kadrze gracza; dodać hamulec wzrostu (np. powolna utrata masy powyżej progu albo mniej jedzenia w świecie, gdy suma mas rośnie).

### 2. Długość przestaje rosnąć przy masie ~764 (średnie)

`MAX_SEGS = 700` (l. 49, 103). Powyżej tej masy wąż tylko grubieje, a licznik „Length” dalej rośnie, bo pokazuje masę. Brief mówi „longer and thicker”. Do rozważenia: rzadsze segmenty u dużych węży zamiast twardego limitu.

### 3. Canvas `100vh` na telefonie (do potwierdzenia na urządzeniu)

CSS rozciąga canvas na `100vh` (l. 10), a rozdzielczość i środek celowania liczone są z `window.innerHeight` (l. 60, 306). W Chrome na Androidzie przy widocznym pasku adresu `100vh` jest większe niż `innerHeight`. Jeśli tak jest u Ciebie, obraz będzie lekko rozciągnięty w pionie, a napis „Length” w lewym dolnym rogu ucięty. Emulacja tego nie odtwarza, więc to wniosek z kodu, nie z pomiaru. Test: czy w trakcie gry widać „Length N” na dole po lewej. Poprawka: `height: 100dvh`.

### 4. Drobne

- Nazwy botów losowane z powtórzeniami (l. 214): na zrzucie z emulacji leaderboard miał „Kabanos” na 1. i 2. miejscu.
- Gracza spoza top 5 / top 8 nie ma w leaderboardzie, więc nie zna swojej pozycji do śmierci (l. 427).
- Minimapa pokazuje same głowy (l. 445–449). W późnej grze nie widać, gdzie leżą ciała gigantów, a to one zabijają.
- Podpisy botów skalują się z zoomem (l. 420) i przy oddalonej kamerze są nieczytelne.
- Wygładzanie kamery jest na klatkę, nie na czas (l. 344, 347), więc na ekranie 120 Hz kamera zachowuje się inaczej niż na 60 Hz. Sama symulacja używa `dt` poprawnie.
- Restart tylko kliknięciem. Kto boostował Spacją, po śmierci musi sięgnąć po mysz.
- Na ekranie startu boty nie jedzą i nie kolidują, bo `step` wtedy nie działa (l. 459, 468–475). Kosmetyka.
- `best` jest zmienną globalną (l. 209) i lokalną w `think` (l. 158). Działa, ale prosi się o pomyłkę.

## Wydajność

Sam `step` w późnej grze: średnio 0,35–0,75 ms, maksimum 13 ms. Wydawanie poleceń rysowania w `render` przy ~3500–3900 segmentów w świecie i kamerze na największym wężu: 4,6–5,9 ms na klatkę w headless Chrome na maszynie testowej. To nie obejmuje rasteryzacji i nie mówi nic pewnego o telefonie. Na desktopie zapas do 16,7 ms wygląda na wystarczający; telefon trzeba zmierzyć na żywo, najlepiej po 10 minutach gry.

## Co jest dobre

- Kolizje są wyrozumiałe dla gracza (l. 280): trzeba realnie wjechać głową w ciało, muśnięcie nie zabija.
- Odrzucanie po bounding boxach w kolizjach, AI i rysowaniu.
- Dotyk: osobny przycisk BOOST działa równolegle ze sterowaniem drugim palcem, minimapa przesuwa się nad przycisk.
- Unikanie ścian działa: 0 i 2 śmierci na krawędzi na 20 minut.
- Jeden plik, zero zależności, 20 kB.

## Kolejność napraw

1. Bezpieczny spawn botów (poza kadrem, z dala od ciał).
2. Hamulec wzrostu masy w świecie.
3. `100dvh`, po potwierdzeniu na telefonie.
4. Unikalne nazwy, pozycja gracza w leaderboardzie.
