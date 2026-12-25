# Två Nosar

Samarbetsspel i 3D för två. Spelskärmen är en dator eller tv, telefonerna är kontroller. Allt på svenska, även koden (utan å, ä, ö i namn).

`MANUS.md` är facit och `skisser/` visar stilen. **Båda är privata, ignoreras av Git och får aldrig checkas in.** Repot är publikt: inga namn, adresser, foton eller nycklar. Titeln är Två Nosar. "Strax tillbaka" är bara husses och mattes replik.

## Regler som alltid gäller (MANUS: "Regler som alltid gäller")

- Varje hinder kräver båda hundarna. Ingen väntar mer än 10 sekunder. Ingen kan förlora.
- Allt viktigt går att förstå utan att läsa. Färgen visar vem: blått är Echo och gult är Kåda, och båda färgerna i var sin halva betyder att båda behövs. Det som en hund klarar ensam får därför aldrig visa båda färgerna. Inga ikoner för hundarna (beslutat 22 december 2026, ersätter vågen och droppen i manuset). Byt inte de två färgerna, de går att skilja åt även för den som är färgblind.
- Text på spelskärmen är minst 40 px vid 1080p. Inget blinkar snabbare än 3 gånger per sekund.
- Gratis hela vägen: inga konton, köp eller betaltjänster. Inget hämtas från andra sajter under spel. Nya bibliotek skrivs in i `LICENSER.md`.
- Hundarna spelar till sin fördel (beslutat 23 december 2026). Kåda är stor och tung: drar, håller fast, bär och är motvikt. Echo är liten, lätt och snabb: kryper in, springer före, åker upp och skäller loss. Flyttar Echo något tungt ska man se varför det går, till exempel en vev med kugghjul.
- Orsak och verkan sitter ihop på riktigt. Från en ring eller en platta går ett rep, en kabel eller ett rör som syns från början, hela vägen fram till det som rör sig.
- Hundarna klättrar uppför det som är brant, de går aldrig rakt upp. En väg som man ska gå på ser ut att gå att gå på, tät och hel, inte som en rad hopp.
- Bygg nya världar med grå klossar först. En etapp i taget.

## Kod

- `src/installningar.ts` – alla värden som ska gå att justera.
- `src/regler/` – spelreglerna. Ingen grafik, inget DOM, fasta steg på 1/60 s. Samma tryck ger samma resultat.
- `src/regler/kompis.ts` – datorstyrd medspelare. Tar den hund som saknar spelare så snart en spelare finns. Den som styr med tangenterna räknas också som spelare, överallt. Tangenterna styr bara Kåda (pilarna, mellanslag, E), aldrig Echo. Den börjar inte med ett pussel förrän spelaren har varit nära en stund (`borjaNara`, `borjaEfter`). Ska få lära sig varje ny pusselbit. Den är aldrig i vägen: den som spelar ensam springer rakt igenom den (`ensam` i `varld.ts`). Den står still när den inte har något att göra (`starKvar`) och går runt allt som står i vägen (`omvag` i `varld.ts` letar vägen). Trampar den på stället i fem sekunder ber den om en bubbla, om inte kapitlet säger att den ska trampa (`trampar` i `tillagg.ts`).
- Alla spelar med två knappar, hopp och handling (beslutat 23 december 2026, ersätter Liten och Stor tass i manuset). Spelarna hoppar alltid själva, och det som ska hållas fast hålls med knappen nere (`hallerFormaga`). `auto` i `varld.ts` är bara för datorns hund, som hoppar av sig själv. `egnaHopp` i `tester/slump.ts` spelar varje kapitel som en spelare gör.
- `src/regler/maskiner.ts` – maskinerna för två och jättepumpans bana (`Rull`), utan fysik och bild. `MaskinLage.mal()` säger vart den som kör ska och hur redskapet ska vara. Pilarna i bilden och datorns hund läser samma svar. Plogen är ledad och släpar efter traktorn.
- `src/regler/vallning.ts` – fåren som ska vallas (`vallningar` i banan). Skallet får dem att springa bort från hunden men helst mot sin grind, och den som kan hålla fast drar i spaken så att den lyfts. Är den stängd tittar de på den, ångrar sig och går hem. När alla är inne öppnas grinden över vägen. Allt som går att justera ligger i `INST.vall`.
- `src/regler/bumling.ts` – stenar som rullar fritt (`Rullmark`), och hur de tippar över kanten, plaskar i och lägger sig på botten där de syns och går att stå på (`Fallet`).
- `src/regler/appeltradet.ts` – äppelträdet och grisen på Traktoråkern (`akerns` i banan). Grisen sover i hålet i staketet. Den stora stöter i stammen, den lilla fångar äpplena med korgen på ryggen och tömmer dem i tråget, och då går grisen dit. Allt som går att justera ligger i `INST.appel`, platserna överst i filen, och bilden är `src/spelskarm/appelvy.ts`.
- `src/regler/snigel.ts` – jättesnigeln i Trädgården (`snigel` på en tung sak). Ute håller den sig fast. Skallet får den att krypa in, och då går skalet att rulla. På sin `plats` sjunker det ner och blir ett trappsteg upp på muren. Alla tider ligger i `INST.snigel`.
- `src/regler/spridaren.ts` – vattenspridaren i Trädgården. Vattnet knuffar tillbaka den som försöker gå förbi. Den stora står på plattan och klämmer slangen, och den lilla springer förbi och stänger av kranen genom att springa på ratten. Bilden är `spridarvy.ts` och tiderna ligger i `INST.spridare`.
- `src/regler/tillagg.ts` – så kopplas reglerna in som bara ett kapitel har (`egna` i banan). De ligger i en egen fil per kapitel, till exempel `src/regler/skogen.ts`, och `varld.ts` känner inte till dem. Bilden och ljudet till dem kopplas in på samma sätt i `src/spelskarm/kapitelvy.ts`. Händelser som bara finns i ett kapitel heter `skog:…`, `hav:…`, `fabrik:…`, `fjall:…`, `rymd:…`, `oken:…`, `dino:…` eller `kontor:…`.
- `src/varldar/` – banorna som data. `index.ts` har kapitlen i ordning (`KAPITEL`, bara de färdiga) och `delar.ts` det som flera banor använder. Kapitel 2 heter Traktoråkern, men filen och id:t är `storbygget`, för sparningens skull. `?bana=yta` öppnar den tomma ytan från etapp 1, som flera webbläsartester använder.
- `src/karaktarer/` – en datafil per karaktär, även utseendet (`figur`). Fråga efter förmåga eller storlek, aldrig efter namn.
- `src/natverk/` – `lank.ts` är gränssnittet, `peerjs.ts` och `trystero.ts` tjänsterna, `vard.ts` spelskärmens ände, `klient.ts` telefonens.
- `src/spelskarm/`, `src/kontroll/` – de två sidorna. Bara här finns grafik och DOM.
- `src/spelskarm/former.ts` – den målade bilderboksstilen: material, konturer och former. Allt i 3D ska gå genom `sak()`, `malat` och `kontur()`.
- `src/spelskarm/hund.ts` och `mjuk.ts` – hundarnas former och rörelser (`Rorelse`). `manniskor.ts` och `oppning.ts` är husse, matte, barnet och öppningsscenen, `hallen.ts` rummet den spelas i (lamporna följer `kvall`, hundarnas koppel och skålar är blå och gula), `vagring.ts` förmågornas våg, `logga.ts` hundarna på startskärmen, `klatter.ts` hundarna när de klättrar, `djur.ts` humlan och grodan, `spar.ts` tassarna som visar vägen, `handske.ts` och `fordon.ts` saker som både banorna och scenerna använder. `klippor.ts` har klippor, stenar och boet, en ihålig stubbe (måtten står i `BO` i `bana.ts`).
- `src/spelskarm/varldsvy.ts` – banan i bild. Större saker har egna filer som tar emot vyn: `ringar.ts` (så här trycker man), `symbol.ts` (handlingsknappen, samma bild som på telefonen), `plask.ts` (allt som faller i vattnet), `vattenskal.ts` (skålarna, med tassen alltid vänd mot kameran), `stenvy.ts` (stenar och krukor att putta), `hoppsvamp.ts`, `vattning.ts` och `hinder.ts` (växterna i flygturen). `slang.ts` är en slang som ändrar form i varje bild: svansen i `svans.ts`, rep och slangar. `Repen` där ritar alla rep i en vy i ett anrop. `dorrar.ts` är dörrarna, luckorna och repen som går dit från plattorna.
- `src/spelskarm/snigel.ts` är jättesnigeln: ett stelt skal och en kropp (`Skinn`) som läggs om i varje bild. `ute` och `hemma` är kroppens två ställningar, rad för rad från svansen till nosen. `stenmur.ts` är muren och gräsbanken bakom den (`form: 'stenmur'` och `'slant'` på ett block).
- `src/spelskarm/ljud.ts` – alla ljud utom musiken. Inspelningarna ligger i `src/ljud/effekter` (`namn-1.m4a`, `namn-2.m4a`, varianterna turas om) och spelas av `inspelat.ts`, som jämnar ut dem så att styrkan 1 är lika starkt för alla. Saknas en inspelning låter det konstgjorda ljudet i stället. `handelseljud.ts` säger vad som låter vid varje händelse i reglerna, och `underlag.ts` vad hundarna går på, så att tassarna låter rätt.
- `src/spelskarm/landskap.ts` – himlen, kullarna och färgerna för varje `miljo` (`LANDSKAP`). Det som växer och ligger bredvid vägen: `tradgard.ts`, `myror.ts` och `nyckelpigan.ts` i kapitel 1, `aker.ts`, `bygget.ts`, `bondgard.ts` (ladugården, pumpen och hagarna), `gardsdjur.ts`, `ankor.ts` och `katten.ts` i kapitel 2, `skog.ts` vid skogskanten (`lovtuva` är lövverket på alla träd).
- `src/spelskarm/maskinvy.ts` – maskinerna i bild, med formerna i `maskinform.ts`. `Flock` ritar allt som är likadant, som hjulen och ögonen på alla maskiner, i ett ritanrop. `pilar.ts` är pilarna och märket där man hoppar upp, `pumpvy.ts` jättepumpan, `pumphalvor.ts` när den går itu, `jordhog.ts` högen som spärrar kanalen, `halm.ts` höbalarna, `avsatser.ts` det man klättrar på, `bevattning.ts` röret, kanalen och vattnet, `vallvy.ts` fåren, deras grind och regeln med ett får i trä för varje får, `kanal.ts` hålet i marken som plogen gräver (en bild av hela åkern som markens färg och form läser) och mynningen där det möter diket, `rok.ts` rök och damm.
- `src/spelskarm/resan.ts` – scenen mellan kapitel 1 och 2. Varje nytt kapitel börjar med en egen scen. En scen är en `Resa` (se `vy.ts`) med egen kamera och skrivs in i `RESOR` i `main.ts`. Alla tider ligger överst i filen och hundarnas vägar i `VAGAR`.
- En scen slutar i kapitlets egen värld, utan klipp. Kapitlet byggs innan scenen börjar, och `ankomst.ts` flyttar kapitlets riktiga maskin, hundar och kamera (`Flygtur`) tills allt står precis där spelet börjar (`stang()`). `vy.film` gömmer ringar och pilar så länge. Kameran åker mellan nyckelbilder i `kameravag.ts`.

