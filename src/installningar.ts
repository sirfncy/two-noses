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
    avslojar: 4, // s som dolda saker syns efter ett skall
    knuffFart: 2.4, // m/s
    rullFart: 3, // m/s, stenar som rullar åt alla håll
    blommaRubbas: 1.5, // m som den som håller kan flytta blommorna i sidled
    rankan: [0.15, 0.2], // s innan den första blomman på en ranka öppnas, och sedan mellan varje
  },
  samtidigt: 1, // s, värld 1–5
  bubbla: { spricker: 4, nudda: 1.7 }, // s och m
  isarMax: 22, // m mellan hundarna
  /** satsTid är hur länge den tar sats, kastTid hur länge den skakar innan hundarna flyger av. */
  humla: { fart: 5, sidled: 5.5, hojdled: 4.5, hjalpEfter: 8, satsTid: 0.95, kastTid: 0.7 },
  slut: { rakna: [0.6, 2.8], matare: 3.3, klar: 8.6 }, // s på slutskärmen: godiset räknas, sedan kommer mätaren fram, och när den är full börjar nästa kapitel
  benEfter: [30, 60, 90], // godis som ger ett, två och tre ben på slutskärmen
  batTid: 6.5, // s som båten tar på sig över vattnet
  grodhopp: 0.6, // s mellan grodans hopp när någon har skällt på den
  /** Gungbrädan: sekunder för att slå över, och hur högt den kastar. */
  vipp: { tid: 0.2, kast: 4.6 },
  /** Maskinerna för två: meter per sekund, radianer per sekund och sekunder. */
  maskin: { fart: 5.2, medPlog: 3.9, medLast: 2.2, vrid: 2.3, sving: 1.25, plog: 0.45, skopa: 0.75, arm: 0.6, dra: 1.7, byt: 0.85, vatten: 7, dike: 3.2, parkera: 5.4 },
  /** Jättepumpan: farten när ingen, en eller båda springer, och hur fort den går i sidled när båda styr åt samma håll. */
  rull: { fart: [3, 4.6, 6.6], /** m/s åt sidan när båda styr åt samma håll, och hur stor del av det en ensam klarar. */ sidled: 6, ensam: 0.28, /** Så nära ett ben måste den rulla för att få med det. */ tar: 3, hjalpEfter: 6, undan: 2.9, /** Farten som grävmaskinens slag ger, och hur många sekunder den varar. */ small: 5, smallTid: 1.8 },
  /** Fåren: farten när de springer och går, så länge ett skall skrämmer dem, hur snart de går tillbaka och hur nära grinden de följer efter varandra. */
  vall: { fart: 5, ga: 1.6, radd: 1.35, lugn: 3.2, sjalv: 3.4, vrid: 9, r: 0.6, skygg: 1.1, hopp: 0.85, hojd: 0.26, mellan: 0.46, grind: 0.35, vantar: 0.9 },
  /** Jättesnigeln: sekunder för att krypa in i skalet, hur länge den stannar där när ingen är nära, och för att titta ut igen. Så nära skalet räknas som nära, och så lång tid tar det för skalet att sjunka ner. */
  snigel: { in: 0.8, inne: 6, ut: 1.5, nara: 1.4, sjunker: 1.15 },
  vaxtTid: 2.5, // s vatten per morot
  /** Lysande bokskogen, kapitel 3. Sekunder, meter och meter per sekund. */
  skog: {
    vaken: 4, // s som svamparna är vakna efter ett skall
    ljusfart: 30, // m/s som ljuset rinner i trådarna från klocksvampen
    res: 0.28, // s för en svamp att resa sig
    sjunk: 0.5, // s för den att sjunka hela vägen
    steg: [[1.2, 0.86], [0.6, 0.7]], // s kvar, och hur högt den står då: den sjunker i tre steg
    ljus: 5, // m runt hunden med svampar i pälsen, där stigen är vaken
    ljusKvar: 1.3, // s som den är vaken efter att ljuset har gått vidare
    /** Bärnstensstammarna: farten uppför, hoppet upp och ner, och så länge hunden drar i kådproppen. */
    klattra: { fart: 3, hopp: 0.42, glid: 8, drar: 0.75, tryck: 0.4 },
    /** Kådan: så länge den rinner nerför stammen, hur fort den når över och hur snart den bär. */
    kada: { ner: 1, fart: 4.6, stelnar: 0.6 },
    fall: 4.5, // s som vattenfallet lyser efter ett skall
    /** Eldflugorna: så nära märker de en hund som rör sig, så fort följer de, så snart tröttnar de på en som står still och så länge väntar de i en lykta. */
    svarm: { nara: 4.2, fart: 6.4, hem: 2.4, trottnar: 2.5, vila: 0.9, lykta: 4, dras: 3.4 },
    port: 1.8, // s för en port att öppna sig, och för ormbunken att rulla ut sig
    paraply: 2, // så många gånger måste båda studsa ihop
    /** Ugglan: hur stor del av farten hundarna smyger i, så länge båda får röra sig innan hon tittar upp, och så länge hon tittar. */
    uggla: { smyger: 0.44, ror: 0.8, retad: 0.6, lugnar: 0.9, tittar: 2.8, backar: 3.2, vaknar: 5, gunga: 1.3 },
  },
  /** Vattenskålen: så nära skålens fot måste hunden gå, i meter. Då dricker den av sig själv, så här länge och med så många klunkar. Den dricker igen först när den har varit så här långt därifrån. */
  skal: { nara: 0.5, tid: 0.5, klunkar: 3, igen: 4 },
  /** Sekunder utan framsteg. Tassarna som visar vägen syns bara en kort stund åt gången. */
  hjalp: { sparEfter: 45, sparTid: 6, sparPaus: 24, bildEfter: 90 },
  /** Var bilden börjar blekna och var allt är borta, i meter från kameran. Det som inte syns ritas inte. */
  dimma: { nara: 21, langt: 50, flygMer: 34 },
  /** Handlingsknappen vid en jordhög och i en lerpöl. */
  handling: {
    tag: 3, // så många tag tar det att gräva upp en hög, tillsammans
    morotTag: 6, // och så många för den stora moroten
    proppTag: 4, // så många tag har var och en på jordhögen som stänger kanalen
    gravTid: 0.4, // s som hunden står still för varje tag
    rullTid: 1.7, // s som hunden rullar runt i leran
    fyndTid: 0.55, // s som fyndet flyger upp innan det går att ta
  },
  skallPaus: 0.8, // s mellan två användningar av förmågan
  /** Den datorstyrda medspelaren. Meter och sekunder. */
  kompis: {
    foljFran: 3.2,
    stannaVid: 2,
    gorPlats: 1.1,
    harmaHopp: 0.25,
    harmaFormaga: 0.5,
    gravNara: 4, // m, så nära vännens jordhög den hjälper till
    gravLangst: 12, // m, längre än så springer den inte för att gräva
    gravPaus: 0.9,
    hyssEfter: 5,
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
  },
  /** Kontoret, kapitel 8. Meter, sekunder och meter per sekund om inget annat står. */
  kontor: {
    /** Svängdörren: radianer per sekund när båda går, och hur mycket den ger efter för en ensam. */
    dorr: { fart: 1.55, ger: 0.14 },
    /** Kontorsstolarna: sitsens höjd, hur mycket fortare än hunden de far iväg, hur de studsar och bromsar, farten med någon på, och hur mycket den som sitter kan snurra och styra. */
    stol: { sits: 0.95, stot: 1.25, studs: 0.82, broms: 1.5, last: 4.8, snurr: 9, styr: 0.9, /** Så mycket de rullar inåt från väggarna, i m/s². */ kant: 3 },
    /** Så lång tid tar det för hålslagaren att rulla fram till nästa papper. */
    halslag: { rulla: 0.85 },
    /** Så länge en lampa är vaken efter ett skall, och hur lång tid den tar på sig att sträcka på sig när vägen öppnas. */
    lampa: { vaken: 2.6, stracker: 1.1 },
    /** Så lång tid tar det att fylla bubblan och att sväva över. */
    bubbla: { fyll: 0.9, fard: 2.3 },
    /** Så lång tid tar det för pappret att matas ut och dras in, och så länge väntar det först. */
    papper: { ut: 1.7, in: 1.7, vantar: 0.45 },
    /** Hur hårt fläkten blåser, hur fort den stora drar sig fram längs sladden, och hur länge den snurrar efteråt. */
    flakt: { vind: 9, drar: 2.6, stannar: 1.8, /** När foten börjar rulla åt sidan och när den står still, i sekunder efter att den stängdes av. */ rullar: [0.5, 2.3] },
    /** Så länge båda drar innan knuten går upp, och hur fort ballongerna flyger framåt och åt sidan. */
    ballong: { knyter: 0.7, fart: 2.7, sida: 3.4 },
    /** Så långt lutar papperskorgen när bara en knuffar. 1 är över. */
    gomt: { ensam: 0.34 },
    /** Hela resan, och hur mycket av den som går åt till att stänga och öppna dörrarna. */
    /** Hissen: när dörrarna har stängts, när den är uppe vid utsikten, när den åker sista biten upp till våningen, och när varje plats i landskapet tänds. */
    hiss: { tid: 22, stanger: 1.1, utsikt: 15, dockar: [17.4, 20.8], plingar: [3, 5.6, 7.8, 9.8, 11.8, 13.6, 15.4] },
    /** Dominon: sekunder mellan brickorna, hur länge var och en faller, hur länge brädan faller, och hur mycket den första lutar när bara en knuffar. */
    domino: { mellan: 0.2, faller: 0.42, bradan: 0.75, ensam: 0.36 },
    /** Handtaget: så många gånger ska de hoppa ihop på det. */
    handtag: { ganger: 3 },
    /** När pärmarna och böckerna landar efter skallet, hur fort vagnen rullar, och hur länge den står kvar innan den rullar ut igen. */
    trappa: { /** När varje steg landar, i sekunder efter skallet. */ faller: { parmar: [0.7, 1.05], bocker: [0.8], overst: [0.95, 1.35] }, vagnFart: 3.6, vantar: 2.6, /** Så länge lamporna tänds efter ylet. */ tands: 3.6 },
    /** Hur fort man vrider sig på kopiatorn, och hur fort robotdammsugaren kör. */
    hyss: { vrid: 3, damm: 1.7 },
  },
  yta: { bredd: 20, djup: 12 }, // m
  spak: { radie: 56, dodzon: 0.14 }, // radie i css-pixlar
  nat: {
    visaKodEfter: 8, // s utan någon som spelar innan QR-koden visas i spelet
    hinnaTillbaka: 12, // s efter en omladdning som en telefon har på sig att hitta tillbaka själv
    sandHz: 30,
    stannaEfter: 0.5, // s utan paket: hunden stannar
    pausaEfter: 1.5, // s utan paket: spelet pausar
    slappValjare: 6, // s utan paket: den som inte valt hund släpper sin plats
    pulsMs: 200, // spelskärmens livstecken till telefonen
    klientTystMs: 2000, // telefonen ansluter på nytt efter så här lång tystnad
    reservEfterMs: 8000, // PeerJS får så här lång tid innan Trystero provas
    radEfterMs: 15000, // därefter visas råd om wifi
    nyttForsokMs: 25000, // allt börjar om
  },
};
