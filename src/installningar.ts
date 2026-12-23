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
  /** Månen, kapitel 7. Sekunder, meter och meter per sekund. */
  rymd: {
    tyngd: { hojd: 2, tid: 2.3 }, // hoppen räknat i vanliga hopp
    /** Håller man hopp inne simmar hunden: så länge, så lätt blir den och från vilken fart uppåt det börjar. */
    sim: { tid: 0.7, latt: 0.3, fran: 2 },
    /** Blåset ur månvarelsernas hål: hur länge det fångar den som står där, och hur fort det bär uppåt. Så kort att den som skäller inte själv hinner dit. */
    blas: { tid: 0.5, fart: 7.5 },
    /** Bron av skall: hur länge Kåda flyger och hur högt. */
    bro: { tid: 1.9, hojd: 1.9 },
    /** Den som missar singlar ner, landar mjukt och bärs upp igen av en virvel av stoft. */
    fall: { fran: -0.7, ner: 0.95, vila: 0.15, upp: 1, djup: 3.6 },
    /** Skallet som syns: ringens fart, hur länge den lever, hur stor den är och hur mycket snett man får sikta. */
    ring: { fart: 12, tid: 2.6, bort: 0.45, r: 0.45, sikta: 0.62, hojd: 0.85 },
    /** Stenarna som svävar: hur långt efter Kåda de hänger, hur fort han drar dem och hur nära sin plats de glider dit själva. */
    sten: { band: 2, fart: 4.6, suger: 2.4, slapper: 5.2 },
    /** Svansen av stjärnstoff: avståndet mellan hundarna, det lilla hoppet när bara en hoppar och hur fort de flyger ihop. */
    svans: { isar: 1.2, ensam: 0.8, ensamHojd: 0.9, fart: 7.6, minst: 1.5 },
    /** Planeten: radien, farten på den, hoppen och resan mellan pusslen. */
    planet: { r: 3.2, fart: 4.9, hopp: 1.35, hoppTid: 0.8, resa: 2.8, tapp: 0.8, lyft: 1.65, stig: 0.55, vrid: 1.5, visar: 2.1, langt: 15, lockas: 3 },
    /** Tefatet: storleken, hur högt det svävar, knuffen av varje skall och hur fort det glider hem när ingen håller i. */
    tefat: { r: 1.7, topp: 0.35, hojd: 0.45, knuff: 4.2, max: 7.5, broms: 0.9, hem: 3, hemfart: 3.4, sida: 3.4, bred: 3.6 },
    /** Stenarna som lyser: hur länge nästa väntar på vännen, hur fort de stiger och sjunker och hur länge datorns hund är i luften. */
    ljussten: { kvar: 1.5, stiger: 0.5, sjunker: 1.2, luft: 0.97 },
    /** Stjärnan: storleken, hur fort den vänder sig bort, resan under den och pendeln. */
    stjarna: { r: 2.2, vander: 2.6, vaknar: 2.2, stiger: 2.2, fart: 5.4, rep: 4.6, sving: 1.55, driv: 2.3, ensam: 0.075, trog: 0.3, max: 1.05, tar: 1.75, satter: 1.5 },
    /** Doften av hemma: tystnaden efter ylet, hur länge tassen ligger kvar, sakernas väg ur kassen och hur starkt musiken hörs då. */
    doft: { tyst: 3.2, trost: 2.7, ur: 1.3, lagg: 0.55, tystMusik: 0.05 },
    hyss: { ost: 2, dyker: 2, boll: 3.4 },
  },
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
