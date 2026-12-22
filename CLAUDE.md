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
- `src/regler/kompis.ts` – datorstyrd medspelare. Tar den hund som saknar spelare så snart en spelare finns. Den som styr med tangenterna räknas också som spelare, överallt. Den börjar inte med ett pussel förrän spelaren har varit nära en stund (`borjaNara`, `borjaEfter`). Ska få lära sig varje ny pusselbit.
- `src/varldar/` – banorna som data. `?bana=yta` öppnar den tomma ytan från etapp 1, som flera webbläsartester använder.
- `src/karaktarer/` – en datafil per karaktär, även utseendet (`figur`). Fråga efter förmåga eller storlek, aldrig efter namn.
- `src/natverk/` – `lank.ts` är gränssnittet, `peerjs.ts` och `trystero.ts` tjänsterna, `vard.ts` spelskärmens ände, `klient.ts` telefonens.
- `src/spelskarm/`, `src/kontroll/` – de två sidorna. Bara här finns grafik och DOM.
- `src/spelskarm/former.ts` – den målade bilderboksstilen: material, konturer och former. Allt i 3D ska gå genom `sak()`, `malat` och `kontur()`.
- `src/spelskarm/hund.ts` och `mjuk.ts` – hundarnas former och rörelser (`Rorelse`). `manniskor.ts` och `oppning.ts` är husse, matte, barnet och öppningsscenen, `vagring.ts` förmågornas våg, `logga.ts` hundarna på startskärmen, `djur.ts` humlan och grodan, `spar.ts` tassarna som visar vägen, `handske.ts` och `fordon.ts` saker som både banorna och scenerna använder.
- `src/spelskarm/resan.ts` – scenen mellan kapitel 1 och 2. Varje nytt kapitel börjar med en egen scen. En scen är en `Scenbild` (se `vy.ts`) med egen kamera och ritas med `Vy.ritaScen`. Alla tider ligger överst i filen och hundarnas vägar i `VAGAR`.

## Gränssnittets stil

Varm trästil: mörka paneler (`.tra`), beige brickor (`.bricka`), ljus kantlinje, se `src/bas.css`. Spelskärmen hålls ren: inga namn, hundikoner, menyer eller knappar under spelet. QR-koden visas bara när en telefon behövs. Allt ritas i CSS och SVG. Förebilden är ett köpt UI-paket vars licens förbjuder spridning av filerna: lägg aldrig in dem i repot.

## Bra att veta

- Knapptryck skickas som räknare, aldrig som händelser. Då försvinner inget tryck när paket tappas.
- PeerJS `reliable: false` skickar ändå om paket. Därför finns en egen snabb kanal i `lank.ts`.
- Rapiers karaktärskontroll tappar hela steg om hunden trycks nedåt på marken. Se `varld.ts`.
- Knappen är en handlingsknapp: `Varld.handling()` avgör vad den gör där hunden står (gräva vid en jordhög, rulla sig i lera, annars förmågan). Nya handlingar läggs till där. Bilden på telefonen byts aldrig, spelarna tittar på tv:n. Lägg inga högar eller pölar nära ett pussel, det testas.
- Det som går att använda ska röra sig lite när en hund som kan använda det är nära: `lockar()` i `varldsvy.ts`.
- Ordningen på godiset i en bana får inte ändras, sparningen pekar ut det med nummer.
- Blommorna öppnas av den hund som har samma färg och form: `vackare` i banan, `VACKT` och `markring()` i bilden. Variera vem som öppnar.
- En blomma som snart stänger fälls ihop i tre ryck, bleknar och visar ringen för den som kan väcka den igen. Inget blinkar.
- `direkt` på ett moment låter datorns hund hjälpa till på en gång, utan att vänta in spelaren.
- `farja` på en tung sak gör den till en båt (`Varld.farjan`): den ligger still tills båda hundarna är på och åker sedan över av sig själv på `INST.batTid`. Under färden är `HundLage.ombord` båtens id, på humlan `'humla'`.
- Den som knuffar rakt nog hålls mitt bakom saken (`knuff` i `varld.ts`), annars glider man av den runda formen.
- Skall och klibb når lika långt: `INST.forma.radie`. Vågen på marken visar exakt den räckvidden.
- Hundarna går upp på allt som är högst 0,3 m per steg. Ge det som syns en kropp i `varld.ts`, annars springer de rakt igenom.
- Dimman (`INST.dimma`) styr också vad som ritas. Håll varje bild under 200 ritanrop och 800 000 trianglar.
- `tester/oppning.test.ts` mäter att husse, matte och barnet inte skär i dörren, hundarna eller varandra. Kör den när scenen ändras.
- Öppningen slutar i en kameraåkning utan klipp: `Vy.rita` ritar trädgården först och hallen ovanpå, så att den syns genom luckan. `Varldsvy.gard` är gräsmattan bakom starten och syns bara då. Ändras startplatsen måste `PLATS` i `oppning.ts` ses över.
- Vinden: `vajande()` i `former.ts` ger en form hörnvärdet `vaj`. `ihop()` fyller i noll för det som står still.
- `.malad` i `src/bas.css` är den gula målade bakgrunden, samma på startskärmen och telefonen.
- Hundarna står stilla så länge kapitelskylten syns (`rubrikTid`). Skylten landar i slutet av kameraåkningen.
- `tester/resan.test.ts` mäter att hundarna inte skär i staketet eller traktorn. Kör den när scenen ändras.
- Efter ylet vid husses handske visas slutskärmen (`visaSlut`, `slutetsGang` i `main.ts`) medan hundarna är kvar i trädgården: godiset av 100, ett ben vid 30, 60 och 90 (`INST.benEfter`) och en mätare. När den är full (`INST.slutTid`) börjar resan av sig själv. Ingen knapp, och ingen väg att göra om ett klart kapitel. När kapitel 2 finns ska resan gå vidare dit, tills dess går den till startskärmen.
- Handsken visar vad man ska göra med två knappar i 3D (`knappar` i `varldsvy.ts`), aldrig med text.
- Planket i `staket.ts` är samma i spelet (`heltStaket`, `staket` i banan) och i resan (`Staket`), där hundarna slår sönder det.
- `INST.adminknapp` visar knappar på startskärmen som hoppar till slutet av ett kapitel (`Varld.tillSlutet`). Då sparas inget. Bara under bygget: sätt den till false när spelet är klart.
- Telefonen används bara liggande. Den ber först om att vridas. En telefon som redan har en hund går direkt till kontrollen.
- Tappar en telefon kontakten flyttas `#koppla` till `#avbrott` och visas igen, med röd skylt och utropstecken. Vilken telefon som helst får ta över en tappad hund. Fortsätt utan telefon ger hunden till datorn.
- Startskärmen: Starta nytt spelar öppningen och börjar om, Fortsätt hoppar över den. Båda går via skärmen `#koppla`, med QR-koden och hundarna, där man går vidare med eller utan telefon. Fortsätt visas bara när det finns en sparning som inte är klar.
- Ljud kräver ett klick eller tangenttryck på spelskärmen först, det är webbläsarens regel.
- iPhone saknar vibration och helskärm. Svara med ljud och blink.

## Kommandon

- `npm run dev`, `npm test` (reglerna), `npm run typer`, `npm run build`
- `npm run test:e2e` – riktig Chrome och riktiga anslutningstjänster, kräver bygge och nät. Bilder hamnar i `tester/e2e/bilder/`: granska dem innan något kallas klart.
- Push till `main` testar, bygger och publicerar på GitHub Pages. Tangenten 0 visar mätvärden i spelet.