## Gränssnittets stil

Varm trästil: mörka paneler (`.tra`), beige brickor (`.bricka`), ljus kantlinje, se `src/bas.css`. Spelskärmen hålls ren: inga namn, hundikoner, menyer eller knappar under spelet. Det enda undantaget är QR-koden, som sitter i en liten ruta uppe till vänster (`#panel`) så länge datorn styr en av hundarna, så att en till kan hoppa in mitt i spelet. Allt ritas i CSS och SVG. Förebilden är ett köpt UI-paket vars licens förbjuder spridning av filerna: lägg aldrig in dem i repot.

## Bra att veta

- Knapptryck skickas som räknare, aldrig som händelser. Då försvinner inget tryck när paket tappas.
- PeerJS `reliable: false` skickar ändå om paket. Därför finns en egen snabb kanal i `lank.ts`.
- Rapiers karaktärskontroll tappar hela steg om hunden trycks nedåt på marken. Se `varld.ts`.
- Knappen är en handlingsknapp: `Varld.handling()` avgör vad den gör där hunden står (gräva vid en jordhög, rulla sig i lera, annars förmågan). Nya handlingar läggs till där. Bilden på telefonen byts aldrig, spelarna tittar på tv:n. Lägg inga högar eller pölar nära ett pussel, det testas.
- Jordhögarna med ben i och den stora moroten är två halvor (`tag` har ett tal för varje hund): Echo gräver bort den vänstra och Kåda den högra, och först när båda är borta lossnar benet. Den som är klar med sin får tillbaka sin vanliga knapp, så att den kan ropa på vännen. Datorns hund kommer när vännen har börjat gräva, men börjar aldrig själv (`hjalpGrava` i `kompis.ts`). Bilden är `benhogar.ts`, och `halvhog()` ger en halva. `tester/jordhogar.test.ts` provar varje hög i spelet.
- Det som går att använda ska röra sig lite när en hund som kan använda det är nära: `lockar()` i `varldsvy.ts`.
- Ordningen på godiset i en bana får inte ändras, sparningen pekar ut det med nummer. Det ligger en vattenskål per ö, aldrig fler. Ändras skålarna behövs en ny version av sparningen, se `GAMLA_SKALAR` i `sparning.ts`.
- En vattenskål börjar gälla först när en hund har gått ända fram till den (`dricka` i `varld.ts`, `INST.skal`). Då dricker den av sig själv på en halv sekund, och det räcker att en av dem gör det. Allt som ska göras före skålen räknas då som löst (`lostaFore`). Ställ den bredvid stigen med fritt runt om, 2,5–3 m från mitten. Datorns hund dricker med spelaren (`torstig` i `kompis.ts`). Den lilla hunden når inte från marken, utan ställer sig med baktassarna på marken och framtassarna på kanten (`MOT_KANTEN` i `hund.ts`). Ändras skålens mått måste vinklarna räknas om.
- Ringen runt en sak visar hur man trycker (`Ring` i `ringar.ts`): hel och tjock = håll inne, tunn som pulserar = ett tryck, delad i bitar = ett tryck per bit. Färgen visar vems tur det är (`VEMFARG`, `halvor`). En tass på marken (`tassmarke`) betyder stå här. Ringen under varje hund är helt rund.
- Det som går att putta har ett band med prickar i färgen på den hund som kan putta det. Behövs båda är det två band.
- Kåda håller fast med svansen, så länge knappen är nere. Reglerna vänder hunden bakåt mot saken (`greppunkt` i `varld.ts`) och `svans.ts` ritar svansen dit (`fastpunkt` i `varldsvy.ts`).
- Den runda knappen med en tass (`Handlingsknapp` i `symbol.ts`) ser ut som knappen på telefonen, i hundens färg, och betyder: tryck på den nu. Den sitter på maskinerna, både där man hoppar upp och över den som ska sänka redskapet. Den ritas ovanpå dimman och syns därför bara inom `langst` meter från kameran. En pil betyder hit eller ditåt (`Visare` i `pilar.ts`). Båda ritas framför allt annat, för marken bakom en maskin syns inte.
- En ring som båda ska fylla har en halva var, och varje halva fylls för sig (`fyllt: [vänster, höger]`).
- Blommorna öppnas av den hund som har samma färg: `vackare` i banan, `VACKT` i bilden. Variera vem som öppnar. De som sitter ihop med en ranka (`rot`) öppnas en efter en av den som håller i den, helt utan skall, och stängs strax efter att den släpper (`INST.forma.rankan`). Därför har de inga egna ringar.
- En blomma som snart stänger fälls ihop i tre ryck, bleknar och visar ringen för den som kan väcka den igen. Inget blinkar.
- `direkt` på ett moment låter datorns hund hjälpa till på en gång, utan att vänta in spelaren.
- Lägg aldrig samma sten två gånger. `rundel()` i `delar.ts` ger en stubbe, en rund sten eller ett stentorn (`form` på blocket, ritas i `klippor.ts`), och sättet att ta sig upp ska också variera: hoppa, studsa på en svamp, ställa en kruka emellan eller bli uppkastad av gungbrädan.
- `plats` på en tung sak är ett märke i marken där den passar, som krukan mellan två stenar. Den dras dit av sig själv den sista metern och kan aldrig hamna i vattnet.
- Gungbrädan är `vippor` i banan: `src/regler/vippa.ts` och `src/spelskarm/vippvy.ts`. Den som landar på den höga änden kastar upp vännen på den låga. `till` är var den kastade ska landa.
- En bro bär först när den ligger ner. `FALL` i `varld.ts` är hur ärtskidan faller, steg för steg, och bilden läser samma tabell. Händelsen `bro` kommer när den ligger på plats.
- `farja` på en tung sak gör den till en båt (`Varld.farjan`): den glider ner i vattnet av sig själv den sista biten (`glid`), ligger still tills båda hundarna är på och åker sedan över av sig själv. Under färden är `HundLage.ombord` båtens id, på humlan `'humla'`. Hundarna styr den med sin tyngd (`bat`, `INST.bat`): lutar de sig åt samma håll svänger den ordentligt, ensam bara lite. Benen ligger i en slalom som kräver båda (`BATBEN`), och vid stranden går den alltid mot bryggan.
- Stenar med `fri` rullar åt det håll man puttar (`bumling.ts`). Hamnar en i vattnet är vägen ändå öppen, och den kan aldrig rulla tillbaka och stänga den. Den lägger sig bredvid blommorna och broarna, aldrig under dem.
- `slutt` på ett block gör det till en backe som man går uppför. Fråga `lutning(block, z)` i `stenmur.ts` hur hög den är där, och `vaxplats(b)` var något får växa: inget växer upp genom plattor, skålar, jordhögar och annat som ligger på marken. `fritt` i `egna` är kapitlets egna sådana platser, och där kan inte heller något som rullar lägga sig.
- `hopp` på en svamp gör den till en hoppsvamp: när båda har studsat ihop kastar den högt för alla. I trädgården måste man använda den för att komma över det höga gräset, och tre ben hänger i en båge ovanför den.
- En maskin (`maskiner` i banan) är en lista av `delar` att göra i ordning. Var och en ställer sig vid den och trycker på handlingsknappen, då hoppar den upp (`uppstigning()` i `varld.ts`, `Uppstig` i `pilar.ts`). Ingen hoppar upp av sig själv, och den kör när båda sitter. `byt` låter hundarna byta plats, men bara på grävmaskinen: Kåda kör alltid traktorn och Echo alltid hjullastaren. `sjalv` är maskiner som gör hela jobbet själva när båda har hoppat upp. Är redskapet i fel läge stannar maskinen och väntar, så att ingen kan misslyckas. När jobbet är klart parkerar den på `slut`: lägg den platsen vid sidan av, så att den inte skymmer nästa pussel. Samma sak med `av`, där hundarna landar. Inget godis får ligga under en maskin, det testas.
- Plogen lyfts av sig själv när traktorn kör ifrån spåret och går att sänka igen på det. `aven` är platser bredvid spåret där den ändå får gräva. Traktorn kan aldrig köra ner i den färdiga kanalen. Hindren på åkern (`PA_AKERN`) är både block och `hinder` för traktorn, så att de alltid är på samma plats.
- `propp` på traktorn är en jordhög sist i kanalen, dit plogen inte når (`PROPP` i `maskiner.ts`). Hundarna gräver bort var sin halva (`INST.handling.proppTag`), och först då rinner vattnet hela vägen (händelsen `brister`).
- Där kanalen möter diket får ingen kant synas: marken, strandlinjen, skummet och båda vattnen läser samma form (`KARTAN` och `UTLOPP` i `kanal.ts`). Det diket står högre än annat vatten, fråga `vy.vattenyta(x, z)`.
- `staket: true` på ett block är ett brädstaket i stället för en häck. `farstaket()` och `valla()` i `delar.ts` ger staketet och momentet till en vallning. Saker som går att gripa men som inte är en rot eller en tulpan lägger sin plats i `vy.grepp`.
- `rull` är jättepumpan. Den sitter djupt i jorden (`NERGRAVD`): grävmaskinen och hjullastaren tar bort jord, traktorn drar loss den, och när båda är uppe slår grävmaskinen iväg den (`slar`, `SLAG`), med fartränder så länge farten är hög. Den svänger bara ordentligt när båda styr åt samma håll (`INST.rull.ensam`), så benen ligger långt ut åt sidorna och går att missa. Fram kommer man alltid. Till sist kör den in i trädet i skogskanten och går itu (`krasch`, händelsen `spricker`, `Halvor` i `pumphalvor.ts`), och först då hittar hundarna stöveln.
- Det som hör till gården (`gard`) ligger alltid utanför banan, det testas. Där går ingen in.
- Den som knuffar hoppar aldrig av sig själv, och en kompis som redan står vid sitt mål går inte runt en häck.
- Ingen kan fastna, det testas i `tester/fastnar.test.ts`. Går det att ta sig förbi ett hinder på egen hand behöver momentet `fel`, som svarar om en hund står på fel sida och inte kan ta sig tillbaka. Efter tre sekunder hämtar en bubbla den till vännen (`pavagen` i `varld.ts`, tiderna i `INST.bubbla`). Datorns hund ber själv om bubblan när den har kört fast (`hamtas` i `styrning.ts`). Den som släpps ur en bubbla med spaken kvar framåt går inte rakt ut i vattnet igen, den får släppa spaken först (`blot`).
- Den lilla knappen överst på telefonen, och backsteg på tangentbordet, för båda hundarna tillbaka till den senaste vattenskålen (`tillbaka` i `main.ts`, `INST.tillbaka`). Världen byggs om från sparningen, så allt fungerar var de än är.
- En bubbla får aldrig lämna någon där den inte kommer därifrån. In i ett bo (`bo()` i `delar.ts`) kommer bara den lilla, så är vännen därinne landar den storas bubbla utanför hålet. Har ett kapitel fler sådana platser säger `utanfor` i `tillagg.ts` var bubblan ska lämna den i stället.
- Spelar någon ensam (`Varld.ensam`) styr den humlan åt alla håll. Är de två styr de var sitt håll.
- Den som knuffar rakt nog hålls mitt bakom saken (`knuff` i `varld.ts`), annars glider man av den runda formen.
- Skall och klibb når lika långt: `INST.forma.radie`. Vågen på marken visar exakt den räckvidden.
- Hundarna går upp på allt som är högst 0,3 m per steg. Ge det som syns en kropp i `varld.ts`, annars springer de rakt igenom. `runda` i banan är runda kroppar och `h` hela höjden. `fyndkropp()` i `delar.ts` ger saken på slutet sin kropp. Inget med en kropp högre än 0,1 m får stå bredvid en hylla, då kommer den lilla hunden upp på den. Därför är stenarna runt klipporna platta och utan kropp (`fotstenar.ts`). Bilden och reglerna läser alltid samma lista: `fotstenar.ts`, `skogskant.ts` (träden och vägen genom skogen) och `hogar.ts`.
- Högar av jord, grus och hö går att springa upp på (`src/regler/hogar.ts`). Formen räknas ut där för varje läge, och både kroppen och bilden läser den. `gropkant` och `rorhorn` är gropen där rören ligger. Grävmaskinens gripklo är `gripklo.ts`.
- En hund klättrar när reglerna sätter `klattrar` (0–1) och `famn`, hur tjock stammen är, varje steg (`HundLage`). Den som sätter dem håller hunden en halv kroppshöjd från ytan med nosen mot den och `vx`, `vz` och `snurr` på noll. Då lägger `klatter.ts` magen mot barken, och tassarna tar tag en i taget och sitter still medan kroppen dras förbi. Där uppe ska det finnas något att stå på.
- Dimman (`INST.dimma`) styr också vad som ritas. Håll varje bild under 200 ritanrop och 800 000 trianglar. Långa saker som står still läggs med `remsa()` i `former.ts`, som bara ritar biten som syns. Bilden slutar en bit framför kameran (`nederkant` i `varldsvy.ts`), men skuggor ritas även därifrån. Lågt och smått får `utanSkugga()`. Flera delar kan dela på en kontur: ge varje del sin tjocklek med `kantad()` och slå ihop dem med `ihop()`. Många likadana saker blir en `InstancedMesh`.
- Grafikkortet gör i ordning ett material första gången det ritas, och då stannar bilden till. Därför ritar `varmUpp` (`varmt.ts`) ett osynligt prov av allt i en ny värld eller scen i den första bilden, bakom ljuset. Det hjälper bara för det som finns då: skapa inget material senare, och ge en `InstancedMesh` som ska ha färger en färg redan när den byggs.
- Målningskoden får ha slingor, men de skrivs ut varv för varv på vägen till grafikkortet (`utskrivet.ts`). I en riktig slinga lägger webbläsaren ett minnesskriv i varje varv på Apples grafikkort, och då kostade en enda yta mer än resten av bilden. Skriv dem därför med fasta tal, `for(int i=0;i<4;i++)`, högst 32 varv och utan `break`. `continue` går bra.
- Går det trögt sänker `skarpa.ts` bildens skärpa ett steg i taget (`INST.skarpa`), och hjälper det inte kommer skärpan tillbaka. Läs därför aldrig `devicePixelRatio` i bilden, utan `tathet` i `former.ts`.
- `packa` (`packa.ts`) slår ihop likadana hörn i en ny värld före den första bilden, så att formerna tar en tredjedel av minnet. En form som ändras medan man spelar ska därför ha `setUsage(THREE.DynamicDrawUsage)` på listorna som skrivs om, annars pekar de fel.
- En himmel målas efter allt som är tätt: `renderOrder` 5 och längst bort (`gl_Position.z=gl_Position.w*.99999`), så att bara det som syns av den räknas ut. Det som inte syns i en yta ska inte heller räknas ut, till exempel is där det bara finns snö.
- Bredden och färgen på en `kontur()` är värden utifrån, så att alla konturer delar på ett program. Baka aldrig in tal i en skuggare i onödan.
- En värld eller scen som är slut lämnar tillbaka sitt minne med `slapp()` i `former.ts`.
- Block kan vridas (`vrid` i `Block`). Fråga `kanterna(block)` efter ytterkanterna, räkna dem aldrig själv.
- `tester/oppning.test.ts` mäter att husse, matte och barnet inte skär i dörren, hundarna eller varandra. Kör den när scenen ändras.
- Öppningen slutar i en kameraåkning utan klipp: `Vy.rita` ritar trädgården först och hallen ovanpå, så att den syns genom luckan. `Varldsvy.gard` är gräsmattan bakom starten och syns bara då. Ändras startplatsen måste `PLATS` i `oppning.ts` ses över.
- Vinden: `vajande()` i `former.ts` ger en form hörnvärdet `vaj`. `ihop()` fyller i noll för det som står still.
- Skylten på startskärmen (`logga.ts`, `stil.css`) faller, slår i och får bokstäverna att hoppa, sedan kommer hundarna och sist tassarna. Världen byggs först när tassarna går, för bygget låser bilden en stund. Kommer man tillbaka från menyn är skylten redan på plats.
- Djur som bara är för ögat (hönsen, ankorna, myrorna, nyckelpigan och katten) styrs av bilden, aldrig av reglerna. De väjer för hundarna och reagerar när någon skäller. Lägg dem aldrig så att de skymmer ett pussel.
- Många likadana saker som rör sig, som grindblad, rör och får, ritas ihop med `manga()` i `gardsdjur.ts`. Långa staket byggs av `brada()`, som har en nionde av trianglarna i `lada()`.
- `.malad` i `src/bas.css` är den gula målade bakgrunden, samma på startskärmen och telefonen.
- Hundarna står stilla så länge kapitelskylten syns (`rubrikTid`). Skylten landar i slutet av kameraåkningen.
- `tester/resan.test.ts` mäter att hundarna inte skär i staketet eller traktorn, och att allt står på sin plats när kapitlet börjar. Kör den när scenen eller åkern ändras.
- Ett stort ben ger fem små (`INST.guldben`), och ett kapitel ger aldrig mer än 100 (`fullt` i `bana.ts`). Nya och omgjorda banor har därför 85 små ben och 3 stora. Blir listan med godis längre eller kortare flyttar `sparatGodis` över gamla sparningar.
- Efter ylet visas slutskärmen (`visaSlut`, `slutetsGang` i `main.ts`) mitt i bilden medan hundarna är kvar i kapitlet: godiset av 100 räknas upp med ett ben vid 30, 60 och 90 (`INST.benEfter`). Först när det är räknat växer rutan nedåt och en mätare med texten Nästa kapitel kommer fram. Kameran lutar uppåt så länge, precis så mycket att båda hundarna syns under skylten (`Vy.skylt` är hur långt ner den når). När den är full börjar resan av sig själv (tiderna i `INST.slut`). Ingen knapp, och ingen väg att göra om ett klart kapitel.
- Handsken har två ringar, en för varje hund, och aldrig någon text.
- Tassar på marken som visar vägen (`spar.ts`) syns först efter 45 sekunder utan framsteg, och då bara 6 sekunder åt gången (`INST.hjalp`). De går samma väg som datorns hund skulle ha gått, runt det som är i vägen (`omvag`), och ligger på det man går på (`golvet`).
- En platta i en hunds färg fungerar bara för den hunden. Står fel hund på den händer ingenting.
- Planket i `staket.ts` är samma i spelet (`heltStaket`, `staket` i banan) och i resan (`Staket`), där hundarna slår sönder det.
- Kapitelskärmen (`#kapitel`) har ett kort för varje kapitel (`TITLAR` i `src/varldar/index.ts`, tio), med bild ur spelet, titel och playknapp. Kapitel som inte är byggda har titel och hänglås. Varje kapitel börjar med sin scen. Under bygget är alla byggda kapitel öppna. När spelet är klart ska ett kapitel öppnas först när man har klarat det en gång.
- Bilden på kortet är `src/spelskarm/kapitel/<id>.jpg`. `npm run kapitelbilder` tar den i spelet. Nya kapitel skrivs in i `BILDER` i `tester/e2e/kapitelbilder.mjs`.
- Varje steg i menyn har en bakåtknapp (`#tillbaka`) uppe till vänster. Den och Esc går ett steg åt gången (`gatt` i `main.ts`).
- Esc under spelet pausar och frågar om ni vill avsluta (`#avsluta`, en `<dialog>`). Esc igen spelar vidare. En surfplatta har ingen Esc: den som rör skärmen eller musen får fram bakåtknappen (`#ut`) i några sekunder (`INST.skarm`), och sedan är bilden ren igen.
- Ikonen för hemskärmen (`src/spelskarm/ikon.png`) är hundarna från startskärmen. Därifrån öppnas spelet utan flikar.
- Telefonen används bara liggande. Den ber först om att vridas. En telefon som redan har en hund går direkt till kontrollen, och en som kommer tillbaka får sin gamla hund (`forr` i `platser.ts`). En hund som någon styr med tangenterna går inte att ta (`upptagen`). Handlingsknappen har hundens färg.
- Medan spelskärmen bygger en värld svarar den inte. Den säger till telefonerna först (`bygger` i `protokoll.ts`), och då väntar de lugnt i stället för att tro att kontakten är borta.
- Ingen knapp hoppar över en scen, och skärmen med telefonerna visas aldrig mellan en scen och spelet. Webbläsartesterna går vidare med `window.tvaNosar.hoppaOver()`.
- Tappar en telefon kontakten flyttas `#koppla` till `#avbrott` och visas igen, med röd skylt och utropstecken. Vilken telefon som helst får ta över en tappad hund. Fortsätt utan telefon ger hunden till datorn.
- Startskärmen: Starta nytt (Start, om det inte finns någon sparning) leder till kapitelskärmen, Fortsätt hoppar över den. Båda går via skärmen `#koppla`, med QR-koden och hundarna, där man går vidare med eller utan telefon. Har båda hundarna en telefon går den vidare av sig själv (`borjaSjalv` i `main.ts`, `INST.nat.badaTid`). Fortsätt visas bara när det finns en sparning som inte är klar.
- Rutan med QR-koden under spelet har den lediga hundens färg. Den blir grön när någon hoppar in och hunden svarar med ett skall, den försvinner när båda hundarna har en spelare, och den blir stor om ingen spelar alls (`uppdatera` i `main.ts`). Den är borta i scenerna, bakom kapitelskylten och på slutskärmen. Lägg inget viktigt i det hörnet.
- Musiken börjar på startskärmen, men ljud kräver ett tryck på spelskärmen först, det är webbläsarens regel. På pekskärmar räknas trycket när fingret lyfts, och musiken måste starta i samma tryck (`vackLjudet` i `ljud.ts`). Döljs sidan tystnar allt.
- Ljud som går runt, som motorn, bäcken och fåglarna (`runt` i `inspelat.ts`), måste begäras i varje bild. Slutar någon be om dem tonar de ut av sig själva, och i menyer och paus är de tysta.
- Nya ljud måste vara CC0 eller public domain och skrivs in med källa i `LICENSER.md`, det testas. Ljuden ligger under musiken: puttrande och porlande minst 3 dB lägre, och bara det som är viktigt i spelet lika starkt som musikens toppar.
- `src/vaken.ts` håller skärmen vaken, både på telefonen och på spelskärmen. Den som styr med telefonen rör aldrig spelskärmen, så annars släcks en surfplatta mitt i spelet. Har ingen rört något på tio minuter (`slackEfter`) får den släckas.
- Former som bara är till för att slås ihop ska släppas efteråt (`delar.length = 0`). Något som ritas minns annars hela listan, och då tar världen dubbelt så mycket minne.
- iPhone saknar vibration och helskärm. Svara med ljud och blink.

