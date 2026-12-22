# Två Nosar

Samarbetsspel i 3D för två. Spelskärmen är en dator eller tv, telefonerna är kontroller. Allt på svenska, även koden (utan å, ä, ö i namn).

`MANUS.md` är facit och `skisser/` visar stilen. **Båda är privata, ignoreras av Git och får aldrig checkas in.** Repot är publikt: inga namn, adresser, foton eller nycklar. Titeln är Två Nosar. "Strax tillbaka" är bara husses och mattes replik.

## Regler som alltid gäller (MANUS: "Regler som alltid gäller")

- Varje hinder kräver båda hundarna. Ingen väntar mer än 10 sekunder. Ingen kan förlora.
- Allt viktigt går att förstå utan att läsa. Färg har alltid också en form: våg för Echo, droppe för Kåda.
- Text på spelskärmen är minst 40 px vid 1080p. Inget blinkar snabbare än 3 gånger per sekund.
- Gratis hela vägen: inga konton, köp eller betaltjänster. Inget hämtas från andra sajter under spel. Nya bibliotek skrivs in i `LICENSER.md`.
- Bygg nya världar med grå klossar först. En etapp i taget.

## Kod

- `src/installningar.ts` – alla värden som ska gå att justera.
- `src/regler/` – spelreglerna. Ingen grafik, inget DOM, fasta steg på 1/60 s. Samma tryck ger samma resultat.
- `src/karaktarer/` – en datafil per karaktär. Fråga efter förmåga eller storlek, aldrig efter namn.
- `src/natverk/` – `lank.ts` är gränssnittet, `peerjs.ts` och `trystero.ts` tjänsterna, `vard.ts` spelskärmens ände, `klient.ts` telefonens.
- `src/spelskarm/`, `src/kontroll/` – de två sidorna. Bara här finns grafik och DOM.

## Bra att veta

- Knapptryck skickas som räknare, aldrig som händelser. Då försvinner inget tryck när paket tappas.
- PeerJS `reliable: false` skickar ändå om paket. Därför finns en egen snabb kanal i `lank.ts`.
- Rapiers karaktärskontroll tappar hela steg om hunden trycks nedåt på marken. Se `varld.ts`.
- iPhone saknar vibration och helskärm. Svara med ljud och blink.

## Kommandon

- `npm run dev`, `npm test` (reglerna), `npm run typer`, `npm run build`
- `npm run test:e2e` – riktig Chrome och riktiga anslutningstjänster, kräver bygge och nät. Bilder hamnar i `tester/e2e/bilder/`: granska dem innan något kallas klart.
- Push till `main` testar, bygger och publicerar på GitHub Pages. Tangenten 0 visar mätvärden i spelet.
