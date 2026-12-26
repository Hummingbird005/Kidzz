# Sistem de design

Direcție: *playful, modern, warm, premium, educational*. Sursa de adevăr: `kindergarten-frontend/styles/globals.css`.

- **Culori:** crem `#fffbf3` (fundal), cerneală `#2d2a4a` (text), violet `#5b4bb7` (acțiuni); pasteluri mentă, cer, galben,
  piersică, lavandă, roz, fiecare cu variantă „soft” pentru fundalul secțiunilor. Pastelurile nu se folosesc pentru text.
- **Tipografie:** Nunito pentru titluri (extra-bold) și text, găzduit local. Fredoka a fost exclus: îi lipsesc ă, ș, ț.
- **Forme:** carduri cu colțuri mari, umbre discrete, butoane „pill”, separatoare ondulate.
- **Personaje** (`components/illustrations/Mascot.tsx`): Albinuța, Fluturașul, Buburuza, Iepurașul, Ursulețul, cu aceeași față.
  Decor: nor, stea, floare, curcubeu, val.
- **Mișcare:** plutire lentă, apariție la scroll (Motion), ridicare la hover. Totul respectă `prefers-reduced-motion`.
  GSAP nu este folosit: nicio animație de aici nu îl justifică.

## Pagina principală

- Hero cu titlu animat și parallax, bandă cu valorile, povestea animată „O zi la grădiniță” (din orarul publicat), filmul de prezentare și grilă de informații.
- Filmul se alege din CMS, la Setări → Pagina principală, și respectă aceleași reguli de aprobare și consimțământ ca fotografiile.
- Cu „mișcare redusă” activată, animațiile se opresc, iar povestea pornește doar la cerere.