## Kapitel 3, Lysande bokskogen

- Reglerna ligger i `src/regler/skogen.ts` (läs dem med `iSkogen(v)`), tiderna och måtten i `INST.skog` och platserna i `SKOGEN` i banfilen. Stenar, lyktblommor och rötter ligger i listor där (`STENAR`, `LYKTFOT`, `BOKROT`), som både bilden och `foremal()` läser. `foremal()` ger dem en kropp, och datorns hund går runt dem.
- Allt som lyser går genom `skogsljus.ts`. `lys()` säger hur mycket en form lyser och `vaken()` hur vaken den är, och det som sover är grått. `Sken` är glansen runt om och ljuset på marken. Hundarna ska alltid synas tydligt: glansen tunnas ut framför dem, och `bak` lägger den bakom saken.
- `Klunga` ritar allt som är likadant i ett ritanrop. Det som är längst bort är litet och växer när man kommer närmare, så att inget dyker upp. Stora runda saker får `jamnkontur()`, som är lika tjock på alla avstånd.
- Bitvis är det mörkt på riktigt (`src/regler/skogsmorker.ts`). Den stora bär en lykta i svansen, och skallet är en våg av ljus över marken. `upplyst()` säger var det går att gå, och bilden läser samma svar. Den som går ut i mörkret blir rädd och går själv tillbaka. `skogsvag.ts` är vägen genom mörkret, för datorns hund och för det som visar vägen.
- Att klättra och att gå ovanpå något smalt är `src/regler/klattring.ts` (`StamLage` och `GangLage`). Vägarna över klyftorna är `skogsbroar.ts`: trädet som böjer sig under den stora, roten som gungar och den ihåliga boken.
- Ugglan har sina regler i `src/regler/ugglan.ts` och bilden i `uggla.ts`. Hon tittar på sex sätt, alltid i samma ordning, så att det går att lära sig. Snarkningen hör till spelet: tystnar den är hon på väg att titta upp. Rör sig någon i ljuset blåser hon båda tillbaka till början av gläntan.
- `skogskamera.ts` filmar när hon vaknar och flyger. Dimman lättar med hennes vingslag (`dimlatt`), så att ravinen växer fram mjukt. Då är bilden som tyngst, runt 790 000 trianglar: mät där om något läggs till.
- Scenen dit börjar vid den delade pumpan i `skogsresan.ts` och byter till kapitlets egen värld i mörkret bakom en stam. Resten är `skogsankomst.ts`, där svamparna tänds en efter en (`ljusfront`).
- Himlen är dyrast av allt i bilden. Därför ritas den efter allt som är tätt (`renderOrder` 5), så att bara det som syns av den målas.
- Kör `tester/bokskogen*.test.ts` när banan eller reglerna ändras och `tester/skogsresan.test.ts` när scenen eller starten ändras.

