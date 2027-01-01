// Alla startvärden på ett ställe. Ändra här när ni har provspelat.
export const INST = {
  /** Fysikens fasta steg i sekunder. */
  steg: 1 / 60,
  /** Så länge tassarna går på startskärmen innan knapparna kommer, i sekunder. */
  laddtid: 2.8,
  rorelse: {
    fart: 7, // m/s
    hopplangd: 3, // m i full fart. Höjden står i varje karaktärs egen fil.
    acceleration: 90, // m/s², högt värde = direkt känsla
    hoppBuffert: 0.15, // s, ett tryck strax före landning sparas
    kantTid: 0.12, // s, extra tid att hoppa efter en kant
    vridfart: 16, // hur snabbt hunden vänder sig
    stegtakt: 17, // hur snabbt benen går i full fart, bara utseende
  },
  forma: {
    radie: 6, // m, lika långt för skall och klibb
    knuffFart: 2.4, // m/s
    rullFart: 3, // m/s, stenar som rullar åt alla håll
    blommaRubbas: 1.5, // m som den som håller kan flytta blommorna i sidled
    rankan: [0.15, 0.2], // s innan den första blomman på en ranka öppnas, och sedan mellan varje
  },
  samtidigt: 1, // s, värld 1–5
  tryck: { antal: 3, glapp: 0.5, langst: [7, 4, 10, 5], paus: 1 }, // så många tryck tätt i rad på handlingsknappen räknas som att hålla den inne, s från det ena till nästa, och hur länge det gäller i sträck innan det tar paus (olika länge varje gång, så att pausen inte alltid träffar samma ögonblick)
  /** Bubblan bär tillbaka den som har ramlat i och spricker så fort den är framme, dock aldrig före minst (s). fart och bar är hur snabbt den åker. Den som har hamnat på fel sida om något hämtas till vännen efter hamtar (s), i en båge så här högt (m). Sitter vännen på något som inte har åkt längre än sitter (m) väntar det, och då bärs hunden dit. */
  bubbla: { minst: 0.4, fart: 5, hamtar: 3, bar: 2.8, hojd: 4.4, sitter: 6.5, /** s som en hund får hänga fastkilad i luften innan den bärs tillbaka */ kilad: 1.2 },
  isarMax: 22, // m mellan hundarna
  /** satsTid är hur länge den tar sats, kastTid hur länge den skakar innan hundarna flyger av. */
  humla: { fart: 5, sidled: 5.5, hojdled: 4.5, satsTid: 0.95, kastTid: 0.7 },
  /** Hjälpen när humlan eller jättepumpan står still vid något: s innan den kommer första gången, hur mycket fortare för varje miss, som snabbast, s tills den drar för fullt, och s som räknas som en miss. */
  hjalpen: { efter: 5, fortare: 0.6, minst: 0.7, mjuk: 0.6, miss: 0.4 },
  slut: { rakna: [0.6, 2.8], matare: 3.3, klar: 8.6 }, // s på slutskärmen: godiset räknas, sedan kommer mätaren fram, och när den är full börjar nästa kapitel
  benEfter: [30, 60, 90], // ben som ger ett, två och tre guldben på slutskärmen
  guldben: 5, // så många ben är ett av de stora guldbenen värt
  /** Medaljerna. ihop: så tätt måste två hopp eller skall komma (s), glom: så länge väntar det första. lera: s mellan att de rullar sig. takt och duett: så många gånger i rad. visas: s som den hänger i bild. */
  medalj: { ihop: 0.15, glom: 1.5, lera: 1.2, takt: 5, duett: 3, visas: 3.6 },
  fullt: 100, // fler ben än så ger inget kapitel, hur mycket man än hittar
  tillbaka: { upp: 0.6, ner: 0.75, paus: 2 }, // s som hundarna svävar upp i var sin bubbla och ner vid skålen, och så länge efteråt som knappen vilar
  /** Båten: s över vattnet, m/s i sidled, så många m åt sidan den får gå, och hur mycket den svänger när bara en av hundarna lutar sig. */
  bat: { tid: 9, fart: 4.4, bredd: 4.2, ensam: 0.35, luta: 0.15 },
  grodhopp: 0.6, // s mellan grodans hopp när någon har skällt på den
  /** Gungbrädan: sekunder för att slå över, och hur högt den kastar. */
  vipp: { tid: 0.2, kast: 4.6 },
  /** Maskinerna för två: meter per sekund, radianer per sekund och sekunder. */
  maskin: { fart: 5.2, medPlog: 3.9, medLast: 2.2, vrid: 2.3, sving: 1.25, plog: 0.45, skopa: 0.75, arm: 0.6, dra: 1.7, byt: 0.85, vatten: 7, dike: 3.2, parkera: 5.4, /** m/s som traktorn backar när den har kommit för långt fram i spåret, och som den högst knuffas undan av något. */ backar: 2.6, glider: 5 },
  /** Ankorna i bäcken vid grusbron: så långt bort hör de tutan (m), så länge håller de sig undan och så mycket längre för varje miss (s), efter så många sekunder utan tuta simmar de undan själva, och så snart tutar datorns hund. Farten när de simmar och flyr, och så länge de flaxar. `nyfikna` är hur långt bort lastaren är när de simmar dit. */
  ankor: { hors: 7, tid: 2.5, mer: 0.5, sjalva: 8, tutar: 0.7, igen: 1.4, simmar: 2.1, flyr: 6.5, flax: 1, nyfikna: 17 },
  /** Jättepumpan: farten när ingen, en eller båda springer, och hur fort den går i sidled när båda styr åt samma håll. */
  rull: { fart: [3, 4.6, 6.6], /** m/s åt sidan när båda styr åt samma håll, och hur stor del av det en ensam klarar. */ sidled: 6, ensam: 0.28, /** Så nära ett ben måste den rulla för att få med det. */ tar: 3, undan: 2.9, /** Farten som grävmaskinens slag ger, och hur många sekunder den varar. */ small: 5, smallTid: 1.8 },
  /** Fåren: farten när de springer och går, så länge ett skall skrämmer dem, hur snart de går tillbaka och hur nära grinden de följer efter varandra. */
  vall: { fart: 5, ga: 1.6, radd: 1.35, lugn: 3.2, sjalv: 3.4, vrid: 9, r: 0.6, skygg: 1.1, hopp: 0.85, hojd: 0.26, mellan: 0.46, grind: 0.35, vantar: 0.9, /** För varje gång de har gått hem igen står de kvar så många sekunder längre nästa gång, och som mest så mycket. */ talamod: 1.5, mest: 9 },
  /** Godisfabriken: meter, sekunder och meter per sekund. */
  fabrik: {
    /** Varje miss gör just det stället lite lättare, så här många gånger. Då går det för vem som helst. */
    mest: 12,
    /** Banden går fortare mot en hund än den springer. `vand` är hur lång tid det tar för dem att byta håll, och `tid` hur länge ett skall i tratten räcker. */
    band: { mot: 8.4, med: 3.6, vand: 0.7, tid: 6.5, rutsch: 6, /** Så stor del av bandets fart framåt som blir kvar för den som springer mot pilarna. */ trots: 0.4 },
    /** Skumgodiset under banden: så djupt sjunker hunden, och så högt studsar den på väg tillbaka. */
    skum: { sjunk: 0.2, tid: 0.95, hojd: 2.7, varv: 1 },
    /** Popcornkitteln, en gång i taget: så många tramp på bälgen tills kornen hoppar, och så många sekunder de hoppar innan kitteln tutar. */
    popcorn: {
      tramp: [6, 5, 4], fonster: [1.7, 1.15, 0.8], /** Så mycket längre blir det för varje miss. */ latt: 0.35,
      /** Sekunder mellan två tramp, och hur fort det svalnar när ingen trampar. Ett skall så här strax före räknas ändå. */
      vila: 0.26, svalnar: 0.07, nyss: 0.3,
      /** Kitteln tutar så länge, och så varm är den sedan. Ett för tidigt skall kostar lite värme. */
      tutar: 1, efter: 0.4, puff: 0.2,
      /** Så nära locket når skallet, och så nära står den som lyfts. Lyftet, rännan ner och kullen som växer, i sekunder. */
      hors: 5.4, nara: 2.6, lyft: { hojd: 2.2, tid: 0.95, varv: 1 }, ranna: 0.7, vaxer: 0.9,
    },
    /** Lakritssnöret: så långt den stora backar (meter) och så lång tid det tar, och hur spänt det måste vara för att nå muren. */
    lakrits: {
      drag: 2.6, tid: 1, racker: 0.6,
      /** Luckan i den första muren: hur länge den är öppen och hur länge den är stängd. */
      oppen: 1.2, stangd: 1.5,
      /** Flygturen. Ett släpp räknas om luckan är öppen någon gång under tiden. */
      flyg: { hojd: 0.85, tid: 0.75 }, studs: { hojd: 1.1, tid: 0.6 },
      /** Hålet i den andra muren: sekunder fram och tillbaka, så långt bredvid siktet det får vara när den lilla kommer fram, och hur fort siktet flyttas, i meter i sekunden vid muren. */
      hal: { tid: 4.4, nara: 0.85, sikte: 7 },
      /** Efter varje miss: luckan är öppen längre, hålet åker saktare, det får vara längre bredvid siktet och snöret behöver inte vara lika spänt. */
      latt: { oppen: 0.35, tid: 0.08, nara: 0.3, spant: 0.06 }, grind: 0.45,
    },
    /** Tuggummiballongen: meter i sekunden uppåt, neråt och åt sidan, hur trögt den vänder och hur högt den kommer. */
    ballong: {
      upp: 2, ner: 1.15, sida: 3.1, trog: 3.6, tak: 5, /** En ny bubbla blåses upp på så här många sekunder. */ ny: 0.8,
      /** Efter ett skall dallrar den så länge, och blåser den stora så länge till under tiden spricker den. */
      dallrar: 1.05, frist: 0.7,
      /** Kugghjulen som hakar i varandra: hur nära skallet måste vara, hur länge de är isär och hur fort de rör sig. */
      hors: 5, oppet: 2.6, isar: 0.35, grind: 0.8,
      /** Efter varje miss: kugghjulen räknas som mindre (högst så här mycket), hon får blåsa längre, de är isär längre och bubblan sjunker långsammare. */
      latt: { kugg: 0.13, minst: 0.8, frist: 0.25, oppet: 0.6, sjunk: 0.12, /** Efter så många missar studsar den mot kugghjulen i stället för att spricka. */ studs: 2,
        /** Står bubblan och väntar på samma ställe så här länge räknas det som en miss. Efter fyra missar drar den lite mot höjden där det går att komma fram, och efter tio så här fort. */ vantar: 5, drar: [4, 10, 3.4] },
    },
    /** Löpbandet: hur mycket korgen stiger för varje meter hunden springer, och hur fort den sjunker när den stannar. */
    lopband: { upp: 0.13, ner: 0.7 },
    skopor: { upp: 2.4, ner: 1.5, avst: 2.3, tid: 9 },
    /** Gripklon: farten åt sidan, ner och upp, hur nära vännen den tar tag, hur högt den hänger över kulans golv, och kulans fart på skenan. */
    klo: { fart: 9, ner: 12, upp: 8, tar: 2.2, tak: 5.4, skena: 9, hang: 1.95, /** Sekunder mellan två tryck, så långt måste vännen flyttas innan hon ställs ner, och så mycket längre når klon efter varje miss. */ paus: 0.35, kvar: 2.2, latt: 0.25 },
    /** Glaskulornas lock går upp så här många sekunder innan hunden hoppar ut. */
    lock: 0.32,
    /** Pressen: hur många formar i sekunden bordet snurrar förbi, och hur lång tid figuren är i luften. */
    press: { varv: 1.45, stannar: 0.42, flyger: 0.8, /** Efter fel form går pressen inte att trycka ner igen på så länge, om inte rätt form ligger där. */ vilar: 3.6, /** Så mycket längre stannar rätt form efter varje fel form. */ latt: 0.3 },
    /**
     * Spritsen: sekunder för att fylla en klick, munstyckets fart till nästa och sekunder för hissen upp. En färdig klick står i `star` sekunder
     * och sjunker sedan ihop på `sjunker` sekunder, ner till resten `kvar` av höjden. `latt` är hur mycket längre den står för varje gång den lilla inte hann.
     */
    sprits: { klick: 1, flytt: 8, hiss: 1.9, star: 1.8, sjunker: 1.5, kvar: 0.4, latt: 0.6 },
    /** Sockerklibbet: hur många meter den lilla och den stora kommer innan de sitter fast, hur snabbt den stora sjunker i när hon står still, och hur stor del av farten som är kvar till slut. */
    klibb: {
      langd: { liten: 2.6, stor: 0.9 }, sjunker: 0.3, fart: 0.28,
      /** Karamellskalen på tassarna efter ett skall: sekunder, och farten i dem. */
      skor: { tid: 1.3, fart: 0.52 },
      /** Hur långt trådarna sträcks av spaken och av vännens svans, och sekunderna tills det släpper. */
      toj: 0.4, drar: 0.55, drag: 0.55, bage: { hojd: 1.6, tid: 0.62, varv: 1 },
      /** Hjälper ingen släpper det av sig självt: när båda sitter (långt ifrån varandra och nära), och när bara den ena gör det. */
      tva: [2.5, 3.5], ensam: 6, tillbaka: { hojd: 1, tid: 0.55 }, smetar: 2.4,
      /** Klickarna på bandet är så sega att man fastnar på en gång, och så långt från valsen landar den som skrapas av. */
      klick: 0.08, vals: 1.9,
      /** Så mycket längre än vanligt når den stora med svansen. Annars når hon inte den som fastnade precis i kanten på andra sidan floden. */
      nar: 0.9,
    },
    /** Sockerruset: sekunder för att dra upp den tunga vikten, för den att falla och för nästa tag. Släpps den över `racker` slår den ändå. */
    socker: {
      lyft: 0.9, faller: 0.16, sjunker: 0.8, vilar: 0.35, racker: 0.65,
      /** Så många meter backar hon med repet i munnen. Vikten går dubbelt så långt. */
      backar: 1.3,
      /** Så länge är en stor topp sprucken, och så fort växer en ny upp. Bitens tid i luften, hur nära fatet man äter, hur länge man tuggar och hur länge ett tomt fat väntar på nästa bit. */
      sprucken: 1.15, ny: 0.9, flyger: 0.6, nar: 1.45, ater: 0.45, fyller: 1.3,
      /** Sekunder med rus i benen, och hur många gånger fortare det går. */
      rus: 4.2, fart: 2,
      /** Klibbet på bandet: sekunder mellan klickarna, hur långt åt sidan de hamnar, radien och tiden i luften. */
      dropp: { mellan: 1.75, sida: 0.95, r: 0.9, faller: 0.4 },
      /** Bron av rån: sekunder från första tassen tills den rasar, och hur fort det går. Utan rus hinner ingen över. Springer båda faller den så här nära bakom den sista. Sedan sekunder tills nya rån kommer, och för att lägga dem. */
      bro: { vantar: 1, fart: 14, halar: 1.4, ny: 1.1, laggs: 0.8 },
      /** För varje miss: sekunder till med rus, glesare med klibb, en bro som väntar längre, och sprickor som är öppna längre. */
      latt: { rus: 0.45, mellan: 0.5, vantar: 0.12, sprucken: 0.15 },
    },
    /** Krafterna i godiset. För varje miss på samma ställe räcker de så många sekunder till, och när stället är klart är kraften slut efter en liten stund. */
    krafter: {
      latt: 2, efter: 0.7,
      /** Vågen som öppnar luckan i muren: sekunder ner och upp. Sedan grinden som vännen drar upp på andra sidan, och hur fort den sjunker om hon släpper. */
      byte: { vag: 0.35, lucka: 0.3, grind: 1.1, sjunker: 3 },
      /** Kuddarna som blåser upp tuggummibubblan: så djupt måste hunden falla för att det ska bli ett riktigt tryck, sekunder för luften över till vännens kudde, och så många tryck det tar. Vilar de för länge läcker den. */
      pump: { fall: 1.85, luft: 0.24, tryck: 6, minst: 3, /** Så många tryck går förlorade när någon landar på en tom kudde. */ pyser: 0.5, vantar: 2.2, lacker: 0.1, lyft: 1.2 },
      /** Gungbrädan: den höga ändens höjd, fallet som krävs på den, den krympta hundens flykt upp i hinken, och hinkens väg ner. */
      kast: { hog: 0.9, fall: 1.38, nar: 1.15, flykt: { hojd: 2.1, tid: 0.8, varv: 1 }, vaxer: 0.35, ner: 1.2 },
    },
    /** Kexet: hoppet när någon bara skäller på det, och farten när vännen håller fast det samtidigt. */
    kex: { skutt: 3.2, skjut: 17 },
    /** Flotten av två kex: hopphöjden och antalet hopp. `ihop` är hur länge kolan mellan dem håller efter att den stora har tagit tag (kortare för varje hopp, `kortare`), och `nytt` hur länge hon samlar sig för ett nytt tag. `latt` är hur mycket längre det håller för varje miss. `glapp` är springan mellan kexen när ingen kola håller. */
    flotte: { hojd: 1.5, sista: 5, ihop: 1.05, kortare: 0.07, nytt: 0.5, latt: 0.2, glapp: 0.3 },
    /** Lakritssnodden: halva bredden mellan stolparna, så långt den går att dra och hur många sekunder det tar, hur spänd den måste vara för att räcka över, och hur fort mattan rullas ut. */
    snodd: { bredd: 1.5, drag: 2.7, tid: 1.25, racker: 0.6, matta: 1.5 },
    deg: { skall: 0.26, sjunker: 0.18, stiger: 2.4 },
    /** Grytan med godis: skuttet in över kanten, hur länge den lilla rotar runt, när den hittar benet och skuttet ut igen, i sekunder. */
    gryta: { in: 0.62, rota: 1.25, ben: 0.72, ut: 0.7 },
    /** Degmaskinen: hur länge degen sitter kvar på stolpen, hur länge man håller för att den ska stelna, och hur ofta den hickar. */
    maskin: { kladd: 2.6, haller: 1.2, /** Den fjärde armen: så länge är den nere vid stolpen efter ett skall, så mycket längre för varje miss, och efter så många missar fastnar den även om hon håller kvar. */ nere: 0.8, nereLatt: 0.3, sjalv: 6, hicka: 4.4, flyger: 1.45, traff: 1.15, vit: 2.6, mullrar: 1.4, rapar: 2.6, regn: 1.9, /** Så mycket längre sitter degen kvar efter varje gång den har lossnat. */ latt: 0.7 },
    /** Chokladkanan, kapitlets final. */
    kanan: {
      /** Maskinens händer: radien, sekunder upp, skuttet ner i rännan och hur långt ner i den man landar. Chokladen rinner fram i m/s. */
      hand: 1.25, lyft: 2.4, skutt: 0.62, start: 1.4, rinner: 16,
      /** Farten på det flata och som mest, hur mycket fortare det går i en backe, hur snabbt det tar fart, och farten med repet i svansen. Så många meter före räknas som lika, och så många får den ena vara. */
      fart: [6.6, 11], lut: 18, trog: 1.8, dra: 4.2, lika: 2, fore: 7,
      /** Åt sidan: spakens kraft, hur mycket kurvorna trycker utåt och hur långt ut man kommer. Farten uppåt i ett skutt. */
      styr: 9, utat: 0.7, brett: 1, hopp: 4.2,
      /** Repet går från och till, räknat i meter från luckan, och så långt kommer den stora utan att ha tagit tag. Tratten står strax före proppen, och så långt förbi den kommer den lilla utan att ha skällt. */
      rep: [-9, 1.6], sista: -2.4, tratt: -1.5, skallsist: 4.2,
      /** Sekunder för kexluckan att gå upp och falla ner, och tills en stängd lucka öppnar sig själv. */
      upp: 0.4, faller: 0.9, sjalv: 3.5,
      /** Virveln: skuttet i, farten runt i radianer per sekund, hur långt från mitten, hur nära sin sak man måste vara i radianer, hur långt före det som knappen kommer fram, hur mitt emot varandra de måste vara för att trumman ska räkna in, och hur nära varandra de måste göra sitt i sekunder. */
      plums: 0.55, virvel: 1.5, rho: 5.2, fonster: 0.6, snart: 0.5, takt: 0.7, samtidigt: 0.6,
      /** För varje miss: så mycket saktare i rännan och i virveln, så mycket bredare fönster (radianer, som mest `brettast`) och längre emellan (sekunder), och så mycket kortare tills en lucka öppnar sig själv. */
      latt: { fart: 0.035, virvel: 0.045, fonster: 0.12, brettast: 1.35, samtidigt: 0.12, sjalv: 0.06 },
      /** Ut genom hålet: sekunder dit, sekunder i luften och hur högt. Sedan höjden där de slår i grädden, och sekunder i den. */
      sug: 0.9, flyger: 1.9, hogt: 4.2, igradden: 0.95, graddtid: 1.45,
    },
  },
  /** Jättesnigeln: sekunder för att krypa in i skalet, hur länge den stannar där när ingen är nära, och för att titta ut igen. Så nära skalet räknas som nära, och så lång tid tar det för skalet att sjunka ner. */
  snigel: { in: 0.8, inne: 6, ut: 1.5, nara: 1.4, sjunker: 1.15 },
  vaxtTid: 2.5, // s vatten per morot
  /** Äppelträdet och grisen på Traktoråkern. */
  appel: {
    antal: 5, // äpplen som ska i korgen
    nara: 2.1, // m från stammen där den stora kan stöta till
    stot: [0.2, 0.32, 0.62], // s: satsen, smällen och tillbaka
    vila: 0.75, // s mellan två stötar
    darrar: 0.5, // s som äpplet sitter kvar och darrar innan det faller
    tatt: 0.45, // s mellan två som faller nästan samtidigt
    tyngd: 5, // m/s² när de faller. Lite lättare än på riktigt, så att den lilla hinner
    fall: 3.6, // m/s som mest
    fangar: 0.85, // m från korgen som ett äpple får landa
    vanare: { bredare: 0.16, vantar: 0.1, mest: 8 }, // för varje missat äpple når korgen så många m längre och nästa äpple sitter kvar så många s till, som mest så många gånger
    korg: 0.55, // m över marken där korgen hänger
    r: 0.2, // m, hur stort ett äpple är
    vidTraget: 2.2, // m från tråget där korgen kan tömmas
    haller: 0.3, // s tills äpplena trillar ur
    tommer: 0.8, // s tills korgen är tom
    vaknar: 1, // s som grisen sniffar och blinkar
    reser: 0.55, // s tills den står
    gar: 3.6, // m/s till tråget
  },
  /** Myrorna i Trädgården som bär på ett ben. */
  myror: {
    fart: 0.8, // m/s medan de bär
    ut: 5, // m åt sidorna innan de vänder
    vander: 1.6, // m framför dem får en hund stå innan de vänder
    hojd: 0.72, // m över marken bär de benet
    flyger: 0.55, // s i luften när de tappar det
    bage: 1.1, // m högt
    kast: 1.3, // m mot den som skällde
    yr: 1.9, // s som de springer runt och letar
    hem: 2.6, // m/s hem
  },
  /** Vattenspridaren i Trädgården. */
  spridare: {
    nara: 1.05, // m från slangen räknas som att stå på den
    latt: 0.3, // så mycket kläms slangen av den som är liten
    klam: 0.3, // s tills slangen är helt klämd, eller släppt
    vanare: { langre: 0.5, mest: 6 }, // för varje gång någon har blivit blöt rätar den ut sig så många s långsammare, som mest så många gånger
    sinar: 0.4, // s tills vattnet är borta
    kommer: 0.7, // s tills det sprutar för fullt igen
    torrt: 0.3, // under det går det att springa förbi
    bula: 4, // s tills bulan bakom tassen är som störst
    bredd: 1.15, // m på var sida om spridaren där vattnet skjuter ifrån
    kraft: 11, // m/s som det skjuter
    kant: 0.6, // m in i vattnet tills det skjuter för fullt
    skakar: 0.9, // s som en blöt hund skakar på sig
    hopp: 0.36, // s upp på ratten och ner igen
    springer: 1.9, // s på ratten
    varv: 1.5, // varv i sekunden när den går som fortast
  },
  /** Lysande bokskogen, kapitel 3. Sekunder, meter och meter per sekund. */
  skog: {
    hanger: 3, // s som en lykta på sin krok hänger kvar för den som hamrar på knappen
    vaken: 4, // s som svamparna är vakna efter ett skall
    vakenMer: 0.8, // s längre för varje steg av hjälpen, när någon har ramlat i två gånger
    ljusfart: 30, // m/s som ljuset rinner i trådarna från klocksvampen
    res: 0.28, // s för en svamp att resa sig
    sjunk: 0.5, // s för den att sjunka hela vägen
    steg: [[1.2, 0.86], [0.6, 0.7]], // s kvar, och hur högt den står då: den sjunker i tre steg
    ljus: 6.4, // m runt hunden med svampar i pälsen, där stigen är vaken
    pals: { antal: 7, slocknar: 0.34 }, // så många svampar växer i pälsen, och s mellan dem när de somnar
    foljer: 8.5, // m: så långt efter får vännen vara innan svamparna bakom sjunker
    ljusKvar: 1.3, // s som den är vaken efter att ljuset har gått vidare
    bars: 6, // m, så långt från svampen den stod på får en vaken svamp ligga för att bubblan ska bära dit den som har ramlat i
    /** Att klättra: farten uppför och hur många gånger fortare den går dit hunden redan har varit, hoppet upp, farten ner, så länge ett enda tryck räcker och så lång tid det tar att häva sig över kanten. */
    klattra: { fart: 1.9, igen: 2, hopp: 0.42, glid: 8, tryck: 0.4, hav: 0.85 },
    /** Att gå ovanpå något smalt: farten, hur fort man kommer igång, så länge man håller spaken rakt åt sidan innan man kliver av, hur stor del av det vanliga hoppet, och hur fort man faller i språnget ner. */
    gang: { fart: 4.6, acc: 26, ramlar: 0.6, hopp: 0.62, fall: 26 },
    /** Så länge får den som vill ner från sin väns rygg stå kvar där utan att komma någonstans, innan den glider ner (s). */
    rygg: 1.2,
    /** Det smala trädet: så mycket gungar det till när den stora tar tag, så långt ut börjar det böja sig, hur styvt och trögt det är, så länge taget får vara löst, farten ner igen, så länge rötterna är vakna och tar på sig att sno sig runt kronan, så länge den stora ligger kvar sedan och skjutsen tillbaka till stranden. */
    boj: { ruska: 0.55, borjar: 2.4, styv: 15, daempar: 4.2, slapper: 0.4, lugnt: 0.65, glider: 7.5, vakna: 6, griper: 1.5, kvar: 1.3, kast: 0.95, bit: 1.7 },
    /** Roten: så nära lianens fäste måste den stora landa, stöten när den gör det, tyngden när den står, hur styv och trög roten är, så länge lianen är slak och hur mycket längre efter två missar, så nära ett blad måste skallet vara, så nära en knut måste den lilla stå för att nå den med tänderna, och hur fort stocken faller. */
    rot: { ute: 1.5, small: 5.6, vikt: 0.2, styv: 46, daempar: 5.2, slak: 0.95, lugnt: 0.55, under: 2.3, bit: 1.7, fall: 17 },
    bok: { ljus: 3.4 }, // s som knoppen på kanten är öppen efter ett skall inne i boken
    /** Lysbäret: hur stor del av tyngden den som svävar känner på väg upp och ner, farten den singlar med, s som ett skall lyser upp en svamp åt den, och när ingen svävar, så nära under svampen den stora lyser, och s längre efter två missar. */
    lysbar: { upp: 0.27, ner: 0.06, singlar: 1.9, vaken: 4, glimt: 1.1, under: 2.8, lugnare: 4 },
    /** Vattenfallet: s för luckan ner och upp, för vattnet att ta slut och komma tillbaka, så länge knuffas den ut som går in i det, och så länge skakar den på sig. */
    fall: { ner: 0.7, upp: 0.5, sinar: 0.85, kommer: 0.6, knuff: 0.42, skakar: 0.8 },
    /** Lövhögarna: så högt måste man falla för att det ska spruta, så nära i tid landar två för att det ska virvla, och så länge virvlar det. */
    lov: { fall: 0.45, ihop: 0.75, virvel: 2.8 },
    /** Lövvallen: s som löven är i luften efter en puff, så mycket längre för varje miss och som mest. Språnget upp på svampen: s, höjd, hur nära man står och hur högt man faller för att det ska puffa. ihop är hur platt svampen trycks, och far s för vallen att blåsa bort. Har båda puffat inom forsok sekunder räknas det som ett försök. */
    lovvall: { svavar: 0.75, mer: 0.35, mest: 4, forsok: 4.5, sprang: 0.42, hojd: 0.7, nara: 1.1, fall: 0.18, ihop: 0.34, far: 0.9 },
    /** Eldflugorna: så nära märker de en hund som rör sig, så fort följer de, så snart tröttnar de på en som står still och så länge väntar de i en lykta. */
    svarm: { nara: 4.2, fart: 6.4, hem: 2.4, trottnar: 2.5, vila: 0.9, lykta: 4, dras: 3.4 },
    port: 1.8, // s för en port att öppna sig, och för ormbunken att rulla ut sig
    paraply: 2, // så många gånger måste båda studsa ihop
    /** Ugglan. smyger är delen av farten när man smyger, och ror hur fort man får gå utan att det räknas. Rör sig båda i retad sekunder vaknar hon till, och lugnar och minns är hur fort hon glömmer det, mitt på vägen och bland kvistarna. skall är hur mycket ett skall stör. */
    uggla: {
      smyger: 0.48, glider: 1.6, ror: 0.8, retad: 0.6, lugnar: 0.9, minns: 3.2, skall: 0.5, vaknar: 5,
      /** Korgen i luften: så mycket gungar den när båda lutar sig åt samma håll, och hur stor del av det en ensam orkar. */
      gunga: 1.6, ensam: 0.55,
      /** Benen i luften: så långt ut åt sidan och så högt över golvet i korgen de hänger. */
      luftben: { ut: 3.45, upp: 1.95 },
      /** Varningen: s från att snarkningen tystnar tills hon ser, längst i början. nad är hur länge man får röra sig efteråt, ser hur länge man rör sig i ljuset innan hon märker det, och lugnare hur mycket allt förlängs för den som har blivit sedd två gånger. */
      varnar: 1.2, lar: 1.35, nad: 0.2, ser: 0.12, lugnare: 1.4, vackt: 1.6,
      /** Ljuskäglan: halva bredden närmast henne och hur mycket den växer per meter, och hur långt ut åt sidorna ett svep når. */
      kagla: [1.5, 0.075], svep: 5,
      /** Kvistarna: så långt går den stora mellan varje knak, och så mycket stör det henne. */
      steg: 0.6, knak: 0.36,
      /** Vindstöten: s innan den kommer, hur länge de flyger, hur högt, och så länge skakar de på sig. */
      stot: 1.15, blaser: 1.5, hojd: 3.6, yr: 1.15,
    },
    /** Mörkret: så länge går den som lämnar ljuset innan den blir rädd, så mycket längre lyser skallet för varje gång efter de två första, så länge darrar den, i den farten går den tillbaka (som spaken) och så länge väntar den innan en bubbla hämtar den. irrat är hur länge den får irra ut och in i mörkret innan samma sak händer, och glomt hur fort det glöms i ljuset. skall är vågen av ljus: farten, hur långt den når och hur länge allt som kan glöda svarar. */
    mork: { radd: 0.45, langre: 0.3, darrar: 0.5, hem: 0.62, hamtas: 4, irrat: 6, glomt: 0.25, skall: { fart: 16, r: 9, kvar: 3.6 } },
    /** Den stora lyktan: hur långt den lyser när den bärs eller hänger och när den står på marken, hur stor del av farten den som bär har kvar, så nära tas den och hängs den på en krok, och var den hänger bakom hunden. */
    lykta: { bars: 5.6, star: 4.8, tungt: 0.66, tag: 2.2, krok: 2.3, bak: 1, svans: 0.68, hojd: 0.46, /** Så långt från en häck eller sten hålls den medan den bärs: frukten är en halv meter tjock, och häckens löv sticker ut. */ luft: 0.66 },
    /** Labyrinten: s som en häck darrar innan den rör sig och tar på sig, farten den knuffar undan en hund med, s för en rotport att öppnas och stängas, så nära blomman måste skallet komma, s som den stora har på sig genom porten i sin gång och hur mycket längre efter två missar. snabb är hur länge en häck darrar när den stängs mitt framför nosen. Efter visar sekunder utan framsteg flyger eldflugorna före, och efter genvag öppnar sig en genväg. sjunker sekunder efter att trädet har vaknat är häckarna borta. */
    labyrint: { sjunker: 1.5, darrar: 1, ror: 0.85, knuff: 3.2, port: 0.75, stanger: 0.7, hor: 3.4, oppen: 4.5, lugnare: 1.6, snabb: 0.4, visar: 30, genvag: 60, skiva: { still: 0.4, darrar: 0.7, vrider: 2.1 } },
    /** Jätteträdet: s som greppen lyser efter ett skall och som en hylla tar på sig att fällas ut, andetaget (in, håller andan, ut, vilar), så länge vinden bär uppåt, hur långt över hyllan den når, hur länge man svävar där, farten i sidled, hur fort luften själv drar in den mot hyllan när spaken är släppt, farten ner igen, så långt får den lilla ramla innan eldflugorna fångar den, så länge får den hänga på en kant, så länge får den stå kvar under vinden när ingen längre kan täppa till hålet, så länge hänger den stora i mörkret innan eldflugorna lyser upp de sista greppen själva när den lilla redan är i klykan, och så länge bärs den (dubbelt så länge när det är långt), s för den stora att dra upp lyktan, s mellan skallen för datorns hund, när löven lyfter från klykan och när allt är klart. */
    trad: { lyser: 4.5, falls: 0.35, andas: [1.2, 0.25, 1.35, 1], flyger: 0.95, over: 0.9, svavar: 0.35, sidled: 4.2, drar: 1.5, sjunker: 3.4, fangar: 0.85, kant: 0.45, nere: 0.6, sjalv: 6, bars: 0.9, lyft: 0.9, lugnt: 0.55, seglar: 6.4, vaknar: 10.4 },
  },
  /** Kapitel 6, Norrskensfjället. */
  fjall: {
    /** Repet. tyngd är hur snabbt den som hänger svingar, driv hur mycket spaken ger och hjalp hur mycket ankarets spak ger. ut är farten när repet har fångat den. Efter dra sekunder rycks den som står nedanför upp, i farten ryck (m/s). */
    rep: { tyngd: 34, driv: 0.62, hjalp: 0.3, trog: 0.16, ut: 0.6, spann: 6, landa: 0.42, dra: 0.6, ryck: 9.8 },
    /** Vinschen vid isväggen: hur fort repet vevas in (m/s), och samma sak på den sista tunga biten utan och med hjälp av den som hänger. driv är hur mycket spaken ger i pendeln (m/s²), mothall hur mycket som blir kvar av det åt fel håll och trog hur snabbt den stannar av. kropp och halv är höjden och halva bredden på den som hänger. En smäll i isen kostar slinter meter och veven står still i vila sekunder. Från andra smällen går lossnar meter av spetsen, som mest hogst, och efter vantar sekunder utan framgång också, och sedan var sedan:e sekund. Innan dess knakar det med knakar sekunder emellan, så att man ser att något händer. Datorns hund slutar sikta noga efter talamod sekunder. Den som släpper knappen sitter kvar i sitter sekunder och glider sedan ner i farten glid. hakar är tiden det tar att få fast repet på trumman, och varv hur länge ett kort tryck vevar. */
    vinsch: { fart: 0.78, sist: [0.5, 0.35], driv: 1.7, mothall: 0.4, trog: 0.5, kropp: 1.35, halv: 0.45, slinter: 0.5, vila: 0.5, lossnar: 0.32, hogst: 0.95, vantar: 2.4, sedan: 0.75, knakar: 0.45, talamod: 2.2, glid: 1, sitter: 1, hakar: 0.45, varv: 0.45 },
    /** Snögubbens huvud på isplätten: radien, farten (m/s), hur runda vallarna är och hur högt upp i dem det rullar (radianer). Så nära mitten träffar det en hund, och fangar är samma sak för repet på isen. haller är hur länge de sitter fast på det, dras hur fort de dras dit, sitter hur långt ut på det (del av radien) och slapar hur långt efter hundarna repet kommer. slak är hur långt ut på isen man kommer ensam innan repet tar emot, och ryck hur länge det drar. kast är tiden och höjden för den som blir träffad, och lugn hur mycket långsammare huvudet blir för varje träff och som mest. Det blir det också när de har stått och väntat i vantar sekunder. Sist hur länge det flyger hem, hur länge det faller ner från kroppen i scenen och var i rullningen det är när kapitlet börjar. */
    kula: { r: 1.7, fart: 9.4, vall: 3.8, upp: 1.05, traff: 1.65, fangar: 0.85, haller: 1.15, dras: 0.3, sitter: 0.52, slapar: 4.2, slak: 3.2, ryck: 0.55, kast: [0.8, 1.7], lugn: [1.12, 1.5], vantar: 4, hem: 1.2, faller: 1.05, borjar: 0.7 },
    /** Repet som hundarna bär: hur långt det är och hur många punkter det har, hur mycket av farten som är kvar efter ett steg på isen och i snön, hur många varv det rättas till i varje steg, hur nära en tappad ände man tar den hur nära kroken och stolpen den hakar fast och hur lång tid änden tar på sig dit. */
    slap: { langd: 9.4, punkter: 18, glid: [0.96, 0.8], varv: 20, tar: 1.2, fast: [1.7, 1.8], byter: 0.28 },
    /** Drivan över klyftan: sekunder för den stora att ta tag i grenen, att dra undan den och för grenen att fjädra tillbaka. Sedan hur fort drivan sjunker och reser sig (och mer för varje miss), hur långt ner den måste vara för ett skall (och mindre för varje miss), hur långt skallet når och hur länge den rasar. Sist hur länge den lilla får vara borta från andra sidan innan den stora släpper grenen. */
    driva: { fram: 0.3, drar: 0.7, fjadrar: 0.2, sjunker: 0.95, reser: 0.5, reserSakta: 0.5, redo: 0.6, lattare: 0.12, radie: 5, ras: 1.2, slapper: 0.6 },
    /** Isen: hur bra tassarna får fäste när spaken är släppt, när hunden tar fart och när den bromsar. Sedan hur snabbt blocken glider, hur länge man knuffar innan de släpper, hur länge isbiten smälter och hur länge ett block står fel innan det glider hem. */
    is: { fotfaste: [0.035, 0.1, 0.17], fart: 6.6, knuff: 0.16, smalt: 2.6, hem: 1.1 },
    /** Det som stoppar isblocken. Istappen, i sekunder: hur länge den faller, står kvar (och efter två missar), välter och växer ut igen, och hur tjock den är. Snöhögarna: hur länge de är borta innan drevet lägger dit dem igen (och efter två missar, och hur mycket längre för varje gång snön hann före), hur fort de växer och hur mycket som blir kvar när den stora trampar i dem. */
    isstopp: { tapp: { faller: 0.3, star: 1.9, snall: 3.8, mer: 1.6, valter: 0.5, vaxer: 1.1, r: 0.2 }, hog: { drev: 2.4, snall: 4, mer: 0.6, vaxer: 0.7, kvar: 0.4 } },
    /** Isfläckarna i snön: hur bra tassarna får fäste, hur mycket fortare än vanligt det går (m/s) och hur länge den som tar stopp mot något står still. */
    flack: { fotfaste: 0.12, extra: 1.2, vila: 0.35 },
    /** Norrskenet: sekunder för bågen att sänka sig och att lyfta igen, så långt ett skall lyser upp den och hur snabbt den svänger mellan två mål. */
    sken: { ner: 0.9, upp: 3, radie: 6, sikta: 1.5 },
    /**
     * Isbjörnen. Snön: hur länge man är vit, hur lång tid det tar att rulla sig och hur länge grenen behöver för att bli full igen. Hennes blick: hur långt den når, halva vinkeln när hon vaktar och när hon lystrar,
     * hur länge man får vara i det ljusa och hur långt in hon bara morrar. Lockbeten: sekunder för ett skall och för snön som dunsar, och hur nära hon går för att nosa. ga är hur långt åt sidan hon vandrar och hur fort, och varv ett varv av det.
     * nara är där man alltid upptäcks, skydd radien på gömställena och andas tiden innan hon märker båda. Jakten: tiden på bakbenen, farten och hur nära hon kommer. kast är den som blåses i väg: tid och höjd. lugn är för varje miss: hur mycket längre tid man får, och hur mycket av farten hon tappar.
     */
    bjorn: { vit: 6, rullar: 1.3, snoar: 4, drar: 0.7, ljus: 11.2, vid: 2.15, smal: 0.62, marker: 0.42, varnar: 1.5, lockar: 2.9, dunsar: 4.2, nosar: 2.5, gar: 3.2, ga: [2, 1.7], varv: 6.4, nara: 2.3, skydd: 1.35, andas: 0.7, ryter: 0.95, reser: 1.35, fart: 10.6, hem: 6, tar: 2.8, kast: [0.95, 1.9], lugn: [0.25, 0.07] },
    /**
     * Gondolen: hur långt farten från språnget räcker och hur lång tid det tar, ett tag i draglinan (meter och sekunder) och vilan för den som bara håller inne knappen. Hur långt ett skall når längs vajern, hur nära isen hjulet stannar, hur länge rycket är och hur långt den slinter.
     * lut är hur mycket en vindby lutar den, karvar när hjulet nyper fast och glid hur fort den då glider bakåt. sidled är hundarnas fart åt sidan. Vindbyn: varning, hur länge de ska hålla den rak, som längst och efteråt. kana är farten i backen när den står rakt i svängen.
     */
    gondol: { kant: 1.35, ut: 1.5, rullar: 1.1, steg: 0.66, tag: 0.76, vila: 0.35, skall: 2.7, hjul: 0.42, ryck: 0.55, slinter: 0.8, lut: 0.4, karvar: 0.17, glid: 0.4, sidled: 3.4, by: { varsel: 0.6, jamn: 1.5, langst: 4.5, efter: 0.5 }, kana: 9.4 },
    /** Släden: farten, hur fort den går i sidled, farten nere i en spricka, hur långt skallet når framåt och så nära lavinen kommer. */
    slade: { fart: 8.6, sidled: 6.2, spricka: 5, skall: 16, lavin: 5, vicka: 6.5, /** I det stora hoppet: farten i sidled när båda lutar sig åt samma håll, när en gör det, och så långt ut den kommer. */ luft: { ihop: 4.2, ensam: 0.8, langst: 3.8 } },
    /** Slungan: hur snabbt den lilla får fart runt pålen, hur mycket vännen hjälper till, farten när repet släpper (radianer per sekund), och snöbollens storlek före och efter den har rullat och hur länge den faller. */
    slunga: { driv: 0.95, hjalp: 0.35, max: 4.6, liten: 0.72, stor: 1.3, fall: 0.62 },
    /**
     * Snörullen: bollens radie från början, hur mycket den växer i varje hög och hur långt utanför bollen den får med sig snön. Så många högar behövs, farten och hur fort den får upp den, farten i sidled,
     * hur bred varje bit av vallen är och hur långt åt sidorna hålet går, och hur nära krönet de ska stå.
     */
    snorulle: { r: 0.8, vaxer: 0.2, tar: 0.15, nog: 2, fart: 7.2, drar: 4.6, sidled: 5.4, bit: 1, hal: 1.75, nara: 1.25 },
    /**
     * Snöbollskriget: hur långt från sin plats man räknas som vid vallen (åt sidan och längs den), hur långt därifrån man får gå och hur länge, och hur länge båda ska stå still innan det börjar.
     * Sekunder mellan kasten, hur länge den som har kastat tittar upp, hur länge bollen flyger, hur högt och hur långt före den siktar. Hur nära den måste landa, och hur högt man ska hoppa för att undgå den.
     * Hur länge man är snögubbe och går fri efteråt, hur många träffar som vinner och hur länge de firar. Datorns hund: när den kommer, när den ger upp vägen, första kastet och tiden mellan kasten mot den som är van, när den ligger under och annars. Den som vinner fortare än så här är van, och när i bollens bana den hoppar.
     */
    snokrig: { vid: [1.35, 1.9], bort: 1.6, lamnar: 0.5, borjar: 0.5, laddar: 0.7, uppe: 1.75, flyger: 0.65, hojd: 1.9, fore: 0.3, traff: 0.45, hoppar: 0.4, fryst: 1, skonas: 0.8, vinst: 5, firar: 3.6, dator: { kommer: 0.5, ger: 9, forst: 1.6, vila: [0.2, 2.2, 3.2], van: 22, hoppar: 0.42 } },
    /**
     * Chokladen: sekunder för att tippa termosen, fylla muggen och dricka. Så länge är den varm, hur mycket längre efter varje miss och när den börjar svalna. Farten så länge. Hur nära isen den ska stå, hur fort en klump smälter,
     * hur länge den är mjuk innan den fryser och hur långsamt det går. Under `mjuk` håller den inte emot. Sist hur länge släden glider fram.
     */
    choklad: { tippar: 0.45, haller: 0.9, dricker: 0.7, varm: 7.5, snall: 3, svalnar: 2.4, fart: 1.35, nara: 1.5, smalter: 0.75, smalttid: 0.65, haller2: 1.1, fryser: 3.4, mjuk: 0.3, glider: 1.1 },
    /**
     * Björnens unge. Isen: rutornas storlek, sekunder den håller för den lilla och för den stora, tills den brister bakom den som har gått förbi, och tills den fryser igen.
     * Flaket: radien, farten när den lilla knuffar, hur fort det driver ut igen, slagen på varje vall och hur nära land det ska vara för att den stora ska nå. Att lyfta tar `lyfter` sekunder.
     * vallen är hur länge en krossad vall är öppen innan den fryser ihop igen. Smällen skrämmer ungen, och då går flaket bara med en del av farten (trogt) tills någon skäller eller den lugnar sig själv (lugnar).
     * bar är farten och hoppet med ungen i munnen. Ungen är glad i `glad` sekunder, börjar gny under `ledsen` och hör ett skall på `hors` meter. springer är farten när den smiter.
     * Valven: hur nära man ska skälla, hur länge det är fritt, hur fort det snöar på nytt och hur länge man är omtumlad. latt är hur mycket lättare allt blir för varje miss.
     * hemma är hur nära mamman ungen vill ner. mamma är hennes fart. hem är hennes tider: nosar, går till muren och slår.
     */
    unge: {
      ruta: 1.45, haller: 1.3, tung: 0.14, efter: 0.35, fryser: 3.8, flak: 0.95, knuff: 1.75, driver: 0.3, strandat: 5, slag: 2, vallen: 3.4, trogt: 0.3, lugnar: 6, nar: 0.6, lyfter: 0.55, bar: [0.7, 0.42], glad: 3.6, ledsen: 0.38, hors: 6, springer: 3.2,
      nas: 4.2, oppet: 2, snoar: 0.7, snodd: 0.7, latt: 0.16, hemma: 2.1, mamma: 7.5, hem: { nosar: 0.8, gar: 1.2, slag: [2.3, 3.2] },
    },
    /**
     * Lavinen. Sekunder: när snön släpper och hundarna vänder sig om, när allt är vitt, när de skakar av sig, när de bromsar bakom muren, och hur länge den som snubblar är ur spel. fart är från början till slut (m/s), sidled och langs hur fort spaken flyttar dem.
     * spann är hur långt före eller efter varandra de kan springa. Snön ligger `avst` meter bakom, närmar sig `traff` meter när någon snubblar och tappar `hamtar` m/s igen. Närmare än `narmast` är den framme. När hundarna slår upp ett hinder vräks den `hejdas` meter tillbaka och tar sedan in på dem med `tarin` m/s. hopp är höjd och tid.
     * stot är den storas stöt: hur långt före väggen den räknas, hur länge den varar, farten framåt och vilan. skall är hur långt skallet når. port: så nära ska de vara, och så tätt ska skallet och stöten komma.
     * latt är hur mycket lättare det blir för varje miss, lugnt hur mycket långsammare, vidare hur många missar varje gång under snön räknas som vid alla hinder, och efter `sjalv` missar på samma ställe löser det sig ändå. kropp är hur nära hindret man tar i det.
     */
    lavin: { rasar: 3.6, vitt: 1.2, skakar: 1.5, stannar: 1.1, snubblar: 0.6, fart: [5.5, 7.2], sidled: 5, langs: 4.4, spann: 2.4, avst: 12, langt: 34, traff: 6.2, hamtar: 0.75, hejdas: 3.6, tarin: 1.9, /** Så fort rullar snön fram efter en miss, och över hundarna när den är framme (m/s). */ rullar: 17, over: 26, narmast: 3, hopp: [1.15, 0.74], stot: { nar: 6, tid: 0.5, fart: 5, vila: 0.3 }, skall: 7, port: { nar: 9, ihop: 0.35, slag: 2.8, trycks: 4.5 }, latt: 0.25, lugnt: 0.15, vidare: 2, sjalv: 5, oppnas: 0.28, sten: 0.85, djup: 0.72, bom: 5, kropp: { vagg: 0.8, bom: 0.5, tappar: 0.6, spricka: 0.9, sten: 0.5, port: 0.8 } },
    /**
     * Snökanonen över den varma källan. nar är hur långt strålen når utan tryck och med fullt tryck, tag hur mycket ett hopp på pumpen ger och pyser hur fort trycket sjunker. vrider är radianer i sekunden och vid hur långt åt sidorna den pekar.
     * arm är avståndet från vridpunkten till den som håller, r hyllornas radie, traff hur nära strålen måste landa, fyller sekunderna det tar att bygga en hylla, star hur länge den står och smalter hur lång tid den tar på sig att försvinna.
     * Efter trogt sekunder utan framsteg blir det lite lättare.
     */
    kanon: { nar: [3.5, 16.5], tag: 0.3, pyser: 0.46, vrider: 0.8, vid: 0.6, arm: [2.35, 1.85], pump: 0.85, r: 1.8, traff: 1.15, fyller: 1.45, star: 10, smalter: 4, trogt: 9,
      /** Snöbollarna ur den bortre kanonen: farten, hur många meter snett det får vara, sekunder mellan skotten, hur länge en hylla som har träffats står sig, hur lång tid den storas hopp tar, och efter hur många missar snöbollen hittar rätt själv. */
      kula: { fart: 24, traff: 1.3, laddar: 0.35, star: 22, hopp: 0.66, sjalv: 5 } },
    /**
     * Den blanka isen för två. ruta är rutornas storlek i meter, fart hur fort hundarna glider (från och till) och drag hur fort farten växer, vila en liten paus när det tar stopp, och faller sekunderna innan en istapp står i isen.
     * sten är curlingstenen: farten och hur stor den är. ledtrad är sekunderna utan framsteg innan en pil växer fram i isen, först och när den har behövts många gånger. tanker är hur länge datorns hund tänker före varje drag, den lilla och den stora.
     */
    blank: { namn: 'blankis', ruta: 2.4, fart: [6.5, 10], drag: 7, vila: 0.12, faller: 0.35, sten: { fart: 3, r: 0.75, /** Så långt från stenen börjar skuttet över den, och så högt är det. */ skutt: [1.6, 1.25] }, ledtrad: [14, 4], tanker: [0.4, 0.7] },
    /**
     * Ankarliften: farten upp (m/s), hur fort den kommer i gång, hur fort hundarna flyttar sig längs bygeln och hur långt ut de når (minus är över på vännens sida).
     * Bygeln: hur mycket tyngre den stora är, hur snabbt det väger över, hur mycket det bromsar och reser sig självt, och vid vilken lutning den tippar. isar är hur nära varandra de får stå.
     * hopp är farten uppåt och tyngdkraften. over är så långt över på vännens sida man ska vara för att klara en stolpe. kanar är farten ner på magen. stot är knuffen bygeln får av en miss. latt är hur mycket lättare allt blir för varje miss, och sent hur många sekunder för sent man då får hoppa och ducka.
     */
    lift: { fart: 7, drar: 2.2, sidled: 3, ut: [-0.6, 1.9], tung: 1.7, vager: 1.75, broms: 3.2, reser: 5, tippar: 0.38, isar: 0.86, hopp: [4.3, 14], over: -0.05, kanar: 9, stot: 1.9, latt: 0.14, sent: 0.08 },
    /** Isproppen i tunnelns mynning: hur snabbt repet spänns, hur spänt det ska vara för att den lilla ska få plats i glipan, hur nära den ska stå och hur fort den kryper in. */
    propp: { spann: 2.4, glipa: 0.6, nar: 1.3, kryper: 0.28 },
    /** Blåsten i skaret: farten bakåt för den lilla när den står still och när den springer emot, den storas fart framåt, hur brett det är lä bakom den, hur många meter den går innan den är insnöad, hur länge den står så innan den nyser loss sig själv, hur länge den lilla orkar emot innan den rullar iväg, hur länge det tar för blåsten att mojna, och hur länge den blåser på en ensam som är kvar. by är kastbyn: så mycket snö har den stora på sig när den kommer, hur länge den syns innan, hur sent man får trycka, hur länge ett enda tryck räcker, hur länge det blåser, farten bakåt för den som inte tar spjärn, och efter så många missar gör den det av sig själv. */
    blast: { liten: [3.2, 8.6], stor: 2, la: 1.05, snoar: 2.45, nyser: 4.5, orkar: 1.1, mojnar: 2.6, ensam: 7, by: { vid: 0.5, varnar: 0.95, sent: 0.3, tryck: 0.6, blaser: 0.95, kastar: 6, sjalv: 4 } },
    /** Halsduken på toppen: hur långt från mitten de biter, hur långt de backar och hur lång tid det tar. */
    halsduk: { kort: 1.25, lang: 3.3, tid: 3.2 },
    /** Drivan på toppen: när i ylet snön släpper, och när hundarna tittar dit och bort igen. */
    toppdriva: { ras: 1.15, ser: [2.1, 4.6] },
    /** Det lilla molnet som fångar den som ramlar ner bland molnen, i sekunder. */
    moln: 2,
  },
  /** Vattenskålen: så nära skålens fot måste hunden gå, i meter. Då dricker den av sig själv, så här länge och med så många klunkar. Den dricker igen först när den har varit så här långt därifrån och det har gått så här många sekunder. */
  skal: { nara: 0.5, tid: 0.5, klunkar: 3, igen: 4, vantar: 15 },
  /** Månen, kapitel 7. Sekunder, meter och meter per sekund. */
  rymd: {
    tyngd: { hojd: 2, tid: 2.3 }, // hoppen räknat i vanliga hopp
    /** Håller man hopp inne simmar hunden: så länge, så lätt blir den och från vilken fart uppåt det börjar. */
    sim: { tid: 0.7, latt: 0.3, fran: 2 },
    /** Blåset ur månvarelsernas hål: hur länge det fångar den som står där, och hur fort det bär uppåt. Så kort att den som skäller inte själv hinner dit. */
    blas: { tid: 0.5, fart: 7.5 },
    /** Månlandaren. Parabolen: hur fort den vrids (radianer per sekund), hur trög den är, hur långt den går, hur rätt den ska peka för att alla lamporna ska lysa och hur mycket fel varje lampa till är värd. Sedan sekunder: hur länge alla ska ha lyst innan ett tryck gäller, pausen efter en träff och efter en miss, när datorns hund trycker, varje steg upp till luckan, hoppet ut, och när Echo hoppar ut, landaren vaknar, rampen börjar falla, hur länge den faller och när allt är klart. */
    landare: { /** Repet i armen: hur långt utanför armen änden ligger, och hur långt ut Kåda står när han har den i munnen. */ rep: [1, 1.55], vrid: 0.85, trog: 3.2, langst: 1.3, tal: 0.085, lampa: 0.17, fonster: 0.1, paus: 1.9, vila: 0.5, dator: 0.25, /** Stegen: skuttet upp, farten, över kanten, och hur långt från nederkanten och överkanten magen är som lägst och högst. */ stege: { hopp: 0.36, fart: 1.9, over: 0.46, fran: 0.36, kvar: 0.3 }, steg: 0.36, hoppUt: 1.1, ut: 0.9, vaken: 0.35, ramp: 0.75, fall: 0.7, klar: 4.6 },
    /**
     * Månbilen. Farterna är i m/s. `tungt` är hur mycket tyngre den blir när Kåda trycker, `nedfor` och `uppfor` hur mycket backarna gör utan och med hans tyngd.
     * `lut`: hur fort den lutar i luften, hur trögt, hur mycket den glider åt sidan då och hur mycket den lutar som mest. Under `rakt` landar den på alla hjulen, och över `snett` vinglar den.
     * `fonster` är hur långt före och efter kanten Echo får skälla, i sekunder, och `sent` och `tidigt` hur mycket mer efter och före rampens kant för varje miss från den andra, och som mest. `hojd` och `stort` är flykternas höjd, och `fjader` hur mycket högre och längre det går när Kåda trycker.
     */
    bil: {
      g: 5.4, tungt: 2.3, fart: 6.9, max: 11.5, motor: 1.2, rull: 0.13, nedfor: [1, 2.6], uppfor: [0.6, 2.2], sida: 4.8, bred: 5.2, fil: 3.5,
      lut: { kraft: 5.2, trog: 1.5, driv: 7, mest: 0.95 }, rakt: 0.24, snett: 0.52, kast: 1.15,
      fonster: [0.22, 0.12], sent: [0.2, 0.85], tidigt: [0.24, 1], /** Efter så många varv vid rampen räknas också ett skall i fel ögonblick. */ sparar: 3, nos: 1.32, efter: 4, hojd: 2.6, fjader: [0.9, 2.5], litet: 2.1, stort: 8.5, storfart: 8, slir: 9,
      vikt: 0.55, platta: 1.3, pall: 1.85, pallx: -0.55, kommer: 1.5, ut: 2.2, falls: 0.82, ramlar: 0.85, lossnar: 1.27, glider: 2.3, stannar: 2.7, ligger: -1.3, djupt: -11, virvel: 2.4, om: 16,
    },
    /**
     * Stenregnet till fots. `tak` är lockets radie, `hojd` hur högt det sitter, `fart` hur fort Kåda går med det, `lyft` hur länge han lyfter det, `nar` hur nära han måste stå och `ligger` lockets kropp på marken (radien och höjden).
     * `takt` är sekunderna mellan slagen vid varje unge och `forst` före det första. Så många sekunder före slaget syns stenarna (`syns`), den som siktar på en hund (`siktar`) och datorns Kåda håller emot (`dator`). Efter två missar i rad blir allt `snall` gånger lugnare.
     * `nere` är hur länge Kåda är nedtryckt. `kast` är bågen som den som blir träffad far i, och hur länge den sitter på baken.
     * Jättestenen: radien, hur högt den studsar, tiden för varje del av vägen, hur nära Kåda måste stå (`fangar`), hur långt bort den som står utanför far iväg (`vid`), var Echo ställer sig (`sta`) och hur fel han får sikta (`bred`). Den första delen av vägen upp (`trycker`) följer den med taket ner så långt som `djup`.
     */
    regn: {
      tak: 1.94, hojd: 2.02, fart: 3.5, lyft: 1, nar: 2.4, ligger: [1.3, 0.28], studs: 5.4,
      takt: [4.2, 3.9, 3.6], forst: 2.6, syns: 2.1, siktar: 1.2, dator: 0.5, snall: 2.1, antal: 5, r: 1.2, sikte: 1.15, nere: 1.2,
      unge: { nar: 1.35, vid: 6, tag: 0.26, hopp: 0.45, lamnar: 1.4, flyr: 0.9, hem: 3.4 },
      kast: { tid: 1.15, hojd: 1.9, langd: 4.4, satt: 0.8 },
      jatte: { r: 2, hojd: 7.4, faller: 3.1, marginal: 1.7, upp: 0.85, trycker: 0.4, djup: 0.42, hanger: 1.3, ner: 0.85, mot: 0.5, ater: 2.05, bage: 3.4, lagt: 1.4, litet: 1.1, fangar: 0.85, vid: 2.9, sta: 3.1, bred: 2.4 },
      klyvs: 1.5,
    },
    /**
     * Krafterna. `tung` är tyngdstenen som Kåda bär och `stoft` stjärnstoftet: hur länge de räcker och vad de gör med hunden. Där det står två tal är det första det vanliga, och för varje miss närmar det sig det andra.
     * Vippan: halva längden (`lang`), änden som är uppe och nere (`hog`, `lag`), hur nära änden Echo ska stå (`pa`) och Kådas skutt (`stamp`). `kast` är flykten rakt upp när han är tung och `litet` när han inte är det.
     * `sikte` är hur nära barnets höjd Echo måste vara för att skallet ska nå, `traff` hur nära man ska komma och `oppen` hur länge skalet är öppet.
     */
    kraft: {
      sten: 0.6, hem: 0.9, langst: 14, lang: 2.2, hog: 0.62, lag: 0.08, pa: 0.95,
      tung: { tid: [7, 16], kraft: { fart: 0.72, hopp: 0.35 } }, stoft: { tid: [8, 18], nar: 1.7, rullar: 0.8, kraft: { fart: 1.25 } },
      stamp: { upp: 0.45, sitter: 0.4, av: 0.4, hojd: 1.1, nere: 0.75 }, kast: { tid: [1.9, 3.2], hojd: 5.4 }, litet: { tid: 0.75, hojd: 0.7 }, sikte: [1.4, 7],
      komet: { fart: 13, tid: 1.25, hojd: 2.2, sida: 7.5 }, studs: { tid: 1.05, hojd: 1.8 },
      skal: { takt: 1.15, traff: [1.8, 7], oppen: [1.2, 6] },
      fyr: { fart: 8.6, sida: 6.8, traff: [1, 9], efter: 2.4 },
    },
    /** Bron av skall: `tid` och `hojd` är Kådas flykt. `fore` och `efter` är hur länge innan och efter att ringen kommer som Kåda får trycka, första gången och efter sex missar. Datorns Echo `vantar` så länge mellan skällen, och knappen `syns` när ringen är så nära. */
    bro: { tid: 1.9, hojd: 1.9, fore: [0.6, 3], efter: [0.4, 1], vantar: 1, syns: 7 },
    /** Den som missar singlar ner, landar mjukt och bärs upp igen av en virvel av stoft. Den som hoppar för kort så många gånger (`over`) bärs över kratern. */
    fall: { fran: -0.7, ner: 0.95, vila: 0.15, upp: 1, djup: 3.6, over: 4 },
    /** Skallet som syns: ringens fart, hur länge den lever, hur stor den är och hur mycket snett man får sikta. */
    ring: { fart: 12, tid: 2.6, bort: 0.45, r: 0.45, sikta: 0.62, hojd: 0.85 },
    /** Stenarna som svävar: hur långt efter Kåda de hänger, hur fort han drar dem, hur nära sin plats de glider dit själva och hur högt över ett huvud hissen stannar. `sliter` är hur länge Kåda orkar hålla ner den som drar uppåt (första gången och efter sex missar), `igen` hur länge den är fri sedan och `rycker` hur fort han far upp med den. */
    sten: { band: 2, fart: 4.6, suger: 2.4, slapper: 5.2, huvud: 0.3, sliter: [2, 9], igen: 0.9, rycker: 6 },
    /** Svansen av stjärnstoff: avståndet mellan hundarna, det lilla hoppet när bara en hoppar, hur fort de flyger ihop, hur länge man styr åt ett annat håll innan man släpper och hur långt det får gå mellan hoppen första gången (`ihop`) och när de har missat varandra gång på gång (`vantar`). */
    svans: { isar: 1.2, ensam: 0.8, ensamHojd: 0.9, fart: 7.6, minst: 1.5, slapper: 0.4, ihop: 0.3, vantar: 6 },
    /** Planeten: radien, farten på den, hoppen och resan mellan pusslen. `skutt` är hoppet på och av, först Echos tal och sedan Kådas: satsen, tiden i luften, bågens höjd på väg upp och ner, hur långt ut åt sidan Kåda tar i, hur planeten gungar till, och hur långt resan ska ha gått när han springer upp till sidan igen. */
    planet: {
      r: 3.2, fart: 4.9, lop: 5.4, hopp: 1.35, hoppTid: 0.8, resa: 2.8, tapp: 0.8, lyft: 1.65, stig: 0.55, vrid: 1.5, visar: 2.1, langt: 15, lockas: 3,
      skutt: { sats: 0.26, tid: [1.45, 1.35], hojd: [3, 2.6], ner: [2.6, 1.6], ut: 0.9, stot: [1.1, 3], framme: 0.68 },
      /** Den sista tappen: så länge håller fjädern den som står där ensam (första gången och efter sex missar), så fort studsar den upp honom, och så länge väntar datorns hund innan den visar hur man gör. */
      hjarta: { haller: [0.5, 3], kastar: 5.4, vantar: 6 },
    },
    /** Tefatet: storleken, hur högt det svävar, knuffen av varje skall och hur fort det glider hem när ingen håller i. */
    tefat: { r: 1.7, topp: 0.35, hojd: 0.45, knuff: 4.2, max: 7.5, broms: 0.9, hem: 4, hemfart: 3.4, sida: 3.4, bred: 3.6 },
    /** Stenarna som lyser: hur länge nästa väntar på vännen, först och efter många missar, och hur fort de stiger och sjunker. För varje miss når stenen `hjalp` meter längre, och vid nummer `vidare` bär virveln hunden till nästa. Datorns hund: tiden i luften, hur långt den hoppar och hur länge den väntar på fel sten. */
    ljussten: { kvar: [1.2, 6], hjalp: 0.25, vidare: 6, stiger: 0.5, sjunker: 1.2, luft: 0.97, nar: 6.5, vantar: 4 },
    /**
     * Hoppbanan över sprickan. Stenarna sover så djupt (`djupt`) och stiger på `stiger` sekunder, när vagnen har kommit en bit på väg (`borjar`). `puls` är ljusets väg genom kabeln, `rull` vagnens tid till nästa stopp och `fore` hur långt framför stenen den stannar.
     * Echo går i farten `ga` på en sten, fjädrar ner den när han landar (`dopp`) och får hjälp in (`sug`) när han är så nära kanten (`hjalp`). Så långt får en sten sjunka (`lagst`), och nedanför `grans` har man missat.
     * Från vagnen når svansen så långt (`nar`). En sten som driver (`driv`: åt sidan, ner och framåt) går att fånga när den är nära (`nara`). `nad` är hur länge en sten står still sedan han släppt, `snurr` hur fort den snurrar och `kastar` farten när ingen längre kan stå på den.
     * Den som missar bärs upp till en sten som är lugn så länge (`lugn`). Efter tre missar på samma sten går allt `snall` gånger så fort, och sedan lite saktare till, men den som snurrar kastar alltid av sig Echo om Kåda inte håller i, och för varje miss når hjälpen `mer` längre. Vid miss nummer `vidare` bär virveln Echo till nästa sten.
     */
    hopp: {
      djupt: 7, tjock: 0.8, stiger: 0.8, borjar: 0.25, puls: 0.4, rull: 1.15, fore: 2.4,
      ga: 4, dopp: 1.5, hjalp: 0.45, sug: 2.6, mer: 0.25, vidare: 6, lagst: 1.9, ater: 1.1, grans: -1.7,
      nar: 6.2, nara: 0.32, driv: [2.7, 2.7, 0.5], nad: 0.65, miss: 2.5, snurr: 7, kastar: 2.6, lugn: 2.4, snall: 0.65,
      fall: { djup: 6, tid: 0.66 },
      vagn: { golv: 0.5, topp: 1, r: 0.85, nar: 1.9, skutt: 0.55, dopp: 1.6, hopp: 2.2, spak: 0.5 },
      tungt: { djup: 0.75, ner: 0.6, hem: 1.1, skutt: 0.55 },
      /** Rälsens tjocklek (radien), hur långt efter det sista stoppet bufferten sitter, och hur långt vid sidan om lyktorna står. */
      rals: { tjock: 0.13, buffert: 1.5, lykta: 1.28 },
      dator: { langst: 6.3, vantar: 0.25, igen: 1.1 },
    },
    /** Stjärnan: storleken, hur fort den vänder sig bort, resan under den och pendeln. Varje ring de gungar igenom ger så mycket mer fart (`ringfart`), och missar de två i rad blir nästa så mycket större (`vidare`), och sedan mer för varje. */
    stjarna: { r: 2.2, vander: 2.6, vaknar: 2.2, stiger: 2.2, fart: 5, ringfart: 0.95, vidare: 0.3, rep: 4.6, sving: 1.55, driv: 2.3, ensam: 0.075, trog: 0.9, max: 1.05, tar: 1.75, satter: 1.5 },
    /**
     * Doften av hemma: tystnaden efter ylet och hur länge tassen ligger kvar. Sakerna lämnar kassen efter var sin tid (`ur`), flyger så länge och väntar så högt över sin plats (`svavar`) tills rätt hund är så nära (`nara`). `kropp` är radien på det som ligger där.
     * `lagg` är vägen ner, `hel` pausen från att ringen är hel tills muggen öppnar sig, och `tystMusik` hur starkt musiken hörs när ingen har svarat.
     */
    doft: { tyst: 2.8, trost: 2.5, ur: [0.25, 0.5, 0.75, 1, 1.5, 1.25], flyger: 0.95, svavar: 2.35, nara: 1.5, kropp: 0.42, lagg: 0.6, hel: 1.1, tystMusik: 0.05 },
    hyss: { ost: 2, dyker: 2, boll: 3.4 },
  },
  /** Sekunder utan framsteg. Tassarna som visar vägen syns bara en kort stund åt gången. */
  hjalp: {
    sparEfter: 45, sparTid: 6, sparPaus: 24, bildEfter: 90,
    /** Datorns hund visar vad han vill: så länge väntar han, så mycket längre för varje gång (och högst hur många), så länge har han stått still, när han tittar på saken och när han skäller. `nara` är hur nära saken spelaren räknas som framme. */
    vink: { efter: 3.4, paus: 2.6, mest: 4, still: 0.8, nara: 0.9, sak: [0.7, 2.5], skall: 1.05, slut: 3.2, styrka: 0.5 },
  },
  /** Hundarna blir glada när de har klarat något: hur länge, hur höga de två små skutten är och när de kommer, hur mycket senare den andra hunden är, när de skäller till och hur starkt. `igen` är minsta tiden mellan två gånger, och `skallIgen` mellan två gånger som de skäller. */
  gladje: { tid: 1.5, skutt: [0.3, 0.2], forst: 0.16, langd: 0.3, efter: 0.09, skall: 0.2, mellan: 0.26, styrka: 0.42, igen: 6, skallIgen: 14 },
  /** Var bilden börjar blekna och var allt är borta, i meter från kameran. Det som inte syns ritas inte. */
  dimma: { nara: 21, langt: 50, flygMer: 34 },
  /** Går det trögt sänks bildens skärpa ett steg i taget. Tider i millisekunder: en bild som tar längre än `trog` är för långsam, och varje mätning tar `mat`. Har en bild inte blivit kortare än `hjalper` av vad den var så hjälpte det inte. Bilden blir aldrig lägre än `minst` bildpunkter. */
  skarpa: { steg: [1, 0.8, 0.64], trog: 21, mat: 1500, paus: 120, hjalper: 0.93, minst: 760 },
  /** Handlingsknappen vid en jordhög och i en lerpöl. */
  /** Frukterna och godiset som ger en kraft en stund. */
  frukt: {
    tid: 7, // s som kraften räcker
    vaxer: 5, // s tills frukten har vuxit ut igen
    nara: 0.95, // m från frukten
    hopp: 2, // tuggummit: så många gånger högre hopp
    skala: 1.6, jattehopp: 1.35, // roven och jättekolan
    krymp: 0.55, // krympkolan
    lattfart: 0.8, latthopp: 0.64, // lysbäret: lugnare fart och avstamp, för tyngden är nästan borta (`skog.lysbar`)
  },
  handling: {
    /** Så många tag har var och en på en jordhög med ett ben, på den stora moroten och på högen som stänger kanalen. Ingen kan ta vännens. */
    tag: 2,
    morotTag: 3,
    proppTag: 4,
    gravTid: 0.4, // s som hunden står still för varje tag
    rullTid: 1.7, // s som hunden rullar runt i leran
    fyndTid: 0.55, // s som fyndet flyger upp innan det går att ta
  },
  skallPaus: 0.8, // s mellan två användningar av förmågan
  /** Under vattnet i kapitel 4: hopp blir simtag, och hundarna sitter ihop i en slang. Meter och sekunder. */
  hav: {
    fart: 4.6,
    /** Hur fort hunden kommer upp i fart och glider ut igen, i vattnet och med tassarna i botten. Högre är tvärare. */
    tar: 5, glid: 2.4, tarBotten: 8, glidBotten: 9, vrid: 9,
    /** Ett simtag ger farten uppåt, och sedan bromsar vattnet. sjunk är den första siffran så länge hunden är på väg upp, så att simtagen bär högt, och den andra när den är på väg ner. */
    simtag: 4.7, simtagVila: 0.24, simtagBuffert: 0.16, sjunk: [1.25, 3], trog: 1.7,
    /** Från den första höjden över botten tar simtagen allt sämre, och vid den andra lyfter de inte mer. */
    tak: [3.4, 5.6], tungre: 0.55,
    /** Slangen mellan hundarna: slak hit, och så här långt räcker den. */
    slapp: 3.4, langd: 5, lindat: 2, // lindat: så mycket av det som ligger runt något räknas till längden, i radianer
    /** Den som sitter fast bakom något när slangen är spänd lyfts över. lyftUt är hur länge till den lyfts när den har kommit loss, i sekunder. Så här nära en mur (vidMur) måste vännen vara högre upp eller på andra sidan. */
    lyftEfter: 0.35, lyft: 2.8, lyftUt: 0.3, vidMur: 5,
    kant: 9.6, // m, högre än så är det en vägg och ingen kant att lyftas över
    glidAv: 0.8, // s som båda måste dra åt samma håll innan slangen glider av det den ligger runt
    rackvidd: 2.6, // m som svansen når
    mellan: 0.22, // m luft mellan hundarna
    /** Luftbubblan runt varje vattenskål: radien, mittens höjd, hur fort hunden faller i luften där, och hur snabbt den kommer i väg när den har druckit. */
    luft: { r: 1.95, y: 0.82, fall: 5, pigg: 22 },
    kompis: { borjaEfter: 1.4, gerSig: 0.5, foljer: 2.5 }, // s som datorns hund väntar vid ett pussel, så att spelaren hinner se det, och hur snart den ger sig i en dragkamp och hur länge den följer med sedan
    /** Pusslen på revet. Tiderna är hur länge båda måste dra, i sekunder. */
    pussel: {
      spoBoj: 1.5, spoSlapp: 0.14, klockNara: 1.7, // hur långt slangen böjer ett spö, hur länge det är spänt innan den glider av, och hur nära klockan den lilla ska skälla
      snorVarv: 2, snorNara: 3.4, snorGlider: 1, pelare: 7, pelareFram: 4.2, // korken: antal varv, hur nära den lilla ska simma och hur fort slangen glider av när ingen håller emot, och hur fort bubblorna bär uppåt och framåt
      ankarFart: 1.5, paddaBort: 1.5, // hur fort ankaret släpar, och när sköldpaddan är ur vägen
      musslaTid: 0.8, bubblaVaxer: 1.4, bubblaVila: 0.8, bubblaFart: 1.5, bubblaTopp: 4.4, // jättemusslan: hur lång tid locket tar på sig, och bubblan som växer, stiger och spricker
      nara: 0, snackR: 1.25, vaken: 12, spott: 7, // den tunga snäckan: hur länge den är vaken och hur hårt den spottar, och radien på dem som bara rapar
      kittlaDrag: 0.9, kittlaAntal: 6, kittlaEmot: 0.72, kittlaMinns: 3, skrattTid: 0.75, // den kittliga: hur långt ett drag är i meter, hur många som behövs, hur starkt den drar som inte har turen, och hur länge den fnissar
      skuttTid: 0.42, skuttLangd: 2.6, skuttVila: 0.5, skuttTrott: 0.13, skuttMycket: 7, radd: 2.9, // rymlingen: skutten, vilan mellan dem och hur mycket längre den blir för varje skutt
      knip: { glant: 0.6, mer: 0.16, mest: 9, hal: 0.55, fore: 0.18 }, // … hur länge den står på glänt, hur mycket längre för varje gång den har smällt igen (och högst hur många), hur länge svansen halkar av, och hur tidigt skallet får komma
      fangst: 2.5, fangstPlats: 1.8, fangstTid: 0.8, // … och hur nära hundarna ska vara för att stänga in den, och hur länge
      parlaTid: 0.95, portSer: 14, portNara: 9.5, ogaVila: 0.45, portTid: 2.6, // pärlans väg till slangen, och porten som ser ljuset långt bort, slår upp ett öga i taget och öppnar sig när det är nära
      batPustar: 4, batVila: 0.3, batSkillnad: 0.5, batRinner: 0.6, batFri: 3.4, // roddbåten: antal pustar per ände, hur snett den får fyllas och hur högt den ska upp innan öppningen är fri
    },
    hyss: { blasPaus: 6, krabbTid: 11, krabbHem: 4, perukTid: 9 },
    /** Den lilla som en drake i slangen. Meter, sekunder och radianer. */
    drake: {
      fart: 6, ut: 2.6, bredd: 1.9, stopp: 1.1, // strömmen: hur fort den bär, hur mycket den trycker tillbaka mot hundarna, halva bredden, och så långt in kommer man
      sten: 0.46, nara: 2.4, // ankarstenens radie, och så nära den når svansen
      kort: 2.9, langt: 5.3, nar: 0.5, loper: 3.2, hem: 3.4, hojd: 1.2, // slangen när den är hållen och när den har löpt ut, hur mycket längre bort den lilla ändå fångas upp, och hur fort det går
      styr: 1.5, mitten: 0.4, kast: 0.3, vidd: 0.78, vajTakt: 1.5, // draken: hur fort den svänger, hur mycket den dras mot mitten och kastas, och hur långt ut den kommer
      oppnasMer: 4, oppnasMest: 2, oppnasMiss: 0.3, // i den sista strömmen orkar luckorna hålla emot så mycket längre för varje gång de har tryckts upp, efter så många gånger ligger de kvar, och så mycket långsammare trycks de upp för varje miss
      lange: 4, langeMer: 0.04, // och efter så här många sekunder i slangen räcker det att ligga lite sämre för varje sekund
      sikt: 0.2, siktMer: 0.07, fonster: [0.8, 0.6, 0.45], fonsterMer: 0.4, fonsterMest: 3, // så rätt ska den ligga och så tätt ihop ska skallet och släppet komma, i varje ström, och hur mycket lättare det blir för varje miss
      fram: 0.3, ryck: 0.5, biter: 0.95, lucka: 0.35, lugnar: 1.1, // vägen till ruskan, rycket i den, luckan som faller och strömmen som stannar
      missTid: 0.5, vantar: 1.6, svar: 0.12, // hur länge den är ute efter en miss, hur länge den hänger kvar innan den stora tar tag igen, och hur snabbt datorn svarar
    },
    /** Pärlljuset som väcker porten: sekunder för varje steg uppåt när det är en, två och tre pärlor kvar, hur länge den översta flammar, hur mycket längre för varje miss (och högst hur många), hur tidigt skallet får komma i pärlor räknat, pausen efter ett skall, hur fort det slocknar, pärlans väg in i porten, hur snabbt datorn svarar och hur långt ut den stora når kulan. */
    portljus: { steg: [0.4, 0.46, 0.52], fonster: 0.6, mer: 0.3, mest: 12, tidigt: 0.2, tidigtMer: 0.25, vila: 0.5, slocknar: 0.15, flyger: 0.8, svar: 0.14, grepp: 0.95 },
    /** Jättekrabban i öppningen till strömmen. Meter, sekunder och radianer. */
    krabba: {
      vaknar: 7.4, reser: 0.9, kropp: 1.6, nar: [3.7, 5.2, 3.2], // hur nära de är när den vaknar, hur länge den reser sig första gången, kroppens radie, och hur nära, långt fram och långt ut åt sidan klon når
      sikt: [1.25, 1.1, 0.95], las: 0.5, dubbel: 0.6, slag: 0.2, traff: 0.95, // hur länge den siktar i varje rond, hur länge klon inte längre följer efter, det snabba andra slaget, och slagets tid och radie
      fast: [2.6, 2.3, 2], halls: [7, 6, 5.2], slapper: 0.3, anda: 4, // hur länge klon sitter i sanden, hur länge den stora orkar hålla den, hur länge greppet får glappa, och efter så många missar fastnar klon även när den träffar
      svep: 3, takt: [2.1, 2.5, 2.9], mitt: -0.4, vid: 0.85, klo: 0.8, in: 0.6, // vakten: hur långt från kroppen, hur fort, mitten och bredden på svepet, klons radie, och vinkeln där den lilla smiter in
      mage: 0.85, ryck: 1.4, hem: 0.7, sugs: 1.7, // hur nära magen man når, hur länge den hoppar till, drar hem klon och sugs i väg
      knuff: 9, knuffTid: 0.45, vila: 0.8, suger: 2.4, // hur hårt man knuffas undan och hur länge, hur snart man kan bli knuffad igen, och hur strömmen suger när den är borta
      mer: { sikt: 0.14, las: 0.12, fast: 0.6, halls: 1.5, takt: 0.22, mitt: 0.08, vid: 0.12, mage: 0.12, klo: 0.1 }, // så mycket lättare för varje miss
    },
    /** Strömmen. fart är den vanliga, och varje ring ger en puff. sida är hur fort de far åt sidan ihop och ensam den som är själv om det. isar är halva avståndet mellan hundarna, och halv hur långt ut mitten kommer. */
    fors: {
      fart: 9.2, puff: 1.3, mest: 13, minst: 6.5, broms: 0.16, tappar: 3, in: 0.9, hojd: 1.5,
      sida: 6.4, ensam: 2.7, svar: 7, smalt: 2.4, isar: 0.95, halv: 3.3, ring: 1.45,
      luckTid: 0.35, knuffTid: 0.5, volt: 0.7, vantar: 5, // vantar: så många meter dröjer datorns hund innan den trycker
    },
    /** Uppblåst. sval är hur fort han blir rund, vantar och flyg sekunderna med luft före och efter knuffen, arc och hog studsarna, stalle en studs på stället och fonster hur länge i förväg man får trycka. sent är hur länge efter landningen ett tryck ändå räknas. natFri är hur högt flötet har stigit när nätet är borta. ut och fran är hur långt ut från muren och hur högt upp bubblorna tar en, och bar och over farten upp och över kanten. */
    blas: { nara: 1.7, vaxer: 0.9, sval: 0.5, vantar: 12, flyg: 11, arc: 1.05, hog: 3.3, stalle: 0.85, fonster: 0.6, sent: 0.3, pys: 2, natFri: 3.4, ut: 2.7, fran: 1.9, bar: 5.4, over: 3.4 },
    /** Jätterockan. fart i dalen, på väg mot ljuset, i luften och när den bromsar in. sida och ensam som i strömmen. lagt och hogt är hoppet utan och med sats från båda. rygg är hur högt upp de sitter och isar halva avståndet mellan dem. */
    rocka: { nara: 3.4, uppTid: 0.7, isar: 1.15, rygg: 0.42, halv: 3.8, fart: 9.5, rusar: 13, iLuften: 10, sakta: 6.5, sida: 6, ensam: 2.4, lagt: 3.4, hogt: 7.6, vantar: 9 },
    /** Hajen i ravinen. Sekunder, meter och meter per sekund. */
    haj: {
      tak: [1.4, 2.6], hojd: 2.2, // så högt kommer hundarna nere i ravinen, och så högt simmar hajen
      tat: 0.5, oppnas: 0.45, inne: 2.5, // tången dras för och går upp igen på så här lång tid, och så nära mitten är man gömd
      ser: 13, vinkel: 0.5, synTid: 0.8, lugn: 0.5, nad: 2.4, // hajens blick: hur långt och brett den ser, hur länge man får synas, och hur mycket snällare den blir för varje gång den har sett dem
      fint: { forst: 1.2, sedan: 0.7 }, // vid den första dungen luktar den, låtsas ge sig, vänder och luktar en gång till
      nosar: 6.5, vridfart: 2.6, lockfart: 10.5, lockad: 1.9, lur: 1.5, // hur länge den luktar vid dungen, hur fort den vänder och far till luren, och hur länge den har nosen i tratten
      vanare: { tang: 1.4, inne: 1.8, lur: 1, blind: 1.2, nosar: 0.6 }, // nosar: så mycket längre har den nosen i en lur för varje gång den redan har tutat. Resten är för den som har blivit sedd många gånger: så mycket längre står tången tät, så mycket längre ut är man gömd, så mycket längre från munstycket hörs skallet, och så mycket sämre ser hajen
      fnyser: { fran: 2.6, kraft: 7, mest: 9 }, // vattnet ur springan när den sitter fast: så långt ifrån det börjar trycka, och hur hårt
      misstro: 0.85, // vid den sista luren tror den inte på tutan den första gången: så länge tittar den på tratten innan den vänder
      hugg: { sats: 0.35, svep: 0.85, landar: 1.5, slut: 2 },
      /** Jakten: hur långt efter den börjar och hur länge den tar sats. Den håller farten när den är lage meter efter. Närmare än så blir den lite långsammare för varje meter, och längre bort mycket fortare (ikapp). Under tar har den tagit någon, och lugnare är hur mycket den saktar ner för varje gång efter den första, aldrig till mindre än lugnast. */
      jakt: { start: 6.3, andas: 0.8, fart: 5, lage: 5.2, drag: 0.5, ikapp: 1.5, minst: 1.9, mest: 17, tar: 0.5, lugnare: 0.16, lugnast: 0.3, langre: 0.9 }, // langre: så mycket längre efter håller den sig för varje miss
      /** Utfallet som jakten börjar med: hajen tar sats, rusar rakt fram och hugger. Då måste båda vara vid sidan om den. sats är hur länge den siktar första och andra gången, sedan gör den inga fler. bredd är halva gapet, fram hur långt framför nosen den suger in någon, nara hur nära den sista den hugger, och yr hur länge den skakar på huvudet efteråt. */
      utfall: { sats: [0.95, 1.3], fart: 17, langst: 7.5, bredd: 1.25, fram: 3.3, nara: 1.6, yr: 1.2, back: 3.2, ut: 2.3, slut: 3.6 },
      piggare: [0.55, 0.8], // så mycket fortare vaknar den när den har slagit i något, om den ännu inte har tagit någon och efter första gången
      simtag: 2.6, simtagVila: 0.38, samtidigt: 0.3, takt: 1.7, // ett simtag framåt, och hur mycket fortare det går när båda tar det inom så här många sekunder
      ryck: [0.6, 0.85], smack: 1, bonk: 1.7, fisk: 3.6, laddad: 1.2, // hur länge den stora drar i varje gren, hur länge hajen är yr, och hur nära fisken man skäller
      slukar: { svalj: 0.35, grimas: 0.8, rapar: 1.45, om: 2, klar: 2.7 },
      klams: { stot: [0.3, 6], tid: 4, mer: 1.5, sparkar: 3, in: 0.45, samtidigt: 0.34, langre: 0.2, takt: 0.8 }, // springan: så länge har de på sig, och så många sparkar tillsammans behövs
      ut: { hugg: 0.22, flyger: 0.8, langt: 4.6, klapp: [0.5, 0.95, 1.5, 2.1], stjarna: 1.5, nyser: 3.05, tittar: 3.4 }, // efter springan: hajen hugger och fastnar, sjöstjärnan sätter sig på nosen, och när den har nyst får hundarna simma själva igen
    },
    /** Ubåten: meter per sekund och sekunder. sjalv är farten när ingen styr, och flykt när vraket glider ner i djupet. */
    ubat: {
      fart: 2.3, sjalv: 1.2, tar: 2.4, flykt: 7.5, uppFart: 1.35, lyktTid: 0.7, lyktRad: 6.5, uppSida: 3.4, lacker: 0.6,
      nara: 3.4, inTid: 0.75, avTid: 0.85, startTid: 3.5, landTid: 2.8,
      parlorna: { fran: 0.45, mellan: 0.3, tid: 0.8 }, lampTid: 2.15, // pärlorna rullar in i lyktan en i taget när båda sitter, och sedan tänds den
      karm: { fram: 0.3, bredvid: 0.9, fart: 1.9, tar: 10 }, // är karmen så här nära framför den, och öppningen högst så här långt bredvid, leds den mjukt in
      lampFart: 4.2, // radianer per sekund som lampan svänger när den lilla siktar
      vilse: { efter: 6, minst: 0.2, ljust: 0.7, trevar: 1 }, // s utan att komma närmare innan motorn drar av sig själv och pilen syns, hur stor del av `sjalv` den drar annars, och hur rätt lampan ska peka för att datorns hund ska se vägen
      dunk: [1.5, 1.2], luckNara: 3.4, // så hårt och så ofta en stöt i mörkret märks, och så nära en lucka syns den utan ljus
      ekolod: 7.5, luckTid: 0.8, stimTid: 1.1, blackTid: 1.5, lackTid: 8,
      glommer: 0.05, // så mycket av ljuset glömmer fiskarna per sekund, så att det räcker att svepa över dem några gånger
      kistDrag: 9, kistBroms: 0.7, kistR: 1.25, // kistan som glider när vraket rullar: hur fort, hur trögt och hur bred den är
      muranaIn: 0.45, muranaUt: 0.9, muranaVantar: 1.1, // muränan: hur fort den drar in huvudet i ljuset, kommer ut igen, och hur länge den väntar med det
      armar: { hit: -0.6, nara: 0.6, strom: 1.2, vaxer: 0.35, fonster: [1.15, 1, 0.85], mer: 0.3, mest: 20, traff: 0.09, halv: 0.26, vila: 0.5, knuff: 5, svar: 0.3 }, // bläckfisken som håller igen dörren: så långt fram kommer ubåten, hur nära den ska vara, strömmen den måste gasa mot, hur fort armen växer, hur länge den är framme (första, andra och tredje), hur mycket längre för varje miss, hur länge och hur rätt ljuset ska ligga, pausen mellan armarna, hur hårt den puttar och hur fort datorns hund svarar
      gung: 5, // grader som vraket vaggar när ubåten har kommit upp på det övre däcket
      tar_: 2, // m från ubåtens mitt som den når godiset
      sits: [[1.12, 0.46], [-0.52, 0.1]], // m framför och bakom mitten sitter den lilla och den stora
    },
  },
  /** Dubbelträff: så många sekunder får det skilja mellan två spelares tryck, och så nära det rätta ögonblicket ska spelaren vara när datorn har den andra hunden. `syns` är hur länge före ögonblicket blänket börjar växa. */
  dubbel: { nara: 0.12, slag: 0.17, syns: 0.3 },
  /** Den datorstyrda medspelaren. Meter och sekunder. */
  kompis: {
    foljFran: 3.2,
    stannaVid: 2,
    gorPlats: 1.1,
    gerUpp: 0.8, // s som den försöker ta sig tillbaka till vännen när vattnet är i vägen, innan den väntar där den är …
    vantarHar: 4, // … tills vännen har flyttat sig så många meter
    harmaHopp: 0.25,
    harmaFormaga: 0.5,
    gravNara: 4, // m, så nära jordhögen ska vännen vara för att den ska komma och gräva sin halva …
    gravKvar: 14, // … och så långt bort får vännen gå när dess egen halva är klar
    gravGerSig: 12, // s som den försöker komma fram till en hög innan den ger sig, tills vännen gräver igen
    gravPaus: 0.9,
    hyssEfter: 8, // s som vännen har stått still. Först hinner den visa vad den vill (`vink`)
    hyssTid: 2.2,
    hyssPaus: 5,
    hyssRadie: 2.2,
    taTillbaka: 20, // s utan tangenttryck innan datorn tar hunden igen
    borjaNara: 10, // m, kompisen börjar med sin del när spelaren har varit så här nära …
    borjaEfter: 2, // … i så här många sekunder, så att spelaren hinner se vad som ska göras
    narvaro: 22, // m, längre bort än så slutar den
    skalNara: 5, // m, så nära en vattenskål spelaren ska vara en stund innan datorns hund går dit och dricker
    skalLangst: 9, // m, längre än så springer den inte för att dricka med vännen …
    torstig: 3, // … och så många sekunder efteråt vill den fortfarande
    letarEfter: 0.9, // s som den trampar på samma ställe innan den letar efter en annan väg …
    fastnatEfter: 5, // … och innan en bubbla hämtar den till spelaren …
    fastnatInom: 1.2, // … och så långt räknas som samma ställe, i meter
    starKvar: 1.2, // s som den står kvar när den är klar med sin del, innan den går tillbaka till vännen
  },
  /** Kontoret, kapitel 8. Meter, sekunder och meter per sekund om inget annat står. */
  kontor: {
    /** Två tryck är samtidiga när de kommer så här nära varandra. Efter så många missar i rad går allt så många gånger lugnare. Ett tryck som kommer så här långt efter en miss hör till den. Datorns hund svarar så lång tid efter spelaren, och två datorer trycker när båda har varit redo så länge. */
    /** Finalen: plattorna som byter storlek, stämplarna i bläcket, rullbandet och jalusin. Sekunder, gånger och meter per sekund. */
    blacket: { uppe: [0.75, 0.57, 0.45], varv: [2.2, 1.8, 1.5], /** Så länge håller haken stämpeln uppe innan den slinter, och hur mycket längre när det har gått fel två gånger. */ haller: [1.1, 0.83, 0.65], lugnare: 1.7,
      /** Vågen när stämpeln slår ner: farten, hur högt han måste hoppa, så långt sköljs han bakåt, så länge efter att hon har släppt räknas det ändå, hur mycket lugnare den går efter två missar, och efter så många gör den ingenting mer. */ vag: { fart: 4.6, hojd: 0.35, bort: 2.2, nad: 0.2, lugnare: 1.5, sista: 5 },
      efter: 0.8, tid: 26, jatte: 2.2, pytte: 0.6, storjatte: 1.7, sits: 0.86, bla: 4 },
    jalusin: { kaffe: 6, fart: 6, upp: 0.3, uppe: 0.44, ner: 0.35, lugnare: 1.5,
      /** Pennorna på bandet: så långt är det mellan två, så lång tid tar det för en att falla ner från hyllan, så tjocka är de, och efter så många missar kommer det inga fler. Sekunder och meter. */ pennor: { mellan: 0.92, faller: 0.5, tjock: 0.42, sista: 4 } },
    ihop: { fonster: 0.35, efter: 2, lugnare: 1.8, /** Så mycket lugnare till för varje miss efter det, högst så många gånger. */ vaxer: 0.6, flest: 5, sent: 0.5, svarar: 0.12, datorer: 0.45 },
    /** Tangentbordet. Sekunder, meter och meter per sekund. */
    tangent: {
      /** Så länge bär tangenterna när nästa är framme, en i taget. Det går fortare och fortare. Så långt sjunker de under tiden, och så fort sjunker de under fel hund. */ haller: [2.8, 2.5, 2.2, 2, 1.8, 1.6, 1.45, 1.3], sjunk: 0.4, fel: 0.4, tom: 1.1,
      /** Så lång tid tar det för en tangent att tändas och åka upp. */ reser: 0.28,
      /** Den som är på väg ner dras så här mycket mot sin tangent, och farten tar slut så här länge efter landningen. Det andra talet läggs till för den som har ramlat i så många gånger. */ drar: [0.9, 4], mjuk: [0.24, 0.42], missar: 5,
      /** Efter så många plums kommer man tillbaka till tangenten man stod på. */ kvar: 3,
      /** Datorns hund tar ett andetag på varje tangent. */ andas: 0.2,
      /** Enter: så nära i tid måste de landa, och så mycket längre får de på sig för varje gång det inte blev ihop. */ fonster: 0.42, vidare: 0.11,
      /** Så länge efter att Enter har gått ner faller skärmen, och så lång tid tar det. */ tands: 1.1, faller: 1.15,
    },
    /** Kontorsstolsracet. Meter, sekunder och meter per sekund. */
    stolsrace: {
      /** Så många missar på samma ställe innan just det blir lättare, hur mycket, när det nästan går av sig själv, och hur många missar på andra likadana ställen som räknas som en här. */ efter: 2, lugnare: 1.6, sjalv: 3, minns: 2,
      /** Så lång tid tar det för startdörren att gå upp. */ start: 0.9,
      /** Den stora skjuter: farten på plant golv och uppför, och hur fort hon får upp den. Hon bromsar med klorna, springande och när hon åker med. */ skjuter: { fart: 7, upp: 4.9, tar: 6 }, broms: [13, 9],
      /** Så fort tappar den fart av sig själv: när hon springer bakom, när hon åker med, och uppför. */ rullar: [1.6, 0.8, 4.5],
      /** Utför: så fort ökar farten, och så fort kan det gå. */ utfor: { drar: 2.4, hogst: 10.6 },
      /** Åt sidan: högsta farten, hur fort stolen svarar, hur mycket den lilla styr själv, och hur mycket var och en gör när båda åker med. Lutar de åt samma håll går det bra mycket bättre. */ sida: { fart: 5, svarar: 4.2, ensam: 0.92, liten: 0.3, stor: 0.3, ihop: 0.4 },
      /** Så långt efter krönet hinner hon hoppa på, i meter, så lång tid måste gå mellan två byten, så fort får det gå när hon kliver av, och så sakta rullar den när hon gör det av sig själv. */ hinner: 1.2, byte: 0.4, avfart: 7.4, kliverAv: 2,
      /** Dörrarna: så långt bort hör de ett skall, hur fort de går upp och ner, hur länge de vilar efteråt, och hur länge stolen står med nosen mot en stängd dörr när det har gått fel två gånger. */ dorr: { hor: 12, upp: 0.16, ner: 0.16, vilar: 0.7, nos: 0.35 },
      /** Så mycket får stolen ta i en kant innan det blir en krock, från början och efter två missar. */ nad: [0.33, 1.2],
      /** Så fort måste de köra uppför rampen, och så fort far de genom luften. */ rampfart: 4.2, luft: 8.2,
      /** Efter en krock snurrar stolen så länge, och sedan drar hon den tillbaka så här fort. */ snurrar: 0.95, dras: 12,
      /** Så länge snurrar de in i det sista rummet. */ mal: 2.6,
    },
    /** Svängdörren: radianer per sekund när båda går, och hur mycket den ger efter för en ensam. */
    dorr: { fart: 1.25, ger: 0.14 },
    /** Kontorsstolarna: sitsens höjd, hur mycket fortare än hunden de far iväg, hur de studsar och bromsar, farten med någon på, och hur mycket den som sitter kan snurra och styra. */
    stol: { sits: 0.95, stot: 1.25, studs: 0.82, broms: 1.5, last: 4.4, snurr: 9, styr: 0.9, /** Så mycket de rullar inåt från väggarna, i m/s². */ kant: 3 },
    /** Papegojan: så länge efter ett skall den härmar det, så länge efter att duken har åkt av den säger det den hörde i drömmen (och hur mycket längre den gäspar när det har gått fel två gånger), hur fort ett skall går genom rören, hur fort duken går på och av, hur fort dörrarna går upp och igen, och hur hårt de puttar undan den som står i vägen. */
    papegoja: { eko: 1.3, vaknar: 0.72, gaspar: 1.6, ror: 0.18, duk: [0.35, 0.5], dorr: [0.4, 0.35], putt: 5 },
    /** Musen som snor kortet: så nära får en hund komma innan den kilar fram, och farten på golvet, i lådan och under mattan. */
    mus: {
      ser: 5.6, fart: 8.6, lada: 4.4, matta: 5.8, /** Så fort kryper den lilla i lådan och under mattan, och så nära kommer han innan den flyr. */ kryper: 3.7, under: 4.8, nara: 3,
      /** Så länge skakar den på sig innan den kilar iväg, så länge är den yr första gången det tar stopp och sedan, så länge retas den, och så lång tid tar det att lyfta ostkupan. */ skakar: 0.4, yr: [0.35, 1.2], retas: 0.9, lyfter: 0.6,
      /** Farten när det har gått fel två gånger i rad. 1 är som vanligt. */ lugn: 0.78,
    },
    /** Så lång tid tar det för hålslagaren att rulla fram till nästa papper. */
    halslag: { rulla: 1.15 },
    hamster: {
      /** Så många sekunder måste hjulet gå för att dra upp skänkeln till varje slag, och så lång tid tar det för den att sjunka igen. */ dra: [2.1, 3.2, 2.6], sjunker: 1.8,
      /** Så högt måste skänkeln vara för att slaget ska ta. */ topp: 0.92,
      /** Så länge springer hamstern innan den får tag i fröet, vid det första och det andra slaget. */ nar: [2.8, 1.8],
      /** Så länge rullar hjulet när ingen springer, så länge tuggar den, och hur fort hjulet snurrar i radianer per sekund. */ rullar: 0.9, tuggar: 2.2, snurr: 7.5,
      /** När den lilla springer med: tiden upp till full fart, hur länge de orkar hålla den innan de slirar, och hur länge de åker runt. */ upp: 1.3, orkar: 1.4, runt: 1.25,
      /** Efter två missar i rad går allt så här mycket lugnare. */ lugnare: 1.6,
    },
    /** Krafterna: hur mycket snabbare och hur mycket högre den lilla hoppar av kaffet, och hur långt varje steg är när en kraft tonar ut, i sekunder. */
    kraft: { fart: 1.5, hopp: 1.35, steg: 1.2 },
    /** Kaffesjön. tid är hur länge en skvätt räcker, stanger hur snabbt kranen går igen, tryck hur länge maskinen tål det och pyser hur länge ventilen är öppen. */
    kaffet: { tid: 8, stanger: 0.35, tryck: 3.8, pyser: 1.3, /** Hur fort och hur långt åt sidan den andra biten driver. */ driver: 1.9, ut: 3.6, loses: 0.75, ny: 1.6, skall: 2, toms: 2, brun: 3.5, lugnare: 1.5 },
    /** Så lång tid tar det för ljuset att rinna från kortläsaren till knappen, i sekunder. Först då går den att trycka på. */
    kort: { ljus: 0.9, slocknar: 1.3 },
    /** Så länge en lampa är vaken efter ett rop, hur många rop den första vill ha av båda ihop, hur länge de två sista måste lysa på varandra, och hur lång tid de tar på sig att sträcka på sig när vägen öppnas. */
    lampa: { vaken: 2.1, rop: 4, moter: 1.5, stracker: 1.2 },
    /** Så lång tid tar det att fylla bubblan och att sväva över. */
    // Rörposten: hur länge man åker i det korta och det långa röret, hur länge den lilla springer innan suget är fullt och hur länge det håller sig innan ventilen pyser, för varje steg.
    rorpost: { upp: 1.1, fard: 8.5, laddar: [1.5, 1.8, 2.1], topp: 0.8, haller: [1.5, 1.1, 0.8], sjunker: 1.6, pyser: 1, lugnare: 2, snurr: 0.7,
      /** Luckorna i rören: så länge innan går det att nå linan, så länge står luckan öppen, och så långt och fort studsar de bakåt. Efter så många missar går den upp av sig själv. */
      lucka: { nar: 1.5, haller: 0.6, studs: 0.55, bakat: 1.3, sjalv: 3 } },
    /** Så lång tid tar det för pappret att matas ut och dras in, och så länge väntar det först. */
    papper: { ut: 2.3, in: 1.7, vantar: 0.45, /** För varje gång det har hunnit dras in igen, högst fem: så mycket längre väntar skrivaren, och så mycket långsammare drar den in det. */ varje: [1, 0.5] },
    /** Hur hårt fläkten blåser, hur fort den stora drar sig fram längs sladden, och hur länge den snurrar efteråt. */
    flakt: { vind: 9, drar: 2.6, stannar: 1.8, /** Byarna: så långt är det mellan dem, så länge varar de, så länge drar fläkten in luft innan, och så mycket av farten längs sladden är kvar då. */ by: { var: 2, langd: 1.1, andas: 0.5, kvar: 0.12, /** så stor del av läet försvinner i en by */ la: 0.45 }, /** När foten börjar rulla åt sidan och när den står still, i sekunder efter att den stängdes av. */ rullar: [0.5, 2.3], /** För varje gång någon har blåst bort, högst fem: så mycket längre och bredare är läet, så mycket svagare är vinden och så mycket av farten längs sladden är kvar i byarna. */ varje: [0.6, 0.25, 0.08, 0.12] },
    /** Pappersflygplanet viks: så lång tid efter att fläkten stängdes av släpper arket från den, så länge singlar det ner, så långt från strecket får den lilla springa, så lång tid har han på sig vid det andra vecket innan pappret fjädrar tillbaka, så länge håller de upp vingarna, och så lång tid tar det för planet att resa sig. */
    vika: { slapper: 0.4, singlar: 1.7, vidd: 1.2, loper: 1.5, vingar: 1.2, reser: 0.9, fjadrar: 3 },
    /** Pappersflygplanet flyger. Meter per sekund om inget annat står. */
    plan: {
      /** Så länge rullar fläkten fram bakom planet, och så länge drar den sedan in luft innan den nyser. */
      rullar: 1.2, andas: 1, /** Farten när den nyser och farten sedan, och hur fort den ena övergår i den andra. */ start: 11, fart: 4.7, broms: 1.5,
      /** Så fort går det åt sidan och uppåt, och så fort sjunker planet när ingen styr. */ sida: 4.4, upp: 3.7, sjunker: 0.5,
      /** Så hårt studsar det tillbaka när det tar i något, och så fort leds det mot öppningen efteråt. */ studs: 3.2, leds: 2.2,
      /** Vindpusten: så långt framför stannar planet, så fort blåser det bakåt när bara en håller emot, och så fort far det igenom. */ pust: { fore: 4, bak: 6, genom: 9 },
      /** Nosdykningen, och så länge sitter de fast med nosarna i pappersremsorna. */ dyk: 1.5, fast: 1.3,
    },
    /** Så långt lutar papperskorgen när bara en knuffar. 1 är över. */
    gomt: { ensam: 0.34 },
    /** Hela resan, och hur mycket av den som går åt till att stänga och öppna dörrarna. */
    /** Hissen: när dörrarna har stängts, när den är uppe vid utsikten, när den åker sista biten upp till våningen, och när varje plats i landskapet tänds. */
    /** Platserna tänds av hundarna: hur mycket fortare det går efter ett tryck, hur långt i förväg hissen bromsar in, hur länge den väntar innan platsen tänds av sig själv, och så länge väntar månen på den andra hundens tryck. */
    hiss: { tid: 24.8, stanger: 1.1, utsikt: 17.5, dockar: [21.3, 23.8], plingar: [3, 5.4, 7.6, 9.8, 12, 14.2, 16.4, 18.6, 20.8], skynda: 1.6, bromsar: 0.9, sjalv: 5, ihop: 5 },
    /** Dominon: sekunder mellan brickorna, hur länge var och en faller, hur länge brädan faller, och hur mycket den första lutar när bara en knuffar. */
    domino: { mellan: 0.19, faller: 0.5, bradan: 0.9, ensam: 0.36 },
    /** Handtaget: så många gånger ska de hoppa ihop på det. */
    handtag: { ganger: 3 },
    /** Kung Katt, spelets slutboss. Sekunder, meter och meter per sekund. Allt blir `lugnet` gånger långsammare för den som missar. */
    katten: {
      /** Så lång tid tar det för honom att vakna. */ vaknar: 2.4,
      /** Den mjuka knuffen: så länge glider hunden bakåt på magen, så långt, och så länge ligger den kvar. */ knuff: { tid: 0.6, langd: 4.2, ligger: 0.45 },
      tass: {
        /** Så länge följer skuggan hunden före varje bett, så länge står den sedan still, och så lång tid tar smällen. */ foljer: [1.7, 1.4, 1.7], laser: [0.72, 0.6, 0.52], slar: 0.13,
        /** Så länge är tassen nere när den inte fastnade, på väg upp, och så länge vilar han innan nästa. */ nere: 0.45, lyfter: 0.4, vilar: 0.35,
        /** Skuggans fart, hur stor tassen är, och så nära tejpen dras den dit. */ fart: 7, radie: 1.7, snapp: 0.5, /** Så långt från mitten hålls hundarna när den ligger på golvet, och skuttet upp på den. */ tjock: 1.7, upp: 5,
        /** Så länge sitter tassen fast när ingen håller i den, så länge orkar den stora hålla, och så länge sitter den kvar när hon släpper. */ slapper: [2.2, 2.2, 2.7], orkar: 6.5, slappt: 0.5,
        /** Uppför armen: den lillas fart, rysningen som rullar emot honom, hoppet och tyngden. */ klattrar: 6.6, rysning: 5, hopp: 7.1, tyngd: 20.4, /** Så många missar för varje rysning som faller bort. */ ryserMindre: 3,
        /** Efter fler missar än så fastnar tassen även när den träffar lockbetet. */ anda: 5,
      },
      garn: {
        /** Han hoppar ner från stolen. */ sats: 0.5, hopp: 0.8,
        /** Nystanen: farten och storleken på de små och de stora, och hur ofta han retas när ingen har tagit tråden. */ fart: [5.9, 5.3], radie: [0.42, 1.25], retas: 3,
        /** Svansen: ett svep fram och tillbaka, och hur långt åt sidan den når, i radianer. */ svans: 4.6, sving: 0.85, /** Efter så många missar lyfter han svansen när den har tagit den lilla, och så länge är den uppe. */ nojd: 2, viftar: 9,
        /** Trampet mot den stora: vilan, hur länge skuggan följer henne, hur länge den står still, och hur stor tassen är. */ trampvila: 0.7, tramplur: 1.2, tramplas: 0.85, trampradie: 1.5,
        /** Så länge har hon kvar tråden när knappen släpps. */ tapper: 0.35,
        /** Så fort går hon med tråden, och så långt från katten är hon när tråden är spänd. */ gar: 4.4, spand: 9,
        /** Så lång tid tar det för honom att välta. */ valter: 1.05, /** Efter så många missar räcker ett halvt varv mindre, och ett till efter lika många till. */ kortare: 5,
      },
      /** Magen: andetagen, hur mycket den höjer sig, hur nära toppen man måste trycka, hur högt och hur länge de flyger, det lilla skuttet, och när i luften den lilla når spännet. */
      mage: { puls: [1.6, 1.35, 1.15], hojd: 0.9, fonster: 0.2, kast: [2.4, 3.8, 5.4], luft: [1.05, 1.3, 1.9], skutt: 0.42, bett: [0.28, 0.8], /** Så mycket längre hänger de där uppe för varje gång han har missat spännet. */ langre: 0.22 },
      laser: {
        glans: 1.1, // så ofta glänser kronan till när han är yr: rycker båda precis då räknas det dubbelt
        /** Så länge välter han runt och reser sig. */ reser: 1.7,
        /** Prickens fart, och hur fort han jagar den, första och andra gången. */ prick: 11, fart: [5.2, 6.6],
        /** Så nära stolen måste han vara för att vilja upp på den, så länge vickar han på rumpan, och så lång tid tar språnget. */ ser: 9.5, siktar: 0.95, hopp: 0.55,
        /** Så länge sitter han i stolen, och så här lite för tidigt får hon släppa. */ istolen: [0.58, 0.44], fore: 0.1,
        /** Fjädern: så fort spänns den, så länge orkar hon hålla, och efter så många missar slinter spaken av sig själv i rätt ögonblick. */ spanner: 1.1, orkar: 6.5, sjalv: 5,
        /** Karusellen, turen tillbaka över golvet, så länge är han yr, och så snart måste nästa ryck komma. */ snurrar: 1.8, glider: 0.7, yr: [4.6, 4.2], nasta: 2.2,
      },
      /** Slutet: när kronan landar på den storas huvud, när han reser sig, hur lång tid han tar till dörren, och när den går upp. */
      slut: { landar: 1.7, reser: 2.2, gar: 1.5, oppnar: 4.4, /** Lamporna tänds igen från den här tiden, en i taget. */ tander: 1.9, lampa: 0.26 },
      /** När han blir rasande mellan omgångarna: från när till när han vrålar, tiden mellan lamporna som slocknar, vinden ur gapet i m/s, när han stampar, hur länge hyllan faller, och när det är över. */
      raseri: { vral: [0.55, 1.75], lampor: 0.34, vind: 4.5, stampar: 1.95, faller: 0.85, klar: 3.6 },
    },
    /** När pärmarna och böckerna landar efter skallet, hur fort vagnen rullar, och hur länge den står kvar innan den rullar ut igen. */
    trappa: { /** När varje steg landar, i sekunder efter skallet. */ faller: { parmar: [0.7, 1.05], bocker: [0.8], overst: [0.95, 1.35] }, vagnFart: 3.2, vantar: 2.6, /** Så länge efter att dörren har börjat gå upp skuttar de in. */ in: 0.55, /** Så länge lamporna tänds efter ylet. */ tands: 3.6 },
    /** Låset i den sista dörren. Sekunder och meter per sekund. */
    las: {
      /** Den lillas fart i gången och uppför kuggstången, skuttet mellan kugghjulen, och så länge tar det att få igång maskineriet. */ fart: 4.4, klattrar: 1.9, skutt: 0.38, start: 0.7,
      /** Så länge orkar den stora hålla emot fjädern: i gången och när kugghjulen går. Sedan vilar svansen en stund. */ haller: [1.15, 0.92], trott: 0.45,
      /** Så fort far en kolv upp när hon drar och ner när fjädern vinner, och så högt måste den vara för att han ska komma under. */ upp: 0.2, ner: 0.2, oppen: 0.8,
      /** Så länge sitter han fast under en kolv, och så länge står den sista haken öppen. */ klamd: 1, hake: 1.9,
      /** Varvet för axeln som pumpar kolvarna, vid varje kugghjul och sedan efter varje hack, hur högt den lyfter dem, och hur högt en kolv måste vara för att knoppen ska gå att nå. Ett tryck räknas så här långt i förväg. */ varv: [1.55, 1.35, 1.15, 1, 0.88], lyfter: 0.62, nar: 0.38, buffert: 0.22,
      /** Regeln: sekunder mellan oronas slag, så länge varar ett ryck, och så långt efter det kastar rekylen tillbaka den lilla. */ takt: [1.1, 0.92, 0.75], ryck: 0.4, rekyl: 0.24,
      /** När han far ut: allt skallrar, han faller, han flyger, och låset stängs. */ ut: { skallrar: 0.75, faller: 0.36, flyger: 0.68, stangs: 0.9 },
    },
    /** Den stora städroboten. Meter, sekunder och meter per sekund. */
    robot: {
      /** Så lång tid efter ylet vaknar den, och så lång tid tar det att gräva sig smutsig. */ vaknar: 2, graver: 0.55,
      /** Så långt är det mellan två tassavtryck, så långt räcker jorden på tassarna, så många avtryck minns den, så långt ser den en smutsig hund, så långt bort får den vara innan den tappas och så nära måste den komma för att suga upp ett avtryck. */
      steg: 0.78, racker: 30, flest: 60, sikt: 6.5, minns: 16, under: 1,
      /** Farten i de tre rummen, hur mycket fortare det går när den som smutsar ner är långt före, hur mycket av farten som är kvar i gången, farten hem och hur fort den svänger. */ fart: [3, 3.2, 4.3], ivrig: 0.7, gangen: 0.76, hem: 2.8, vander: 4.5,
      /** Så länge stannar den och lyssnar när den lilla skäller, så länge letar den efter mer smuts innan den åker hem, och så länge tar tvätten. */ lyssnar: 2.6, /** Kommer skallet när den just har rullat av vågen backar den dit igen när det har hänt förut, så här mycket längre för varje gång, och så här fort. */ backar: [1.1, 2.2], letar: 1.6, tvatt: 1.1,
      /** Så mycket av farten är kvar efter två tvättar i samma rum. */ lugnare: 0.64,
      /** Så länge får den som har grävt springa undan, från början och efter två tvättar, och efter så många tvättar i samma rum tvättar den ingen mer. */ nad: [0.5, 2], snall: 3,
      /** För varje tvätt och varje gång den har gett upp i samma rum, högst fem: så mycket långsammare stängs grindarna, så mycket längre väntar den vid dem, och så mycket längre räcker jorden på tassarna. Den sista är för varje byte den hinner glömma: så mycket längre minns den dem och är yr. */ varje: [0.9, 0.5, 0.15, 0.3],
      /** Jalusierna, hur nära trampan man måste stå, hur fort grindarna går upp och ner, så länge trycker den på en stängd grind, så länge kan den vanka av och an innan den tar nästa avtryck, så länge struntar den i en hund som den inte kommer åt, och hur fort den knuffar skåpet. */ jalusi: 1.1, trampa: 0.95, grind: [0.3, 0.5], trycker: 2.5, vankar: 1.5, struntar: 5, knuff: 2,
      /** De som springer om varandra: så nära nosen måste man skära in, så länge snurrar den, så fort kanar den när den gör det, så länge jagar den innan den kan luras igen, så många byten tål den, så länge minns den dem, och så länge är den yr. */ nosen: 3.9, snurr: 0.85, kanar: 5, innan: 0.45, stjarnor: 6, falnar: 4.5, yr: 6,
      /** Farten när de åker på den, och hur långt i förväg datorns hund går. */ akfart: 6.2, forspang: 6.4,
    },
    /** Hur fort den på glaset vrider sig, så länge den kan dra spaken åt sidan innan den hoppar ner, dammsugarens fart, och så länge väntar ringklockan på den andra hundens tryck, i sekunder. Så lång paus måste det vara mellan trycken på glaset för att det ska betyda att hunden vill ner (nyss). */
    hyss: { vrid: 3, drar: 0.9, nyss: 0.6, damm: 1.7, klocka: 5 },
    /** Kopiatorn som byter storlek på hundarna, och kassaskåpet. Sekunder, gånger, meter och meter per sekund. */
    kopian: { tid: 11.5, stor: 1.6, liten: 0.62, efter: 0.9, racker: 5, bom: 0.35, vilar: 1.3, lossnar: 2, fart: 1.3, sjalv: 1.8, lugnare: 1.6 },
  },
  /** Kapitel 8, Öknen. Meter, sekunder, radianer och meter per sekund. */
  oken: {
    samtidigt: 0.35, // s mellan två tryck som ska komma ihop
    /** Den heta sanden: så länge går det att springa på den, hur länge den är sval där en skugga just låg, hur fort tassarna svalnar igen, hur länge skuttet tillbaka tar (plus så mycket för varje meter) och hur högt det går, hur snabbt den hoppar på tå och hur länge den pustar ut. */
    het: { tid: 1, kvar: 0.9, svalnar: 3, skutt: [0.42, 0.034], hojd: 1.3, studs: 4.4, vila: 0.3 },
    /** Solen: hur högt den står vid soluren, hur fort den far till nästa timme och hur lugnt den går till porten. Förbi `dag` är det mitt på dagen. */
    sol: { hojd: 0.7, timme: 5.8, lugnt: 0.9, dag: -88 },
    /** Visaren på det stora soluret: hur fort den stora orkar dra den, hur trög den är, och hur snart och hur fort den fjädrar tillbaka när ingen håller i. Går det saktare hinner den stora ut i skuggan själv. */
    visare: { fart: 0.38, trog: 2.8, vantar: 0.5, hem: 1.7 },
    /** Månens halvor i solporten: antal hack för den blå, hur nära snäckan man skäller, hur länge den stannar och hur lång tid det är mellan hacken ner. Den gula: hur länge den stora drar, hur länge hon orkar och hur fort den glider hem. Sist hur länge mörkret räcker. */
    mane: { hack: 4, hor: 3.4, star: 1.5, glider: 0.9, drar: 1.4, orkar: 2.4, hem: 0.9, tid: 6.8 },
    /** Stenhundarna vid pyramiden: så tätt ska båda landa, hur många gånger, hur stor plattan är, hur länge ett hopp måste vara i luften, steg mellan hoppen när datorn leder, och sekunder tills porten är nere. */
    vakt: { ihop: 0.4, slag: 3, r: 1.25, luft: 0.12, takt: 78, ner: 0.7 },
    /** Kaktussaften: hur många gånger fortare man springer, hur länge den räcker på het sand, och hur långt varje steg är när den tonar ut. Hur nära kuddens mitt den stora trampar, hur snart det finns mer saft, hur länge den flyger (vid porten och ute på fältet) och hur långt den når. */
    saft: { fart: 1.9, tid: 1.3, tonar: 0.2, kudde: 1.35, fyller: 1.1, flyger: [0.6, 0.26], racker: 13 },
    /**
     * Grottan. Facklan: sekunder från varje eldfat, hur långt den lyser när den nästan är slut och när den är ny, hur mycket längre när hon lyfter den och hur mycket fortare den brinner då. Så långt utanför skenet vågar de gå.
     * Eldfaten: hur långt de lyser, hur långt och hur länge elden slår upp när de tänds, och hur nära det sker. Slocknar den: sekunder i mörkret innan de är tillbaka och innan den tänds igen, och så mycket längre den brinner för varje gång från tredje försöket, som mest.
     * Bakom gallret faller ljuset in så här brett, när facklan är så här nära. Tag i varje hög, bett i repet, och sekunder som bron faller.
     * Fladdermössen: sekunder mellan gångerna de flyger tätt, hur tätt de måste vara, hur långt skallet når, när de vaknar, hur långt bort facklan lockar dem, hur länge en av dem flyger mot lågan och hur många sekunder den kostar.
     */
    grotta: {
      tid: [16, 16, 14, 12], ljus: [3, 9], lyft: 4, fort: 2, mod: 1.2, fat: 5.5, upp: [12, 2], tander: 2.6, mork: [1.1, 1.7], mer: 0.25, mest: 0.75,
      strimma: 2.2, vidGaller: 3.4, stopp: { efter: 0.3, star: 2, hamtas: 4.5 }, hog: 5, gnag: 3, faller: 1.1, mus: { takt: 1.7, tatt: 0.55, hor: 6.5, vaknar: 7.5, lockas: 6.5, dit: 0.9, kostar: 1.1 },
    },
    /** Kamelloppet: hur länge de reser sig, farten, hur mycket mer man kan trycka fram, vad varje slag i takt ger och hur fort det försvinner. Sekunder mellan slagen och marginalen. Medvinden: som mest, och så mycket för varje meter efter. Farten upp i ett hopp och hur länge ett snubbel varar. */
    kamel: { reser: 1.5, fart: 6.2, extra: 2.6, knuff: 0.85, avtar: 0.9, takt: 0.56, marginal: 0.17, medvind: [0.35, 0.05], hopp: 6.8, snubbel: 0.7 },
    /**
     * Ritten genom oasen: hur länge kamelen reser sig, farten, hur mycket fortare den kan gå, vad varje skall och ryck ger och hur fort det försvinner.
     * Hur långt före linan man kan säga till, var den tar sats, hoppet (längden, höjden och tiden) och hur långt varje steg är.
     */
    oasritt: { reser: 1.3, fart: 5.8, extra: 2.4, knuff: 0.9, avtar: 0.8, zon: 5, ansats: 3.4, slag: 0.1, hog: 1.75, hopp: [6.8, 2.3, 1.05], steg: 3.2 },
    /** Kameler att stå på: farten på ryggen, hur mycket man glider när den lutar, hur långt under ryggen man ändå får tag, hur länge man trycker utåt innan man kliver av, fjädringen när någon landar, och hur halsen lutar (radianer) som brygga och när den duckar. */
    rygg: { fart: 4.4, glider: 2.4, under: 0.42, av: 0.28, fjader: [130, 10], hals: 0.85, duck: 1.3 },
    /** De vilande kamelerna: hur länge de reser sig och lägger sig, hur mycket längre under den som är tung, hur länge de står efter dadlarna och efter ett skall, hur långt skallet når, hur långt från korgen man tar dadlarna, och antal skall innan den spottar. */
    vila: { reser: 1.3, lagger: 1.5, tung: 1.6, star: 3.5, skall: 6.5, hor: 4.6, korg: 2.5, spott: 4 },
    /**
     * Kamelryggarna genom den heta sanden. Meter mellan kamelerna när ingen har ropat, när nästa står intill och när den vita gör det. Hur långt den första går och hur långt varje kamel går innan den stannar och väntar.
     * Farten: när de går, när en skyndar sig till nästa, som mest, och bakåt när vännen skäller eller drar i tygeln. Sekunder som nästa står intill, steg för steg, hur mycket längre efter `missar` missar, och hur länge den sedan inte hör.
     * Så tätt ska de ropa på den vita. Farten i galoppen och hur den bromsar, sekunder de reser och lägger sig, hur mycket man dras mot sadeln i hoppet (och mer efter missar), och hur länge datorns hund hämtar andan.
     */
    ryggar: {
      langt: 6, nara: 2.3, vitan: 1.7, forst: 4.4, vidare: 7.6,
      gang: 1.9, skyndar: 3.6, fort: 3.4, stannar: 1.7, backar: 2.8, star: [2.1, 1.7, 1.35, 1.05, 1.9], mer: 2.2, missar: 5, vilar: 0.7,
      ihop: 0.7, skenar: 8, bromsar: 7, reser: 1.1, lagger: 1.1, drar: [0.7, 3.9], andas: 0.3,
    },
    /** Karavanen: farten i sin egen slinga och efter dadlarna, hur snävt den svänger (m), hur långt från dadlarna den stannar, hur länge den tuggar och innan det finns nya dadlar, och hur fort den stora går med dem. */
    karavan: { gang: 1.35, foljer: 2.7, svang: 2.6, stannar: 4.1, mumsar: 1.7, nya: 1.3, bar: 4.1, tar: 2.4 },
    /** Ormens visa: sekunder mellan tonerna i varje vers, slag i inräkningen, hur länge ormen svarar och gäspar, och marginalen. Så långt reser den sig för varje vers, så mycket gungar den högst upp, och så fort springer man uppför den. */
    orm: { takt: [1, 0.85], inrakning: 2, svar: 1.3, gasp: 1.5, marginal: 0.3, varv: 0.55, gung: 0.8, fart: 6.2 },
    /**
     * Den lösa sanden: farten i den och hur mycket långsammare det går när man har sjunkit. För den lilla och den stora: sekunder innan bara huvudet sticker upp, hur djupt det är, hur djupt den plumsar när den hoppar i, och hur långt den lilla vågar springa. I virveln sjunker man så här mycket fortare.
     * Hur nära mitten av vännens huvud man står på det, sekunder mellan bubblorna (snabbare för varje hopp ihop), hur stor bubblan måste vara, hur länge den stora drar, hur länge sanden väntar innan den rapar upp den som sitter fast (och om båda gör det), och hur långt de hoppar ihop.
     */
    los: { fart: 5.5, trog: 0.78, liten: { tid: 1.6, djup: 0.5, plums: 0.3, racker: 5.9 }, stor: { tid: 0.8, djup: 0.86, plums: 0.7, racker: 0 }, virvel: 0.65, huvud: 0.62, bubbla: [1.25, 1.1, 0.95], uppe: 0.55, drar: 0.9, rapar: 5.5, bada: 2.2, hopp: 3 },
    /**
     * Skarabén och bollen: hur långt skarabén hör, hur länge den flyger till den lilla och till blomman, hur länge hon är jättestark, hur stor hon blir och hur långt varje steg är när kraften tonar ut.
     * Farten när hon rullar bollen uppför, när den stora håller emot och glider, och när ingen gör det. Hur länge båda trycker för varje spricka. Sist raset: genom muren, ner, ut i sanden och hur länge den sjunker.
     */
    boll: { hor: 5.4, flyger: 0.4, hem: 0.9, stark: 3.6, skala: 1.3, tonar: 0.35, fart: 1.9, glider: 0.1, tillbaka: 3, spricker: 0.6, ras: [0.3, 0.6, 1, 1.4] },
    /** Solpingisen: så länge flyger bollen i varje del, och i början och slutet av duellen. Returerna i första och sista delen, sekunder före och efter som räknas som träff, så länge den stora orkar hålla kvar den, hur fort hon vrider spegeln och hur nära lampan hon måste sikta. */
    ping: { flyg: [1.25, 1.1, 0.95, 0.6], faller: 1.7, viaLampa: 1.4, rakt: 4, duell: 6, fore: 0.26, efter: 0.36, osiktat: 2, halls: 4.5, sikte: 1.05, traff: 0.13, studs: 1.5, stiger: 0.9, smalter: 0.9, svavar: 1.5 },
    /** Mumien: hur fort den går och hur länge den tittar. */
    mumie: { fart: 1.5, tittar: 2.4 },
    /** Timglaset: hur fort sanden stiger och läcker, sekunder som gonggongen håller luckan öppen, hur länge man kan stå still utan att begravas, hur nära repet den stora måste stå och hur fort glaset snurrar. */
    glas: { fyller: 1.4, lacker: 0.45, gong: 2.2, begravs: 1.3, rep: 2.4, snurr: 1.75 },
    /** Mattan: hur många gånger de drar innan den vaknar, och hur länge den skakar av sig dammet. Farten, farten upp genom toppen, extra fart efter en krok, sidledes fart, hur mycket den som lutar ensam räcker, hur långt ut från mitten den kan komma och hur brett den tar i. Framkanten är `nos` meter före mitten, vid en pelare viker den undan `viker` meter i förväg med farten `knuff`, och så långt som `hal` säger håller den sig nära mitten för att komma ut genom hålet i kammaren. Så långt fram når skallet, och så långt före ett hörn går kroken att nå. */
    matta: { drag: 4, skakar: 1.5, fart: 9.2, uppat: 13, slung: 3, sidled: 5.2, ensam: 0.35, halv: 2.4, traff: 1.35, nos: 1.7, viker: 2.7, knuff: 7, hal: [12, 1.2], skall: 15, krok: 6.5 },
    /** Tidsmaskinen på toppen, i sekunder efter att de ylade: solstrålen, den första timmen som tänds och tiden mellan dem, när taket skakar, när kabinen börjar stiga, när den är uppe och när dörren öppnas. */
    maskin: { strale: 0.7, timmar: 1.3, timme: 0.11, skalv: 2.7, stiger: 3.35, uppe: 5.3, dorr: 5.7 },
  },
  dino: {
    samtidigt: 0.35, // s mellan två tryck som ska komma ihop
    /** Långhalsarna. Kranen: hur fort huvudet följer löven och som mest, hur länge det väntar när grenen släpps, och skall innan melonen lossnar. */
    kran: { foljer: 2.4, fart: 4.2, vantar: 1.6, skall: 2, faller: 0.9 },
    /** Flocken som rusar tvärs över vägen: farten på varje stig (m/s), hur glest de springer, hur tätt de står i kö och hur nära den stora den första stannar. Så brett tar var och en, så långt från stigen går det att kliva ut i den och så fort. Så länge står den stora kvar efter ett kort tryck, så länge orkar han hålla emot på varje stig, och så fort hasar han med. Så långt hör de ett skall, och så länge lyssnar de på varje stig. */
    flock: { fart: [6, 6.8, 6.4, 7], glest: 2.3, trangs: 0.55, nos: 0.95, bred: 0.8, kliver: 1.7, stiger: 5, minst: 0.9, haller: [3.4, 3, 2.8, 2.6], hasar: [0.2, 0.5, 0.3, 0.6], hor: 6.5, fryser: [1.9, 1.6, 3, 1.5] },
    /** Halsen som gunga: sekunder för ett varv, hur fort den stannar, hur mycket det ger att luta sig ihop, och hur långt ut de måste vara. */
    gunga: { varv: 3.4, broms: 0.22, lutar: 0.37, ut: 0.72 },
    /**
     * Stenpusslet: sidan på en ruta, stenens radie, hur långt in från kanten rad 0 ligger, farten (från och till) och hur fort den ökar, och hur länge den stora trycker innan stenen släpper.
     * Ute i vattnet: hur långt från kanten den första stenen lägger sig, avståndet mellan dem, tiden för ett skutt och höjden på stenens mitt där. Pelarens höjd, så länge den står kvar när den lilla går, och hur nära plattan, veven och snöret hon måste stå.
     * Stenen sitter fast tills den lilla skäller. Skallet får komma `minns` sekunder innan den stora lutar sig mot den, och datorns stora hund väntar `lutar` sekunder innan den gör det.
     * Datorns hund väntar `vantar` sekunder innan den gör något som spelaren inte har börjat med. `ledtrad`: sekunder utan framsteg innan stenen vickar, och innan det syns åt vilket håll.
     */
    // Rovödlorna: burens radie, hur nära stammen man måste stå, hur fort de springer, hur länge de nosar under varje bur och lyssnar före den andra, och hur fort en hund får gå utan att höras. `ropet` är m/s genom stammen, `hoppar` när var och en når brädan.
    rov: { r: 1.55, nar: 1.6, fart: 8.5, nosar: [1.7, 1.35, 2.4], lyssnar: 0.7, tyst: 1.4, ropet: 14, hissar: 0.7, faller: 0.28, vantar: 3, hoppar: [2.7, 2.1, 1.3] },
    // Svamparna över gyttjan: hattens radie för den lilla och den stora (före och efter ön), s som en svamp bär sin hund när nästa är framme (före och efter ön), hur djupt den sjunker medan luften går ur, och s tills den är uppblåst.
    // `fel`: s innan luften har gått ur under fel hund. `tom`: s som den är borta. `varv`: s för ett varv åt sidorna. `drar`: hjälpen in mot mitten i luften (m/s) och hur mycket mer den som ramlar ofta får. `mjuk`: s som hatten håller kvar den som landar, på samma sätt. `missar`: så många gånger tills hjälpen är som störst. `andas`: s som datorns hund står still på varje.
    svamp: { r: [[1, 1.2], [0.86, 1.06]], haller: [3.2, 2.2], sjunk: 0.42, blaser: 0.28, fel: 0.4, tom: 1.2, varv: 3.6, drar: [0.9, 4], mjuk: [0.24, 0.42], missar: 5, andas: 0.22, laddar: 0.55, pressas: 0.55, flyger: 1.25, hojd: 5 },
    // Krokodilfloden: hur nära gapet den lilla måste vara, sekunder det hålls stängt, och sekunder de bär den stora och är under vattnet. Vågen genom den andra raden: sekunder för ett varv, hur långt ut i sidled de gungar och hur långt efter varje krokodil är den före. `skal`: hur mycket ryggen hjälper en in mot mitten (m/s).
    krok: { nar: 3.6, stangt: 3.6, sjunker: 1.7, dyker: 1.4, varv: 5, vag: [1.35, 1.1], skal: 0.8 },
    // Pansarödlan: klubbans radie, vinkeln den vilar i, och för varje slag hur länge den laddar och hur fort den far (radianer per sekund). `over` är hur högt man måste hoppa och `kvar` hur länge stenen ligger i skålen när ingen håller i den.
    klubba: { r: 0.8, langd: 5.4, vilar: 0.8, halvt: 2.2, laddar: [1, 0.8, 0.65], fart: [5.6, 5.8, 6.6], retar: 3.4, nar: 1.6, over: 0.42, nara: 0.12, kvar: 0.55, vantar: 3, puttar: 3.4, tillbaka: 2.2, upp: 0.1, flyger: 0.55, kommer: 0.8 },
    sten: { ruta: 2.3, r: 1, fram: 2.5, fart: [2.6, 7.2], okar: 9, trycker: 0.26, kast: 2.6, mellan: 2.7, skutt: 0.5, nere: -0.86, stolpe: 1.15, kvar: 0.35, platta: 0.95, nar: 1.25, hem: 0.9, pekar: 2.8, vantar: 4.5, lutar: 2.5, minns: 0.5, ledtrad: [45, 62] },
    /** Ritten: farten till fots och i galopp, hur långt åt sidan man kan styra, hur långt och hur fort trehorningen stångar, stenen som rullar, stocken som läggs, hur länge stockarna flyger och när de går att fånga. */
    ritt: { fart: 6, galopp: 8.8, sida: 2, stang: [0.55, 11.5], rullar: 1.3, lagger: 0.8, flyger: [1.7, 2.1, 2.1], fangas: 0.74, marginal: 0.3, tatt: 0.95, fonster: [1.2, 8], snubbel: 0.75 },
    /** Ägget: farten med bladet, hur långt isär de får vara, hur mycket ägget rullar när någon ligger efter, hur mycket det bromsas, vad ett skall gör och vad tjuvarna drar med. Så länge är det yrt när det har trillat, och så länge kläcks det. */
    agg: { fart: 0.62, isar: [2.3, 3.5], rullar: 1.5, broms: 1.5, hem: 1.1, skall: 0.55, tjuv: 0.95, yrt: 1.5, hopp: 0.5, tjuvtid: 1, klacks: 4.2 },
    /** Chilin: hur länge den bränner, hur mycket fortare den lilla springer, hur långt elden når, hur länge riset brinner, hur långt gejsern når och hur länge busken böjs tillbaka. Den tonar ut i tre steg. */
    chili: { tid: 6.5, fart: 1.45, eld: 5.2, brinner: 0.9, gejser: 2.3, bojs: 0.6, tonar: 0.5, mer: 1.6 },
    /** Lianerna: tyngdkraften, hur fort de stannar, vad det ger att luta sig i takt, hur långt de når som mest (rad), hur nära knoppen man får tag, och hur långt fel man får landa. Trapetsen: hur nära den stora fångar, och hur länge den lilla flyger. */
    /** Flygödlorna: farten i varje del (m/s), i sidled och hur trögt, hur nära mitten och hur långt ut de kommer, och hur smal porten är. Så lång är lianen och så långt isär måste de vara för att den ska vara spänd. Hur högt de flyger och hur högt man sitter. Så långt före pelaren går det att släppa, så långt efter den väntar de på kastet, så att den inte skymmer, så nära i tid ska man fånga änden, och så länge och fort svänger de tillbaka när lianen fastnar. Så långt framför stenen svävar de, och så länge och långt bak drar varje ryck. */
    odla: { fart: [6.2, 7, 7.8, 7.8], sida: 7, trog: 5, mitt: 1.5, ute: 8.5, port: 3, lian: 11, spand: 5, hojd: 4.6, rygg: 0.56, slapp: 10, efter: 11, fanga: 0.26, fastnar: 1, tillbaka: 9, framfor: 6.4, rycker: 0.9, back: 1.3 },
    lian: { g: 14, broms: 0.1, takt: 0.95, mest: 0.95, tag: 1.7, landar: 1.3, tillbaka: 0.75, fangar: 0.85, flyger: 0.55, tom: 0.62 },
    /** Tyrannosaurien: vila mellan stampen, tiden för ett stamp, hur fort ringen går och hur bred den är, hur länge den lyfter efter ett skall, och hur länge den stora drar. `faller` är när porten börjar falla efter att repet har släppt och hur lång tid det tar, `ser` när den märker att benet är borta och `flyr` när porten ligger och hundarna springer. */
    rex: { vilar: 1.5, stamp: 0.9, ring: 8.5, bred: 0.55, lyft: 2.7, drar: 1.15, yr: 0.85, takt: 0.75, marginal: 0.27, faller: [0.25, 1.05], ser: 0.75, flyr: 1.35 },
    /**
     * Jakten: farten i början och på slutet, hur länge de rycker till och hur lång tid de har på sig förbi tyrannosaurien, hur långt åt sidan man kan styra (`sida` utåt och `inat` in mot tyrannosaurien), och hoppets höjd och tid. `over` är stocken: hur hög den är, hur långt före den det går uppför, mellan vilka avstånd de måste ha hoppat, och hur långt före en stam den måste vara på väg upp (`under`), så att ingen springer in i den. Träden börjar luta så här långt före dem och slår i när de är så nära. Jättens stam hejdar sig vid `vantar` tills de är under.
     * Fönstren är meter före trädet: när den stora får tag i lianen (räknat från knoppen) och när fåglarna hör skallet. `avst` är hur långt bakom tyrannosaurien är.
     * `tarIn` är hur mycket närmare den är på slutet. `gap` är huggen, i meter före det slår ihop: när den siktar och när vännen kan locka på den, när den hund som datorn spelar kastar sig undan själv (`duckar`), sekunderna det tar för huvudet att vända sig, hur långt fram den kastar sig och hur nära den som mest kommer, så att käkarna aldrig skär i hunden.
     * `kast` är stocken som den slänger: när den släpper den, när den slår i, och hur långt den rullar för varje meter de springer. `glod` är hur långt utåt eller inåt de måste vara från mitten av spåret för att gå fria, och hur långt före pilarna syns.
     * `snubbel` är det som saktar in den: hur många sekunder den vacklar av varje sak, hur mycket längre bak den hamnar, hur stor del av farten den tappar och hur fort den sedan tar igen det. Stammen i lianen släpps `slapp` meter bakom hundarna och slår ner på `slar` sekunder. Före nästa hugg är den alltid ikapp igen.
     * En miss betyder uppäten, och hela jakten börjar om. Varje miss vid ett träd gör det `latt` lättare, och `vidare` av de andra missarna räknas också. Efter `sjalv` går det av sig självt. `sluk` är när den nyper tag i den ena och den andra (`tar`, eller `hugg` när gapet redan är framme), hur långt efter det den kastar upp hunden och fångar den i gapet (`kast`), hur nära den är då, och sedan tiderna när båda är i munnen, den har tuggat klart, gapet täcker bilden, allt är tillbaka från början och de spottas ut.
     * På slutet stannar de så länge, och den stora kastar tillbaka benet: när hon släpper det och när det är fångat.
     */
    jakt: { fart: [7.8, 10.6], tarIn: 1.1, gap: { siktar: 14, lockas: 12.4, slag: 6.2, duckar: 2.6, vander: 0.34, fram: 1.1, minst: 5.8 }, kast: { fran: 17, slar: 9.5, rullar: 0.4 }, glod: { ut: 0.8, inat: 0.35, syns: 17 }, rycker: 0.25, reser: 3.1, ryter: [0.3, 1.25], vander: [0.95, 2.1], sida: 1.9, inat: 0.8, hopp: [1.95, 0.88], over: { topp: 1.02, bred: 1.15, nara: 2.4, sist: [2.4, 1.6], under: 1.95 }, faller: [21, 5.6], vantar: 0.62, tag: [3.6, 3], knopp: 9, horn: [2.6, 13], lyfter: 0.4, avst: 6.8, snubbel: { stock: 0.3, lian: 1.5, faglar: 1.1, kast: 1.2, gap: 1.2, bort: 4.8, ramlar: 2.1, ramlarBort: 5.4, bromsar: 0.75, ikapp: 1.5, slapp: 1.2, slar: 0.22 }, latt: 0.24, vidare: 0.5, sjalv: 4, dyker: 1.15, stannar: 4.6, kastar: [1.7, 2.3], sluk: { hugg: 0.14, tar: [0.5, 1.45], kast: [0.22, 0.8], nara: 4.4, svalj: 2.25, tugg: 2.9, gap: 3.35, svart: 3.7, spott: 4.05, klar: 4.9 } },
    /**
     * Lavaforsen. Flottens radie när den är kall och när den nästan spricker, hur högt den ligger, och farten i början och på slutet (m/s). `sida` är hur fort den svänger när båda lutar sig, `ensam` vad en ensam orkar och `trog` hur fort den svarar.
     * Hundarna: hur fort de går på stenen, hur nära kanten och varandra de kommer, hoppets höjd och tid, och studsen när de bränner sig.
     * Värmen går från 0 till 1, och då spricker den: vad den börjar på, vad den ökar med i sekunden, vad en krock, en våg och en klump som ligger kvar ger, och vad vattnet tar bort.
     * Pelarnas radie, luften som behövs förbi dem och hur långt före det syns vart man ska. `over` är hur högt man måste hoppa över vågen och `sent` hur sent. Klumpen: varningen, hur nära den stora måste vara och när den slocknar av sig själv. `hor` är hur långt från kannan skallet når.
     * Varje gång stenen spricker blir det `latt` lättare och varje annan miss `lattare`. Efter `sjalv` gånger spricker den inte mer.
     */
    fors: {
      r: [3.3, 2.2], topp: 0.12, fart: [5, 6.6], sida: 4.6, ensam: 0.3, trog: 2.6, gar: 5.2, kant: 0.5, isar: 0.95, hopp: [1.3, 0.66], bran: [1.9, 0.85], kast: [0.95, 3.4],
      borjar: 0.1, varmer: 0.024, krock: 0.3, vag: 0.13, brinner: 0.085, kyler: 0.75, pelare: 1.15, fritt: 0.25, syns: 26, studs: 1.6,
      over: 0.28, sent: 0.1, varnar: 1.15, nar: 1.9, slocknar: 5.5, hor: 13, lossnar: 1.1, kastas: 1.9, latt: 0.2, lattare: 0.015, sjalv: 4,
    },
    /** Hoppbönorna: hur länge de räcker, hur högt den lilla och den stora hoppar, och lavan som stiger efter dem: så långt under dem är den som närmast. */
    bonor: { tid: 4.2, hopp: [2.75, 2.2], tonar: 0.5, lava: 2.7, stiger: 1.5, jamnt: 0.36 },
    /** Helikoptern: sekunder för varje gång lianen spänns, hur mycket längre den hålls spänd efter varje skall i otakt, hur spänd den måste vara, hur långt startsnöret dras ut och när gnistan tänder. Färden upp och hatten som kastas.
     * Lavan stiger hela tiden: så många sekunder tar det tills den är framme, och så mycket längre för varje gång den har hunnit dit. Vid `over` når den kanten, och till `sjunker` backar den efter ett svall. Den börjar när båda är så nära. `fritt` är den fria marken när den når kanten, när den är framme och när de väntar på att hoppa på: halva bredden och halva djupet.
     */
    heli: { spanns: [1.5, 1.3, 1.15, 1], haller: 0.25, spand: 0.72, snore: 1.05, gnista: [0.78, 1.25], hostar: 1.2, lyfter: 3.6, hatt: 1.3,
      stiger: 34, langre: 0.3, over: 0.1, sjunker: 0.4, borjar: 6.6, fritt: [[7.6, 11.4], [4.7, 4.7], [3.3, 4]] },
  },
  yta: { bredd: 20, djup: 12 }, // m
  spak: { radie: 56, dodzon: 0.14 }, // radie i css-pixlar
  /** Spelet på en pekskärm: smalare sida än så här räknas som telefon och annars som surfplatta, så långt dras spaken för full fart på en telefon och en surfplatta, och så många bildpunkter på höjden ska bilden minst ha på en telefon när det går trögt. De två första i css-pixlar. */
  telefonspel: {
    bredd: 500, radie: [44, 62], minst: 430,
    // Så mycket närmare är bilden på en telefon (`narbild.ts`), luften runt hundarna i bild, hur mycket högre upp mitten ligger, och hur fort den går närmare och längre bort.
    nara: 1.3, kant: 0.17, ovan: 0.14, under: 0.19, upp: 0.04, in: 0.9, ut: 2.2, vantar: 1.6,
    horn: [[0.62, 1.2], [0.66, 0.9]], // så långt in och upp når spaken och knapparna, i halva bilder
  },
  /** Hundens skall ur telefonen: hur starkt det ljusa i det är, hur högt topparna får gå innan de trycks ihop, och minsta tiden mellan två, i sekunder. */
  telefonskall: { styrka: 0.28, topp: 1.6, mellan: 0.12 },
  skarm: {
    slackEfter: 600, // s utan att någon rör något innan spelskärmen får släckas
    knappTid: 3.5, // s som bakåtknappen syns när någon rör skärmen under spelet
  },
  nat: {
    badaTid: 1.3, // s som de gröna skyltarna syns innan spelet börjar av sig självt, när båda hundarna har en telefon
    nyssMed: 1.8, // s som rutan med QR-koden är grön när någon har hoppat in mitt i spelet
    visaKodEfter: 8, // s utan någon som spelar innan QR-koden i spelet blir stor
    sandHz: 30,
    stannaEfter: 0.5, // s utan paket: hunden stannar
    pausaEfter: 1.5, // s utan paket: spelet pausar
    slappValjare: 6, // s utan paket: den som inte valt hund släpper sin plats
    pulsMs: 200, // spelskärmens livstecken till telefonen
    klientTystMs: 2000, // telefonen ansluter på nytt efter så här lång tystnad
    byggerMs: 30000, // så länge väntar den i stället medan spelskärmen bygger ett kapitel
    hogstMellan: 0.4, // s: står spelskärmen still längre än så räknas inte resten som tystnad
    reservEfterMs: 8000, // PeerJS får så här lång tid innan Trystero provas
    radEfterMs: 15000, // därefter visas råd om wifi
    nyttForsokMs: 25000, // allt börjar om
  },
};
