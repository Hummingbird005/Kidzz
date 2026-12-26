# Sistem de design

Idee: **jucării din lemn vopsit**. Câmpuri mari de culoare, forme simple, text citeț. Sursa de adevăr: `kindergarten-frontend/styles/globals.css`.

- **Culori:** alb (fundal), cerneală `#1d2145` (text), albastru `#2f43ad` (acțiuni), coral `#ee5f48` (accent, rar). Șase culori de „lemn”:
  mentă, cer, galben, piersică, lavandă, roz, fiecare cu variantă „soft”. Se folosesc pe suprafețe, nu pentru text.
- **Tipografie:** Gabarito (titluri) și Figtree (text), găzduite local. Orice font nou trebuie să aibă ă, â, î, ș, ț; un test verifică asta.
- **Compoziție:** benzi pe toată lățimea, conținut până la 80rem, aliniere la stânga, linii subțiri între rânduri în locul cardurilor cu umbră.
- **Forme:** carduri de 1.25rem, câmpuri de 0.75rem, butoane rotunjite complet. Fără gradiente, sticlă sau pete difuze.
- **Personaje** (`components/illustrations/Mascot.tsx`): Albinuța, Fluturașul, Buburuza, Iepurașul, Ursulețul. Stau pe marginea unei benzi sau pe un bloc.
- **Raftul** (`.shelf`): elementul care leagă paginile. Personajele, treptele grupelor și cuburile cu litere stau mereu pe el; nimic nu plutește
  și nimic nu este tăiat la margine.
- **Liste, nu carduri în carduri:** programa, noutățile, evenimentele și programul zilei sunt rânduri cu linii subțiri. Textul curent are cel puțin 1rem.
- **Texte:** fără săgeți în butoane și linkuri; numele din meniu este același cu titlul paginii.
- **Mișcare:** curcubeul se construiește la încărcare; povestea zilei; restul doar însoțește. Conținutul nu este ascuns în așteptarea animației.
  Totul respectă `prefers-reduced-motion`. GSAP nu este folosit: nicio animație de aici nu îl justifică.

## Pagina principală

- Curcubeul din lemn (o imagine aleasă în CMS apare în deschiderea lui), informațiile practice, prezentarea, grupele ca trepte ordonate după vârstă,
  povestea „O zi la grădiniță” din orarul publicat, filmul, beneficiile, galeriile și noutățile.
- Filmul se alege din CMS, la Setări → Pagina principală, și respectă aceleași reguli de aprobare și consimțământ ca fotografiile.
- Cu „mișcare redusă” activată, animațiile se opresc, iar povestea pornește doar la cerere.

## Galeria

- Un album pentru fiecare eveniment, în ordinea datei: data pe bloc galben, titlul, apoi un mozaic cu prima fotografie mare. Pagina albumului arată toate fotografiile în rânduri egale.
- Prezentarea (`Slideshow`) este singurul loc întunecat: fotografia contează, restul se retrage. Săgeți, miniaturi, glisare, Home/End, Spațiu, Escape și ecran complet.
- Redarea automată pornește doar la cererea vizitatorului și are mereu buton de pauză.

## Panoul de administrare

- Aceleași culori și fonturi, controale mai dense: stilurile sunt sub clasa `.admin` din `globals.css`. Meniul este grupat și arată ce așteaptă un răspuns.
- Formularele se deschid într-un panou lateral, cu „Salvează” mereu vizibil. Câmpurile rar folosite stau la „Setări avansate” (`advanced: true`).
- Ștergerile și renunțarea la modificări cer confirmare prin `useConfirm`, nu prin ferestrele browserului.
- Tabelele (`.data-table`) devin blocuri pe telefon; fiecare celulă are `data-label`.