## Korallrevet (kapitel 4)

- Reglerna samlas i `src/regler/havet.ts`: `simning.ts` (simtagen och slangen som håller ihop hundarna), `revet.ts` (pusslen), `roddbat.ts`, `havshyss.ts`, `vraket.ts` (ubåten, vraket och färden upp) och `simhund.ts` (datorns hund). Allt som går att justera ligger i `INST.hav`.
- Pärlorna sitter i tre snäckor med var sitt sätt att öppna dem (`src/regler/snackorna.ts`). De träs på slangen och lyser upp vägen (`parlband.ts`), väcker porten och blir ljuset i ubåtens lykta. Klipporna och bankarna står i `src/varldar/revvallar.ts`, som både kropparna och bilden läser.
- Slangen drar aldrig med ett ryck. Den kan hakas fast i saker och lägger sig runt en stolpe (`krokar`) när hundarna simmar på var sin sida. Så fungerar alla pussel där båda drar.
- Slangen i bild (`slangvy.ts`) går alltid runt hundarna och glaset, aldrig igenom: `inTill()` ger den sista biten in till hjälmen och `undvik()` rundar av böjarna. Scenen dit använder samma delar.
- Bilden börjar i `src/spelskarm/havsvy.ts`. Allt under vattnet går genom `ihav()` i `havsfarg.ts`, som ger ljusnätet från ytan.
- Ljuden ligger i `havsljud.ts`: `HAVSLATER` säger vilka inspelningar som hör till varje händelse, med toner i C-dur ovanpå, som musiken. `Havsbrus` sköter bakgrunden, som byts när ubåten bryter ytan. Tassarna är tysta när hunden simmar (`tass` i `havsvy.ts`).
- Runt varje skål är det luft på riktigt (`INST.hav.luft`). Där faller hunden ner till skålen, glaset i hjälmen lyfter av sig självt och hänger i slangen (`glaset` i `slangvy.ts`), och det sätter sig på plats när hunden simmar ut.
- Det som står framför hundarna på banan eller nära kameran blir genomskinligt (`fonster` i `havsfarg.ts`): kortet släcker en del av bildens fyra prov per bildpunkt. Linjen smalnar av och är alltid helt borta innan ytan börjar blekna, och varje sten i reven och varje fisk bleknar i ett stycke. Ställ därför aldrig en egen kamera närmare än 7 m.
- Ubåten ritas i `ubat.ts`, som andra scener kan använda. Färden i bild är `fard.ts`, och då syns vraket i genomskärning.
- Godis och guldben med `egen` delas ut av kapitlets regler, och `vy.egenplats` säger var de syns.
- Scenen dit är `dyket.ts`, med bryggan och skogskanten i `gryning.ts`. Den spelas i kapitlets egen värld, ovanför ytan (`YTAN`). `tester/dyket.test.ts` mäter att inget skär i något annat.

