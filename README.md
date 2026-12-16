# Handlowiec — Handlarz z Wikielca

Przeglądarkowa gra o handlowcu, który zaczyna od sprzedawania Internetu z VW Bory 1.9 TDI z 2001 roku, a kończy na prywatnych odrzutowcach. To nie jest clicker: liczą się decyzje, które leady brać, czym jechać i ile ryzykować. Minimalistyczny interfejs w stylu iOS, czysty HTML + CSS + JavaScript bez frameworków. Działa offline i jako aplikacja na iPhonie/iPadzie.

## Jak się gra

1. **Leady wpadają do skrzynki** i po chwili wygasają. Każdy ma typ (standardowy, wiejski, premium, pilny), temperaturę (zimny, ciepły, gorący), odległość i stawkę.
2. **Dzwonisz** do wybranego klienta. Szansa zależy od kursu sprzedaży, telefonu i typu leada.
3. **Umówione spotkanie to trasa.** Auto spala paliwo, jedzie zależnie od prędkości, a tuning „wiejski” niesie ryzyko mandatu.
4. **Na miejscu klient podpisuje albo nie.** Premium patrzy na prestiż auta, wiejski na szacunek na dzielni, pilny na to, jak szybko dojedziesz.

## Co jest w grze

- **Biuro**: saldo, skrzynka leadów z licznikiem czasu, trasy na żywo, kupowanie leadów i SMS-y, stacja paliw, zespół i dziennik.
- **Garaż**: 19 prawdziwych aut narysowanych wektorowo w realnych proporcjach. Auto zmienia wygląd z każdą częścią. Warsztat ma 53 części w 3 kategoriach: Normalny, Wieś (szacunek kontra mandaty) i Ultra.
- **Sklep**: ulepszenia (telefon, garnitur, kurs, stażyści, zespół, reklama, karta paliwowa, CRM) oraz salon aut.
- **Branże**: Internet → Telefony → Auta używane → Nieruchomości → Jachty → Prywatne odrzutowce. Przebranżowienie daje stały mnożnik prowizji. Przed decyzją widać, co zyskujesz i co ryzykujesz.
- **Rangi**: Stażysta → Handlowiec → Senior → Kierownik → Prezes.
- **Eventy losowe** co 6–10 minut.
- **Statystyki i 37 osiągnięć**, każde daje +1% prowizji na zawsze.
- **Zapis**: automatycznie co 10 s, eksport i import jako tekst, postęp offline do 4 h (zespół pracuje na pół gwizdka).

## Struktura plików

```
index.html        – szkielet strony
css/style.css     – wygląd w stylu iOS (ciemny motyw)
js/data.js        – dane: auta, części, branże, ulepszenia, eventy, osiągnięcia
js/state.js       – stan gry, zapis/odczyt, eksport/import, formatowanie liczb
js/game.js        – logika gry (leady, rozmowy, trasy, paliwo, zespół, rebirth, eventy)
js/models.js      – wymiary i sylwetki prawdziwych aut
js/carsvg.js      – rysowanie auta i tuningu w SVG
js/icons.js       – ikony interfejsu
js/ui.js          – interfejs i zakładki
js/main.js        – start, pętla gry, autosave
manifest.json     – opis aplikacji PWA
sw.js             – service worker (działanie offline)
icons/            – ikony aplikacji
```

## 🚀 Jak włączyć grę na GitHub Pages (krok po kroku)

GitHub Pages to darmowy hosting stron prosto z repozytorium. Nie trzeba niczego instalować.

1. **Wrzuć pliki na główną gałąź.** Strona będzie budowana z jednej gałęzi, najprościej z `main`. Jeśli pliki są na innej gałęzi (np. tej od Claude'a), na GitHubie otwórz zakładkę **Pull requests → New pull request**, wybierz tę gałąź i kliknij **Merge**. Możesz też w kroku 4 wybrać tę gałąź zamiast `main`.
2. **Wejdź w ustawienia repozytorium.** Na stronie repozytorium kliknij zakładkę **Settings** (ikonka zębatki, u góry po prawej).
3. **Otwórz sekcję Pages.** W menu po lewej znajdź **Pages** (w grupie „Code and automation”).
4. **Ustaw źródło.** W polu **Source** wybierz **Deploy from a branch**. Niżej, w **Branch**, wybierz `main` (albo swoją gałąź), a folder zostaw na **/ (root)**. Kliknij **Save**.
5. **Poczekaj 1–2 minuty.** Odśwież stronę ustawień. U góry pojawi się napis „Your site is live at…” z adresem w stylu
   `https://TWOJA-NAZWA.github.io/Handlarz-z-Wikielca/`
6. **Otwórz ten adres.** Gra działa. 🎉

> ⚠️ Repozytorium prywatne: na darmowym koncie GitHub Pages działa tylko dla repozytoriów **publicznych**. Jeśli opcja Pages jest zablokowana, zmień widoczność repo w **Settings → General → Danger Zone → Change visibility → Public**, albo kup GitHub Pro.

## 📱 Instalacja na iPhonie / iPadzie (pełny ekran, bez paska Safari)

1. Otwórz adres gry w **Safari** (musi być Safari, nie Chrome).
2. Stuknij przycisk **Udostępnij** (kwadrat ze strzałką w górę).
3. Przewiń i wybierz **Do ekranu początkowego**, potem **Dodaj**.
4. Odpalaj grę z ikonki na ekranie: otworzy się na pełnym ekranie i zadziała bez Internetu.

Uwaga: zapis z Safari i zapis z ikonki na ekranie to dla iOS **dwie różne przeglądarki**. Żeby przenieść postęp, użyj **Statystyki → Eksportuj**, a potem **Importuj** w drugim miejscu.

## 🔄 Aktualizacja gry

Po zmianie plików podbij numer wersji w `sw.js` (linia `const CACHE = 'handlowiec-v1';` → `v2`, `v3`…). Inaczej telefon może dalej pokazywać starą wersję z pamięci. Nowa wersja pojawia się przy **drugim** uruchomieniu po aktualizacji (pierwsze pobiera ją w tle).

## Uruchomienie lokalnie

Service worker wymaga serwera (nie działa z `file://`, ale sama gra tak):

```bash
python3 -m http.server 8000
# potem otwórz http://localhost:8000
```
