# Protecția datelor

**Aplicația nu este „conformă GDPR” doar prin funcționalitățile de mai jos.** Conformitatea depinde de juriști, proceduri și configurare.

## Ce face aplicația
- Fișierele noi sunt în așteptare și marcate implicit „apar copii”; doar Admin/SuperAdmin aprobă sau schimbă marcajul.
- Publicare numai cu consimțământ valabil pentru toate cele atașate; retragerea, expirarea sau ștergerea lui ascunde fișierul.
- Galerii private (personal) și restricționate (administratori); fișierele se servesc doar prin API, cu verificare.
- Imaginile sunt re-encodate (fără EXIF/GPS); numele fișierului original nu este expus la descărcare.
- Se stochează un cod pentru copil, nu numele. Jurnal de audit fără valori personale. Ștergere automată a mesajelor și jurnalelor vechi.
- Fără cookie-uri de urmărire; fonturi locale; playerele externe se încarcă doar la clic.

## Ce trebuie verificat de oameni
- [ ] Temeiul legal, textul politicii de confidențialitate și de cookie-uri (cele incluse sunt modele).
- [ ] Formularul de consimțământ, verificarea identității părintelui, păstrarea originalului semnat.
- [ ] **Fiecare copil vizibil** într-o fotografie are consimțământ atașat: aplicația nu recunoaște fețe.
- [ ] Fără nume de copii în titluri, legende, texte alternative.
- [ ] Metadatele din videoclipuri și PDF-uri (nu sunt curățate automat).
- [ ] Contracte cu găzduirea (art. 28), criptare disc și bază de date, backup-uri și ștergerea din ele.
- [ ] Procedură pentru cereri de acces/ștergere și pentru incidente; evaluare de impact (DPIA), fiind vorba de minori.
- [ ] Conturi individuale pentru personal, dezactivate la plecare. Nu există autentificare în doi pași.
- Retragerea acordului oprește imediat servirea de către server, dar copiile deja descărcate sau din cache-ul browserului
  (până la 5 minute) nu pot fi rechemate.