## Kapitel 5, Godisfabriken

- Hundarna är ofta på olika platser och hjälper varandra på avstånd. Båda ska synas i samma bild, och det den ena gör ska synas direkt hos den andra.
- `src/regler/fabriken.ts` håller ihop reglerna. Varje maskin är en egen del: `banden.ts`, `kontrollrum.ts` (klon, pressen och spritsen), `degrummet.ts` (kexet, flotten och degen), `snodden.ts`, `degmaskinen.ts`, `klibbet.ts`, `sockret.ts`, `chokladkanan.ts` och `fabriksfynd.ts` (guldbenen, hyssen och lastporten). Tiderna ligger i `INST.fabrik` och platserna i `data` i banan. Bilden läser samma data, så flytta aldrig något bara i bilden.
- `passager` i banan är alla band och broar. Därifrån får datorns hund och tassarna på marken sin väg (`vag` i `tillagg.ts`). `finns` gömmer godis och ben som är inlåsta, `skjuts` bär hunden som ett band gör, och `nara` på ett moment låter datorns hund börja fast spelaren är långt borta.
- Ingen kan ta sig vidare så att vännen blir kvar. Klons kula öppnas först när båda är uppe (`oppen`), hissen går först när gräddtrappan är klar, och såsen i rutschkanan rinner uppåt tills båda är där uppe (`samlas` på bandet).
- Mellan `delat.fran` och `delat.till` har den lilla och den stora var sin väg. Den som hamnar på vännens studsar tillbaka till sin egen (`hemma` och `minns` i `fabriken.ts`). `vagg` i `tillagg.ts` säger var väggarna står, så att datorns hund inte letar sig rakt igenom dem.
- Bilden börjar i `fabrikvy.ts` och formerna ligger i `fabriksform.ts`. `Skara` ritar många likadana saker i ett anrop. En svarvad form skrivs nerifrån och upp längs utsidan, annars blir den svart.
- I sockerklibbet (`klibbet.ts`) kommer ingen loss själv: ett skall ger den stora karamellskal på tassarna, och den stora drar loss den lilla med svansen. Hjälper ingen smälter det av sig självt. En annan del kan lägga ut egna klickar i `flackar`, som på bandet.
- Den som äter en sockerbit (`sockret.ts`) springer dubbelt så fort en liten stund. Det behövs för bandet som går för fort och för bron av rån som rasar. Efter två missar blir det lättare (`latt` i `INST.fabrik.socker`).
- Finalen är chokladkanan (`chokladkanan.ts`), där hundarna åker i var sin ränna och öppnar luckorna för varandra i farten. `rannorna()` räknar ut var rännorna går, och reglerna, benen och bilden läser den.
- Varje händelse `fabrik:…` har en rad i `LJUD` i `fabriksljud.ts`, det testas. Det som går runt ligger i `slingor` i samma fil. `plats` på en scen ger den en annan bakgrund än kapitlets.
- Lamporna på degmaskinens mössa tänds en i taget när armarna sitter fast. Bakom maskinen skymmer mössan golvet, därför ligger jättegodiset (`fastnat`) där.
- Från sista skålen går dagen mot kväll (`fabriksskymning.ts`). Lastkajens mintgröna golv, den röda kanten och snön utanför är platsen där nästa scen börjar.
- Scenen dit är `fabriksresan.ts` (stranden, ubåten och kajen) och `fabriksankomst.ts` (bandet in genom luckan). `tester/fabriksresan.test.ts` mäter att inget skär. Kör den när scenen eller början av banan ändras.

