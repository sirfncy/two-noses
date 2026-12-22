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
  /** Godisfabriken: meter, sekunder och meter per sekund. */
  fabrik: {
    /** Banden går fortare mot en hund än den springer. `vand` är hur lång tid det tar för dem att byta håll, och `tid` hur länge ett skall i tratten räcker. */
    band: { mot: 8.4, med: 3.6, vand: 0.7, tid: 6.5, rutsch: 6 },
    /** Skumgodiset under banden: så djupt sjunker hunden, och så högt studsar den på väg tillbaka. */
    skum: { sjunk: 0.2, tid: 0.95, hojd: 2.7, varv: 1 },
    /** Löpbandet: hur mycket korgen stiger för varje meter hunden springer, och hur fort den sjunker när den stannar. */
    lopband: { upp: 0.13, ner: 0.7 },
    skopor: { upp: 2.4, ner: 1.5, avst: 2.3, tid: 9 },
    /** Gripklon: farten åt sidan, ner och upp, hur nära vännen den tar tag, hur högt den hänger över kulans golv, och kulans fart på skenan. */
    klo: { fart: 7.5, ner: 9, upp: 5.5, tar: 2.6, tak: 5.4, skena: 6.5, hang: 1.95 },
    /** Pressen: hur många formar i sekunden bordet snurrar förbi, och hur lång tid figuren är i luften. */
    press: { varv: 1.15, flyger: 0.8 },
    /** Spritsen: sekunder för att fylla en klick, munstyckets fart till nästa och sekunder för hissen upp. */
    sprits: { klick: 1.15, flytt: 7, hiss: 2.6 },
    /** Kexet: hoppet när någon bara skäller på det, och farten när vännen håller fast det samtidigt. */
    kex: { skutt: 3.2, skjut: 17 },
    flotte: { hojd: 1.5, sista: 5 },
    /** Lakritssnodden: halva bredden mellan stolparna, så långt den går att dra och hur många sekunder det tar, hur spänd den måste vara för att räcka över, och hur fort mattan rullas ut. */
    snodd: { bredd: 1.5, drag: 2.7, tid: 1.25, racker: 0.6, matta: 1.5 },
    deg: { skall: 0.26, sjunker: 0.18, stiger: 2.4 },
    /** Degmaskinen: hur länge degen sitter kvar på stolpen, hur länge man håller för att den ska stelna, och hur ofta den hickar. */
    maskin: { kladd: 5.5, haller: 1.2, hicka: 4.4, flyger: 1.45, traff: 1.15, vit: 2.6, mullrar: 2, rapar: 3, regn: 2.9 },
  },
  /** Jättesnigeln: sekunder för att krypa in i skalet, hur länge den stannar där när ingen är nära, och för att titta ut igen. Så nära skalet räknas som nära, och så lång tid tar det för skalet att sjunka ner. */
  snigel: { in: 0.8, inne: 6, ut: 1.5, nara: 1.4, sjunker: 1.15 },
  vaxtTid: 2.5, // s vatten per morot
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