## Kapitel 6, Norrskensfjället

- Reglerna samlas i `src/regler/fjallet.ts` (läs dem med `v.egna as Fjallet`), en fil per idé: `repet.ts`, `slungan.ts`, `isproppen.ts`, `isblock.ts`, `blasten.ts`, `norrsken.ts`, `slade.ts`, `toppen.ts`, `kulan.ts` (snögubbens huvud på isplätten), `snodrivan.ts` (drivan som blir en bro), `vinschen.ts` (Echo vevar upp Kåda), `bjornen.ts` och `gondolen.ts` (den trasiga linbanan). Tiderna ligger i `INST.fjall` och höjderna i `HOJD` i banfilen.
- `fjallvy.ts` håller ihop bilden. Marken är osynliga block i banan och ritas av `fjallmark.ts`, fråga `yta(x, z)` hur hög den är. Snö och is målas med `kallt` i `fjallfarg.ts`.
- `fjallkamera.ts` tar över kameran på norrskensvägen, släden och toppen, och `fjalljus.ts` byter ljus längs vägen (`VAGEN`). Ett nytt kameraläge får en tid i `BYTE`, så att bytet blir mjukt.
- I blåsten är det lä bakom den stora. Den som bara håller spaken framåt stannar i läet, och blåser den lilla bort rullar den in i spåret. `storm` i `blastvy.ts` styr kameran, diset, snöfallet och vinden som hörs.
- Den som har hamnat där den inte kommer vidare hämtas av en bubbla (`fel` på momentet i banfilen). `iGropen` gäller groparna: är vännen för långt bort får hunden inte gå omvägen till backen. `stup` i banfilen är platser som datorns hund aldrig letar väg förbi, och isblock som inte är framme går den runt.
- Den som ramlar från norrskenet bärs tillbaka av ett moln dit den gick senast, så länge det lyser där (`plats` i `norrsken.ts`), annars till marken. Bandet väntar så länge molnet är på väg.
- Isfläckarna (`isflackar.ts`, `flackar` i banfilen) går inte att styra på: `spaken` i `tillagg.ts` låser riktningen tills hunden är av isen. Tar det stopp får den skjuta ifrån åt ett nytt håll. Reglerna och bilden (`isflackvy.ts`) läser samma kant ur `flackkant`. Lägg dem aldrig där någon ska stå, vid en skål eller så att man glider över en kant, det testas i `tester/isflackarna.test.ts`. Den runda isen vid pålen och golvet i tunnlarna är en annan is (`is`), som är hal men går att styra på.
- Isbjörnen ser den som är i det ljusa på snön. Den som har rullat sig i snö syns inte, och hundarna lockar henne åt varandra. Den som blir sedd blåses tillbaka ett steg. Efter två missar blir hon lugnare.
- På toppen står en hög driva med något under (`toppdriva.ts`, platsen är `TOPPDRIVAN` i banfilen). Lite av snön rasar när hundarna ylar.
- Scenen dit börjar på kajen där kapitel 5 slutar. `lastporten.ts` bygger den av Godisfabrikens egna former (`portform`, `kajform`, `kassen`), så ändras kajen där ändras den också här. Kör då `tester/linbaneresan.test.ts`.
- Allt som klingar går i skalan F, G, A, C, D.
- Kör `tester/norrskensfjallet.test.ts` när banan eller reglerna ändras och `tester/linbaneresan.test.ts` när scenen eller starten ändras.

## Kapitel 7, Månen

- Reglerna samlas i `src/regler/rymd.ts` (läs dem med `v.egna as Rymd`), en fil per idé: `landaren.ts`, `dalen.ts` och `manbilen.ts`, `meteorerna.ts`, `svavsten.ts`, `stjarnsvans.ts`, `hoppbanan.ts`, `skallbro.ts`, `planet.ts`, `tefat.ts`, `stjarnan.ts`, `ljussten.ts` och `doften.ts`. Räknehjälpen ligger i `rymdtal.ts`. Allt som går att justera ligger i `INST.rymd`, och platserna är konstanter överst i banfilen (`START`, `DALEN`, `HOPP`, `RINGEN` och så vidare). Bilden och testerna läser dem därifrån.
- Hoppen är dubbelt så höga och tar dubbelt så lång tid (`tyngd`). Den som håller hoppet inne simmar en bit till i luften. Skallet syns som en ring (`Skallring`) som studsar mot stenar som Kåda håller.
- Den som missar bärs alltid upp igen av en virvel av stjärnstoft (`fanga` i `rymd.ts`, `virveln.ts` i bilden). `till` säger vart, och platsen får röra sig under tiden.
- Kapitlets hundar åker ofta med något. Då är `ombord` sakens id och `styr` i sakens fil flyttar hunden i varje steg.
- Landaren: Echo klättrar in och vrider på knappen, Kåda riktar parabolen med svansen. Lamporna runt fönstret visar hur rätt den pekar.
- Månbilen kör av sig själv genom dalen, som inte har några kroppar: fråga `bilen.mark(x, z)` hur hög marken är. Kåda styr med sin tyngd och trycker ner fjädrarna, Echo skäller igång raketerna precis före kanten (`fonster`). Ringarna i luften är värda ben. Stenarna som faller syns alltid som en ring på marken först.
- Stenregnet till fots: Kåda bär bilens solcell som tak, Echo hämtar ungarna mellan slagen, och sist får de jättestenen att klyva berget. Efter två missar i rad blir takten lugnare (`snall`).
- Hoppbanan: Echo hoppar och Kåda åker i vagnen, de byter aldrig roller. En sten tänds när Echo landar, ljuset går i kabeln, vagnen rullar ett steg (`station`) och då vaknar nästa sten. Kåda håller fast dem som snurrar och driver. Allt före den ligger `RAVINEN.langre` meter längre fram än förut, och `manmark.ts` drar ut sidorna lika mycket.
- Färden under stjärnan: lutar sig båda åt samma håll svingar de igenom ringarna (`ringar`), och varje ring ger mer fart. Missar man dem kommer man ändå fram.
- Slutet är två moment vid samma ring, `muggen` och `ylet`. Först ylar de utan svar, sedan lägger var och en sina tre saker bara genom att gå till sina platser, och muggen öppnar sig själv när ringen är hel. Kratern runt `RINGEN` är platsen där nästa scen börjar: ser den annorlunda ut ändras den också där.
- Bilden börjar i `src/spelskarm/manen.ts`, som håller ihop allt och har kamerans lägen (`utsikten`). Varje läge har ett namn, och bytet mellan två glider. `sikten` säger var man ska se längre än vanligt. `rymdform.ts` har det gemensamma: `Man`, `Jamn` (mjuka mellanlägen), `Gnistor`, `Stoft`, stenar och färger. Det som måste komma efter hundarnas ställning läggs i `m.efter`.
- Marken är en enda yta (`manmark.ts`) med kratrar, dalen och de djupa sprickorna. Fråga `mark.relief`, `mark.yta` och `mark.botten`.
- Solen står lägre än i andra kapitel (`SOLEN` i `spelskarm/manen.ts`), så att skuggorna blir långa. Månen har inga moln.
- Varje händelse `rymd:…` har en rad i `LATER` i `rymdljud.ts`, det testas. Alla toner går i C-dur, så att det som låter ihop stämmer. `MELODI` är melodin hem.
- Scenen dit är `manresa.ts`, med raketen (`raket.ts`), kabinen (`raketkabin.ts`), himlen (`natthimmel.ts`) och landningen i kapitlets egen värld (`manlandning.ts`). Månen får inte synas före `BILD.glimt`, det testas.
- Kör `tester/man*.test.ts` när banan eller reglerna ändras, `tester/manresan.test.ts` när scenen eller starten ändras och `tester/stjarnfallet.test.ts` när kratern i slutet ändras.

## Kapitel 8, Öknen

- Reglerna samlas i `src/regler/oknen.ts` (läs dem med `iOknen(v)`), en fil per idé i `src/regler/oken/`. Tiderna ligger i `INST.oken` och platserna i `OKEN` och konstanterna överst i banfilen. `samspel.ts` är gemensam: `Lugnet` gör det snällare efter två missar och `Ihop` ser om båda trycker samtidigt.
- Solen i bild är samma sol som i reglerna. Het sand är farlig bara där det är sol, så inget annat än stolparna i reglerna får kasta skugga på den.
- Krafterna är kaktussaften (fart, `kaktussaft.ts`) och skarabén (styrka, `bollen.ts`). Glansen runt hunden är `Kraftglans` i `src/spelskarm/oken/krafter.ts`.
- Bilden börjar i `src/spelskarm/oknvy.ts`, med en `Del` per pussel i `src/spelskarm/oken/`. `mark.ts` är hela sanden: fråga `yta(x, z)`. `stamning.ts` är ljuset och kamerans lägen, `himmel.ts` den målade himlen, `form.ts` och `tempel.ts` formerna, och `Stilla` lägger ihop allt som står still.
- I grottan är det mörkt på riktigt: Kåda bär facklan i svansen, och det som lyser går genom `lyktor`. Nollställ dem när grottan är slut.
- Tidsmaskinen (`tidsmaskin.ts`, `Kabin`) kommer upp på taket efter ylet. Där börjar nästa scen, därför är `slutEfter` längre än i andra kapitel.
- Varje händelse `oken:…` har en rad i `LJUD` i `okenljud.ts`, det testas. Alla ben syns från början och går att ta, det testas i `tester/oknenbenen.test.ts`.
- Scenen dit är `oken/stjarnfallet.ts` (månen, bron och soluppgången) och `oken/dynlandning.ts` (dynen bakom starten, i kapitlets egen värld). `gryning` i `stamning.ts` är natten där. `tester/stjarnfallet.test.ts` mäter att inget skär.
- Kör `tester/oknen*.test.ts` när banan eller reglerna ändras.

## Kapitel 9, Dinosauriedjungeln

- Reglerna samlas i `src/regler/djungeln.ts` (läs dem med `iDjungeln(v)`), en fil per pussel i `src/regler/djungel/`. Tiderna ligger i `INST.dino` och platserna i `DJUNGEL` i banfilen. `src/regler/samspel.ts` är gemensam med öknen.
- Chilin är kapitlets kraft (`chilin.ts`): den lilla blir snabb och får eld i munnen en kort stund. Elden bränner riset, men gejsrarna släcker den om inte den stora sitter på dem.
- Lianerna (`lianerna.ts`): de första har en var, den tjocka bär båda, och i trapetsen fångar den stora den lilla i farten.
- Den som sprutar vatten på lavan gör den till sten en kort stund (`lavan.ts`), så att vännen kan springa över.
- Bilden börjar i `src/spelskarm/djungelvy.ts`, med en `Del` per pussel i `src/spelskarm/djungel/`. `mark.ts` är marken: fråga `yta(x, z)`. `stamning.ts` är ljuset och kamerans lägen, `himmel.ts` vulkanen och det svarta hålet, `dinos.ts` djuren.
- Det svarta hålet hänger över vulkanen från början och växer för varje del av banan. Där börjar nästa scen.
- `Stilla.lagg(form, x, y, z)` lägger saken i det stycke av banan där `z` är. Baka aldrig in platsen i formen, då ritas den hela tiden.
- Varje händelse `dino:…` har en rad i `LJUD` i `djungelljud.ts`, det testas. Alla ben syns från början och går att ta, det testas i `tester/djungelbenen.test.ts`.
- Scenen dit är `djungel/tidsresan.ts` (inne i tidsmaskinen) och `djungel/nedslag.ts` (fallet ner genom träden, i kapitlets egen värld). Spillrorna efter maskinen (`spillror.ts`) ligger kvar bakom starten.
- Kör `tester/djungel*.test.ts` när banan eller reglerna ändras och `tester/tidsresan.test.ts` när scenen eller starten ändras.

## Kapitel 10, Kontoret

- Reglerna samlas i `src/regler/kontoret.ts` (läs dem med `kontoret(v)`), en fil per pussel i `src/regler/kontor/`. Tiderna ligger i `INST.kontor`. Platserna står som konstanter överst i varje regelfil, och banan, bilden och testerna läser dem därifrån.
- `kontor/vagen.ts` hittar vägen runt allt som står på golvet, både för datorns hund och för tassarna som visar vägen. Står något nytt i vägen som rör sig eller faller läggs det i `hinder()` i sin regelfil. Ett måls `nara` får aldrig vara större än så långt som knappen når, annars står hunden och trycker i tomma luften.
- Mellan två golv går den bara på det som står i `bro()`, som pappret. Ute i vattnet eller bollhavet går den till närmaste strand, aldrig rakt mot målet.
- Inget får stå så att det blir en ficka på golvet där en hund får plats men inte kommer ut, det testas för varje decimeter. Inget får heller hänga lägre än en hund är hög, då kilas den fast under kanten. Ett moment där båda ska förbi en vägg är klart precis bakom väggen, annars finns det en remsa där den ena står och väntar.
- Bilden börjar i `src/spelskarm/kontorvy.ts`, med en `Del` per pussel i `src/spelskarm/kontor/`. `form.ts` har färgerna (`K`) och sakerna längs väggarna, `rum.ts` golven och fönstren, `stamning.ts` ljuset från morgon till skymning.
- Allt som kan komma mellan kameran och en hund byggs med `snittsak()` i `snitt.ts` och rivs upp i ett titthål runt hunden. Använd det aldrig på något som hundarna står på, då blir det hål i golvet.
- `Samling` ritar allt stelt som rör sig i ett ritanrop, `Stel` många likadana saker och `iEtt` i `dockor.ts` hela familjen.
- Pappersflygplanet viks i `kontor/vikning.ts` och flygs i `kontor/flygning.ts`: hindren, vindpustarna och den bästa vägen står överst där. Städroboten (`kontor/roboten.ts`) följer smutsiga tassar, och det sista låset (`kontor/laset.ts`) går Echo runt i, medan Kåda drar i linorna utanför.
- I glashissen tänder hundarna platserna i utsikten varannan gång och månen ihop (`kontor/hissen.ts`), och den första lampan under skrivbordet väcker de varannan gång (`kontor/lampor.ts`). `tur` säger vems tur det är, och både bilden och datorns hund läser den. Trycker ingen i hissen kommer de fram ändå.
- Glashissen står still i reglerna. I bild är det allt utanför som sjunker (`hissvy.ts`), och utsikten är hela resan på riktiga avstånd (`utsikt.ts`).
- `riktiga.ts` hämtar fabriken, ubåten och gondolerna ur de andra kapitlen i grövre form, till utsikten och hemresan. Ser de annorlunda ut där ändras de här också.
- Scenen dit är `svartahalet.ts` (hålet och tunneln där tiden går framåt) och `lonnfroet.ts` (ut över staden och ner på gatan, i kapitlets egen värld). Hålet, tunneln, sakerna som far förbi och helikoptern med kassen ligger i `halet.ts`. Helikoptern står kvar på gatan utanför bilden när spelet börjar, det testas.
- Kapitlet har ingen `nasta`. När sista dörren går upp lämnar `slut` i `kapitelvy.ts` scenen `slutet.ts`: rummet, segerskärmen (`segern.ts`), hemresan (`hemresan.ts`) och nästa morgon (`morgonen.ts`). Sedan är man tillbaka på startskärmen. `forbered` gör i ordning scenerna redan när kapitlet byggs.
- Medan hundarna springer in krymper världen till vanlig storlek. Bild, kamera och test läser samma mått och tider i `krympningen.ts`.
- Mattes passerkort byter hals i `remmen.ts`. Samma tabell (`OGLAN`) styr remmen och hennes händer, så att de alltid möts, och tiderna i `REM` styr också hennes min och ljuden. Remmen får aldrig gå in i något huvud och paraplyet aldrig skymma något ansikte, det testas.
- Segerskärmen räknar godiset ur `hamtaSkatten()`. Är allt godis i hela spelet hittat får hundarna gyllene halsband (`guldbandet.ts`).
- Varje händelse `kontor:…` har en rad i `LJUD` i `kontorsljud.ts`, och slutets ljud ligger i listorna i `slutljud.ts`. Det testas. Bakgrunden byts från rum till rum, därför finns ingen rad i `BAKGRUND`.
- Kör `tester/kontoret.test.ts` när banan eller reglerna ändras, `tester/svartahalet.test.ts` när scenen dit eller starten ändras och `tester/slutet.test.ts` när något efter sista dörren ändras.

## Ett nytt kapitel

Banan i `src/varldar/`, reglerna i `src/regler/` och bilden i `src/spelskarm/` får egna filer. I de gemensamma filerna läggs bara en rad till på varje ställe: `KAPITEL` i `src/varldar/index.ts`, `miljo` i `bana.ts`, `LANDSKAP` i `landskap.ts`, `KAPITELVYER` i `kapitelvy.ts`, `RESOR` i `main.ts`, `BILDER` i `tester/e2e/kapitelbilder.mjs`, `varld3` och så vidare i `tester/e2e/telefoner.mjs` och `kor.mjs`. Kapitlet före får rätt `nasta`. Ljuden: `KAPITLETS` i `inspelat.ts` (inspelningar som bara hörs i kapitlet, de hämtas när det byggs), `BAKGRUND` i `ljud.ts` och `MARKEN` i `underlag.ts`. En slinga behöver sin exakta längd i `VARV`. Har kapitlet fler scener än den dit skrivs de in i `forbered` i `kapitelvy.ts`.

## Kommandon

- `npm run dev`, `npm test` (reglerna), `npm run typer`, `npm run build`
- `npm run test:e2e` – riktig Chrome och riktiga anslutningstjänster, kräver bygge och nät. Bilder hamnar i `tester/e2e/bilder/`: granska dem innan något kallas klart.
- Push till `main` testar, bygger och publicerar på GitHub Pages. Tangenten 0 visar mätvärden i spelet.
