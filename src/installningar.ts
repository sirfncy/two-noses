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
  /** spricker och hamtar är sekunder, nudda och hojd meter. Den som har hamnat på fel sida om något hämtas till vännen efter hamtar, i en båge så här högt. */
  bubbla: { spricker: 4, nudda: 1.7, hamtar: 3, hojd: 4.4 },
  isarMax: 22, // m mellan hundarna
  /** satsTid är hur länge den tar sats, kastTid hur länge den skakar innan hundarna flyger av. */
  humla: { fart: 5, sidled: 5.5, hojdled: 4.5, hjalpEfter: 8, satsTid: 0.95, kastTid: 0.7 },
  slut: { rakna: [0.6, 2.8], matare: 3.3, klar: 8.6 }, // s på slutskärmen: godiset räknas, sedan kommer mätaren fram, och när den är full börjar nästa kapitel
  benEfter: [30, 60, 90], // ben som ger ett, två och tre guldben på slutskärmen
  guldben: 5, // så många ben är ett av de stora guldbenen värt
  fullt: 100, // fler ben än så ger inget kapitel, hur mycket man än hittar
  tillbaka: { upp: 0.6, ner: 0.75, paus: 2 }, // s som hundarna svävar upp i var sin bubbla och ner vid skålen, och så länge efteråt som knappen vilar
  /** Båten: s över vattnet, m/s i sidled, så många m åt sidan den får gå, och hur mycket den svänger när bara en av hundarna lutar sig. */
  bat: { tid: 9, fart: 4.4, bredd: 4.2, ensam: 0.35, luta: 0.15 },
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
    band: { mot: 8.4, med: 3.6, vand: 0.7, tid: 6.5, rutsch: 6, /** Så stor del av bandets fart framåt som blir kvar för den som springer mot pilarna. */ trots: 0.4 },
    /** Skumgodiset under banden: så djupt sjunker hunden, och så högt studsar den på väg tillbaka. */
    skum: { sjunk: 0.2, tid: 0.95, hojd: 2.7, varv: 1 },
    /** Löpbandet: hur mycket korgen stiger för varje meter hunden springer, och hur fort den sjunker när den stannar. */
    lopband: { upp: 0.13, ner: 0.7 },
    skopor: { upp: 2.4, ner: 1.5, avst: 2.3, tid: 9 },
    /** Gripklon: farten åt sidan, ner och upp, hur nära vännen den tar tag, hur högt den hänger över kulans golv, och kulans fart på skenan. */
    klo: { fart: 7.5, ner: 9, upp: 5.5, tar: 2.6, tak: 5.4, skena: 6.5, hang: 1.95 },
    /** Pressen: hur många formar i sekunden bordet snurrar förbi, och hur lång tid figuren är i luften. */
    press: { varv: 1.3, stannar: 0.5, flyger: 0.8 },
    /** Spritsen: sekunder för att fylla en klick, munstyckets fart till nästa och sekunder för hissen upp. */
    sprits: { klick: 1.15, flytt: 7, hiss: 2.6 },
    /** Kexet: hoppet när någon bara skäller på det, och farten när vännen håller fast det samtidigt. */
    kex: { skutt: 3.2, skjut: 17 },
    flotte: { hojd: 1.5, sista: 5 },
    /** Lakritssnodden: halva bredden mellan stolparna, så långt den går att dra och hur många sekunder det tar, hur spänd den måste vara för att räcka över, och hur fort mattan rullas ut. */
    snodd: { bredd: 1.5, drag: 2.7, tid: 1.25, racker: 0.6, matta: 1.5 },
    deg: { skall: 0.26, sjunker: 0.18, stiger: 2.4 },
    /** Grytan med godis: skuttet in över kanten, hur länge den lilla rotar runt, när den hittar benet och skuttet ut igen, i sekunder. */
    gryta: { in: 0.62, rota: 1.25, ben: 0.72, ut: 0.7 },
    /** Degmaskinen: hur länge degen sitter kvar på stolpen, hur länge man håller för att den ska stelna, och hur ofta den hickar. */
    maskin: { kladd: 5.5, haller: 1.2, hicka: 4.4, flyger: 1.45, traff: 1.15, vit: 2.6, mullrar: 2, rapar: 3, regn: 2.9 },
  },
  /** Jättesnigeln: sekunder för att krypa in i skalet, hur länge den stannar där när ingen är nära, och för att titta ut igen. Så nära skalet räknas som nära, och så lång tid tar det för skalet att sjunka ner. */
  snigel: { in: 0.8, inne: 6, ut: 1.5, nara: 1.4, sjunker: 1.15 },
  vaxtTid: 2.5, // s vatten per morot
  /** Vattenspridaren i Trädgården. */
  spridare: {
    nara: 1.05, // m från slangen räknas som att stå på den
    latt: 0.3, // så mycket kläms slangen av den som är liten
    klam: 0.3, // s tills slangen är helt klämd, eller släppt
    sinar: 0.4, // s tills vattnet är borta
    kommer: 0.7, // s tills det sprutar för fullt igen
    torrt: 0.3, // under det går det att springa förbi
    bula: 4, // s tills bulan bakom tassen är som störst
    bredd: 1.15, // m på var sida om spridaren där vattnet skjuter ifrån
    kraft: 11, // m/s som det skjuter
    skakar: 0.9, // s som en blöt hund skakar på sig
    hopp: 0.36, // s upp på ratten och ner igen
    springer: 1.9, // s på ratten
    varv: 1.5, // varv i sekunden när den går som fortast
  },
  /** Lysande bokskogen, kapitel 3. Sekunder, meter och meter per sekund. */
  skog: {
    vaken: 4, // s som svamparna är vakna efter ett skall
    ljusfart: 30, // m/s som ljuset rinner i trådarna från klocksvampen
    res: 0.28, // s för en svamp att resa sig
    sjunk: 0.5, // s för den att sjunka hela vägen
    steg: [[1.2, 0.86], [0.6, 0.7]], // s kvar, och hur högt den står då: den sjunker i tre steg
    ljus: 5, // m runt hunden med svampar i pälsen, där stigen är vaken
    ljusKvar: 1.3, // s som den är vaken efter att ljuset har gått vidare
    bars: 6, // m, så långt från svampen den stod på får en vaken svamp ligga för att bubblan ska bära dit den som har ramlat i
    /** Bärnstensstammarna: farten uppför och hur många gånger fortare den går dit hunden redan har varit, hoppet upp och ner, och så länge hunden drar i kådproppen. */
    klattra: { fart: 1.9, igen: 2, hopp: 0.42, glid: 8, drar: 0.75, tryck: 0.4 },
    /** Kådan: så länge den rinner nerför stammen, hur fort den når över och hur snart den bär. */
    kada: { ner: 1, fart: 4.6, stelnar: 0.6 },
    fall: 4.5, // s som vattenfallet lyser efter ett skall
    /** Eldflugorna: så nära märker de en hund som rör sig, så fort följer de, så snart tröttnar de på en som står still och så länge väntar de i en lykta. */
    svarm: { nara: 4.2, fart: 6.4, hem: 2.4, trottnar: 2.5, vila: 0.9, lykta: 4, dras: 3.4 },
    port: 1.8, // s för en port att öppna sig, och för ormbunken att rulla ut sig
    paraply: 2, // så många gånger måste båda studsa ihop
    /** Ugglan: hur stor del av farten hundarna smyger i, så länge båda får röra sig innan hon tittar upp, och så länge hon tittar. skall är hur orolig ett skall för tidigt gör henne: vid 1 tittar hon upp. backar är farten bakåt och hogst hur många meter det blir som mest. */
    uggla: { smyger: 0.44, ror: 0.8, retad: 0.6, lugnar: 0.9, skall: 0.5, tittar: 2.8, backar: 3.2, hogst: 3, vaknar: 5, gunga: 1.3 },
  },
  /** Kapitel 6, Norrskensfjället. */
  fjall: {
    /** Repet. tyngd är hur snabbt den som hänger svingar, driv hur mycket spaken ger och hjalp hur mycket ankarets spak ger. ut är farten när repet har fångat den. hiss är hur snabbt motvikten drar upp vännen. Efter dra sekunder rycks den som står nedanför upp, i farten ryck (m/s). */
    rep: { tyngd: 34, driv: 0.62, hjalp: 0.3, trog: 0.16, ut: 0.6, spann: 6, landa: 0.42, hiss: 0.44, tungt: 3.6, dra: 0.6, ryck: 9.8 },
    /** Så lång tid tar det för snön att rasa från en gran, och så djupt sjunker man i den mjuka snön. */
    ras: 1.15,
    /** Isen: hur bra tassarna får fäste när spaken är släppt, när hunden tar fart och när den bromsar. Sedan hur snabbt blocken glider, hur länge man knuffar innan de släpper, hur länge isbiten smälter och hur länge ett block står fel innan det glider hem. */
    is: { fotfaste: [0.12, 0.2, 0.42], fart: 6.6, knuff: 0.16, smalt: 2.6, hem: 1.1 },
    /** Isfläckarna i snön: hur bra tassarna får fäste, hur mycket fortare än vanligt det går (m/s) och hur länge den som tar stopp mot något står still. */
    flack: { fotfaste: 0.12, extra: 1.2, vila: 0.35 },
    /** Norrskenet: sekunder för bågen att sänka sig och att lyfta igen, hur lång tid det tar när den stora bär den och kanske bara tappade taget, så långt ett skall lyser upp den, hur snabbt den svänger mellan två mål, och hur mycket långsammare den går som bär den. */
    sken: { ner: 0.9, upp: 3, uppBuren: 5, radie: 6, sikta: 1.5, rutsch: 8.2, tungt: 0.42 },
    /** Släden: farten, hur fort den går i sidled, farten nere i en spricka, hur långt skallet når framåt och så nära lavinen kommer. */
    slade: { fart: 8.6, sidled: 6.2, spricka: 5, skall: 19, lavin: 5, vicka: 6.5 },
    /** Slungan: hur snabbt den lilla får fart runt pålen, hur mycket vännen hjälper till, farten när repet släpper (radianer per sekund), och snöbollens storlek före och efter den har rullat och hur länge den faller. */
    slunga: { driv: 0.95, hjalp: 0.35, max: 4.6, liten: 0.72, stor: 1.3, fall: 0.62 },
    /** Isproppen i tunnelns mynning: hur snabbt repet spänns. */
    propp: { spann: 2.4 },
    /** Blåsten i skaret: farten bakåt för den lilla när den står still och när den springer emot, den storas fart framåt, hur brett det är lä bakom den, hur många meter den går innan den är insnöad, hur länge den står så innan den nyser loss sig själv, hur länge den lilla orkar emot innan den rullar iväg, hur länge det tar för blåsten att mojna, och hur länge den blåser på en ensam som är kvar. */
    blast: { liten: [3.2, 8.6], stor: 2, la: 1.05, snoar: 3.3, nyser: 4.5, orkar: 1.1, mojnar: 2.6, ensam: 7 },
    /** Halsduken på toppen: hur långt från mitten de biter, hur långt de backar och hur lång tid det tar. */
    halsduk: { kort: 1.25, lang: 3.3, tid: 3.2 },
    /** Drivan på toppen: när i ylet snön släpper, och när hundarna tittar dit och bort igen. */
    toppdriva: { ras: 1.15, ser: [2.1, 4.6] },
    /** Det lilla molnet som fångar den som ramlar ner bland molnen, i sekunder. */
    moln: 2,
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
    /** Stenarna som svävar: hur långt efter Kåda de hänger, hur fort han drar dem, hur nära sin plats de glider dit själva och hur högt över ett huvud hissen stannar. */
    sten: { band: 2, fart: 4.6, suger: 2.4, slapper: 5.2, huvud: 0.3 },
    /** Svansen av stjärnstoff: avståndet mellan hundarna, det lilla hoppet när bara en hoppar, hur fort de flyger ihop och hur länge man styr åt ett annat håll innan man släpper. */
    svans: { isar: 1.2, ensam: 0.8, ensamHojd: 0.9, fart: 7.6, minst: 1.5, slapper: 0.4 },
    /** Planeten: radien, farten på den, hoppen och resan mellan pusslen. */
    planet: { r: 3.2, fart: 4.9, hopp: 1.35, hoppTid: 0.8, resa: 2.8, tapp: 0.8, lyft: 1.65, stig: 0.55, vrid: 1.5, visar: 2.1, langt: 15, lockas: 3 },
    /** Tefatet: storleken, hur högt det svävar, knuffen av varje skall och hur fort det glider hem när ingen håller i. */
    tefat: { r: 1.7, topp: 0.35, hojd: 0.45, knuff: 4.2, max: 7.5, broms: 0.9, hem: 3, hemfart: 3.4, sida: 3.4, bred: 3.6 },
    /** Stenarna som lyser: hur länge nästa väntar på vännen och hur fort de stiger och sjunker. Datorns hund: tiden i luften, hur långt den hoppar och hur länge den väntar på fel sten. */
    ljussten: { kvar: 1.5, stiger: 0.5, sjunker: 1.2, luft: 0.97, nar: 6.5, vantar: 4 },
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
  /** Går det trögt sänks bildens skärpa ett steg i taget. Tider i millisekunder: en bild som tar längre än `trog` är för långsam, och varje mätning tar `mat`. Har en bild inte blivit kortare än `hjalper` av vad den var så hjälpte det inte. Bilden blir aldrig lägre än `minst` bildpunkter. */
  skarpa: { steg: [1, 0.8, 0.64], trog: 21, mat: 1500, paus: 120, hjalper: 0.93, minst: 760 },
  /** Handlingsknappen vid en jordhög och i en lerpöl. */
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
    /** Ett simtag ger farten uppåt. Sedan bromsar vattnet, och hunden sjunker sakta. */
    simtag: 4.7, simtagVila: 0.24, simtagBuffert: 0.16, sjunk: 1.25, trog: 1.7,
    /** Från den första höjden över botten tar simtagen allt sämre, och vid den andra lyfter de inte mer. */
    tak: [3.4, 5.6], tungre: 0.55,
    /** Slangen mellan hundarna: slak hit, och så här långt räcker den. */
    slapp: 3.4, langd: 5,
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
      spoBoj: 1.5, spoSlapp: 0.14, // hur långt ett spö böjer sig, och hur länge det är spänt innan slangen glider av
      proppTid: 1.7, pelare: 7, pelareFram: 4.2, // korken, och hur fort bubblorna bär uppåt och framåt
      ankarFart: 1.5, paddaBort: 1.5, // hur fort ankaret släpar, och när sköldpaddan är ur vägen
      musslaTid: 1.6,
      nara: 0, snackR: 1.25, vaken: 12, spott: 7, parlaTid: 2.2, // snäckorna: radien, hur länge de är vakna, och pärlans väg till porten
      spelFart: 1.45, spelVarv: 1.4, spelTrogt: 0.62, // gångspelet: radianer per sekund, antal varv och hur tungt det går
      ballongKrymp: 3.4, ballongUpp: 2.3, ballongFram: 2.5, ballongUnder: 1.7, ballongHem: 2.6, // blåsfisken: hur fort den krymper, stiger och för framåt, och hur långt under den hunden hänger
      batPustar: 4, batVila: 0.3, batSkillnad: 0.5, batRinner: 0.6, batFri: 3.4, // roddbåten: antal pustar per ände, hur snett den får fyllas och hur högt den ska upp innan öppningen är fri
    },
    hyss: { blasPaus: 6, krabbTid: 11, krabbHem: 4, perukTid: 9 },
    /** Ubåten: meter per sekund och sekunder. sjalv är farten när ingen styr, och flykt när vraket glider ner i djupet. */
    ubat: {
      fart: 2.3, sjalv: 1.2, tar: 2.4, flykt: 7.5, uppFart: 1.35, lyktTid: 0.7, lyktRad: 6.5, uppSida: 3.4, lacker: 0.6,
      nara: 3.4, inTid: 0.75, avTid: 0.85, startTid: 2.6, landTid: 2.8,
      karm: { fram: 0.3, bredvid: 0.9, fart: 1.9, tar: 10 }, // är karmen så här nära framför den, och öppningen högst så här långt bredvid, leds den mjukt in
      ekolod: 7.5, luckTid: 0.8, stimTid: 1.1, blackTid: 1.5, lackTid: 8,
      glommer: 0.05, // så mycket av ljuset glömmer fiskarna per sekund, så att det räcker att svepa över dem några gånger
      kistDrag: 9, kistBroms: 0.7, kistR: 1.25, // kistan som glider när vraket rullar: hur fort, hur trögt och hur bred den är
      muranaIn: 0.45, muranaUt: 0.9, muranaVantar: 1.1, // muränan: hur fort den drar in huvudet i ljuset, kommer ut igen, och hur länge den väntar med det
      gung: 5, // grader som vraket vaggar när ubåten har kommit upp på det övre däcket
      tar_: 2, // m från ubåtens mitt som den når godiset
      sits: [[1.12, 0.34], [-0.52, 0.1]], // m framför och bakom mitten sitter den lilla och den stora
    },
  },
  /** Den datorstyrda medspelaren. Meter och sekunder. */
  kompis: {
    foljFran: 3.2,
    stannaVid: 2,
    gorPlats: 1.1,
    harmaHopp: 0.25,
    harmaFormaga: 0.5,
    gravNara: 4, // m, så nära jordhögen ska vännen vara för att den ska komma och gräva sin halva …
    gravKvar: 14, // … och så långt bort får vännen gå när dess egen halva är klar
    gravGerSig: 12, // s som den försöker komma fram till en hög innan den ger sig, tills vännen gräver igen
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
    letarEfter: 0.9, // s som den trampar på samma ställe innan den letar efter en annan väg …
    fastnatEfter: 5, // … och innan en bubbla hämtar den till spelaren …
    fastnatInom: 1.2, // … och så långt räknas som samma ställe, i meter
    starKvar: 1.2, // s som den står kvar när den är klar med sin del, innan den går tillbaka till vännen
  },
  /** Kontoret, kapitel 8. Meter, sekunder och meter per sekund om inget annat står. */
  kontor: {
    /** Svängdörren: radianer per sekund när båda går, och hur mycket den ger efter för en ensam. */
    dorr: { fart: 1.25, ger: 0.14 },
    /** Kontorsstolarna: sitsens höjd, hur mycket fortare än hunden de far iväg, hur de studsar och bromsar, farten med någon på, och hur mycket den som sitter kan snurra och styra. */
    stol: { sits: 0.95, stot: 1.25, studs: 0.82, broms: 1.5, last: 4.4, snurr: 9, styr: 0.9, /** Så mycket de rullar inåt från väggarna, i m/s². */ kant: 3, /** Så rätt måste man knuffa för att pallen ska sikta in sig själv: cosinus för vinkeln, här 40 grader. */ siktar: 0.77 },
    /** Så lång tid tar det för hålslagaren att rulla fram till nästa papper. */
    halslag: { rulla: 1.15 },
    /** Så lång tid tar det för ljuset att rinna från kortläsaren till knappen, i sekunder. Först då går den att trycka på. */
    kort: { ljus: 0.9, slocknar: 1.3 },
    /** Så länge en lampa är vaken efter ett rop, hur många rop den första vill ha av båda ihop, hur länge de två sista måste lysa på varandra, och hur lång tid de tar på sig att sträcka på sig när vägen öppnas. */
    lampa: { vaken: 2.6, rop: 4, moter: 1.5, stracker: 1.2 },
    /** Så lång tid tar det att fylla bubblan och att sväva över. */
    bubbla: { fyll: 1, sjunker: 2.5, fard: 2.8 },
    /** Så lång tid tar det för pappret att matas ut och dras in, och så länge väntar det först. */
    papper: { ut: 2.3, in: 1.7, vantar: 0.45 },
    /** Hur hårt fläkten blåser, hur fort den stora drar sig fram längs sladden, och hur länge den snurrar efteråt. */
    flakt: { vind: 9, drar: 2.6, stannar: 1.8, /** Byarna: så långt är det mellan dem, så länge varar de, så länge drar fläkten in luft innan, och så mycket av farten längs sladden är kvar då. */ by: { var: 2.3, langd: 0.9, andas: 0.5, kvar: 0.12 }, /** När foten börjar rulla åt sidan och när den står still, i sekunder efter att den stängdes av. */ rullar: [0.5, 2.3] },
    /** Så länge båda drar innan knuten går upp, och hur fort ballongerna flyger framåt och åt sidan. */
    ballong: { knyter: 0.8, fart: 2.3, sida: 3.2 },
    /** Så långt lutar papperskorgen när bara en knuffar. 1 är över. */
    gomt: { ensam: 0.34 },
    /** Hela resan, och hur mycket av den som går åt till att stänga och öppna dörrarna. */
    /** Hissen: när dörrarna har stängts, när den är uppe vid utsikten, när den åker sista biten upp till våningen, och när varje plats i landskapet tänds. */
    /** Platserna tänds av hundarna: hur mycket fortare det går efter ett tryck, hur långt i förväg hissen bromsar in, hur länge den väntar innan platsen tänds av sig själv, och så länge väntar månen på den andra hundens tryck. */
    hiss: { tid: 22, stanger: 1.1, utsikt: 15, dockar: [17.4, 20.8], plingar: [3, 5.6, 7.8, 9.8, 11.8, 13.6, 15.4], skynda: 1.6, bromsar: 0.9, sjalv: 5, ihop: 5 },
    /** Dominon: sekunder mellan brickorna, hur länge var och en faller, hur länge brädan faller, och hur mycket den första lutar när bara en knuffar. */
    domino: { mellan: 0.23, faller: 0.5, bradan: 0.9, ensam: 0.36 },
    /** Handtaget: så många gånger ska de hoppa ihop på det. */
    handtag: { ganger: 3 },
    /** När pärmarna och böckerna landar efter skallet, hur fort vagnen rullar, och hur länge den står kvar innan den rullar ut igen. */
    trappa: { /** När varje steg landar, i sekunder efter skallet. */ faller: { parmar: [0.7, 1.05], bocker: [0.8], overst: [0.95, 1.35] }, vagnFart: 3.2, vantar: 2.6, /** Så länge lamporna tänds efter ylet. */ tands: 3.6 },
    /** Hur fort den på glaset vrider sig, så länge den kan dra spaken åt sidan innan den hoppar ner, dammsugarens fart, och så länge väntar ringklockan på den andra hundens tryck, i sekunder. */
    hyss: { vrid: 3, drar: 0.9, damm: 1.7, klocka: 5 },
  },
  /** Kapitel 8, Öknen. Meter, sekunder, radianer och meter per sekund. */
  oken: {
    samtidigt: 0.35, // s mellan två tryck som ska komma ihop
    /** Den heta sanden: så länge går det att springa på den, hur fort tassarna svalnar igen, hur länge skuttet tillbaka tar (plus så mycket för varje meter) och hur högt det går, hur snabbt den hoppar på tå och hur länge den pustar ut. */
    het: { tid: 1, svalnar: 3, skutt: [0.42, 0.034], hojd: 1.3, studs: 4.4, vila: 0.3 },
    /** Solen: hur högt den står vid soluren, hur fort den far till nästa timme och hur lugnt den går till porten. Förbi `dag` är det mitt på dagen. */
    sol: { hojd: 0.7, timme: 5.8, lugnt: 0.9, dag: -88 },
    /** Visaren på det stora soluret: hur fort den stora orkar dra den, hur trög den är, och hur snart och hur fort den fjädrar tillbaka när ingen håller i. Går det saktare hinner den stora ut i skuggan själv. */
    visare: { fart: 0.38, trog: 2.8, vantar: 0.5, hem: 1.7 },
    /** Månens halvor i solporten: antal hack för den blå, hur nära snäckan man skäller, hur länge den stannar och hur lång tid det är mellan hacken ner. Den gula: hur länge den stora drar, hur länge hon orkar och hur fort den glider hem. Sist hur länge mörkret räcker, första gången och när det kallas tillbaka. */
    mane: { hack: 4, hor: 3.4, star: 1.5, glider: 0.9, drar: 1.4, orkar: 2.4, hem: 0.9, tid: 6.8, igen: 5.6 },
    /**
     * Grottan. Facklan: sekunder från varje eldfat, hur långt den lyser när den nästan är slut och när den är ny, hur mycket längre när hon lyfter den och hur mycket fortare den brinner då. Så långt utanför skenet vågar de gå.
     * Eldfaten: hur långt de lyser, hur långt och hur länge elden slår upp när de tänds, och hur nära det sker. Slocknar den: sekunder i mörkret innan de är tillbaka och innan den tänds igen, och så mycket längre den brinner för varje gång från tredje försöket, som mest.
     * Bakom gallret faller ljuset in så här brett, när facklan är så här nära. Tag i varje hög, bett i repet, och sekunder som bron faller.
     * Fladdermössen: sekunder mellan gångerna de flyger tätt, hur tätt de måste vara, hur långt skallet når, när de vaknar, hur långt bort facklan lockar dem, hur länge en av dem flyger mot lågan och hur många sekunder den kostar.
     */
    grotta: {
      tid: [16, 16, 14, 12], ljus: [3, 9], lyft: 4, fort: 2, mod: 1.2, fat: 5.5, upp: [12, 2], tander: 2.6, mork: [1.1, 1.7], mer: 0.25, mest: 0.75,
      strimma: 2.2, vidGaller: 3.4, hog: 5, gnag: 3, faller: 1.1, mus: { takt: 1.7, tatt: 0.55, hor: 6.5, vaknar: 7.5, lockas: 6.5, dit: 0.9, kostar: 1.1 },
    },
    /** Kamelloppet: hur länge de reser sig, farten, hur mycket mer man kan trycka fram, vad varje slag i takt ger och hur fort det försvinner. Sekunder mellan slagen och marginalen. Medvinden: som mest, och så mycket för varje meter efter. Farten upp i ett hopp och hur länge ett snubbel varar. */
    kamel: { reser: 1.5, fart: 6.2, extra: 2.6, knuff: 0.85, avtar: 0.9, takt: 0.56, marginal: 0.17, medvind: [0.35, 0.05], hopp: 6.8, snubbel: 0.7 },
    /** Kameler att stå på: farten på ryggen, hur mycket man glider när den lutar, hur långt under ryggen man ändå får tag, hur länge man trycker utåt innan man kliver av, fjädringen när någon landar, och hur halsen lutar (radianer) som brygga och när den duckar. */
    rygg: { fart: 4.4, glider: 2.4, under: 0.42, av: 0.28, fjader: [130, 10], hals: 0.85, duck: 1.3 },
    /** De vilande kamelerna: hur länge de reser sig och lägger sig, hur mycket längre under den som är tung, hur länge de står efter dadlarna och efter ett skall, hur långt skallet når, hur långt från korgen man tar dadlarna, och antal skall innan den spottar. */
    vila: { reser: 1.3, lagger: 1.5, tung: 1.6, star: 3.5, skall: 6.5, hor: 4.6, korg: 2.5, spott: 4 },
    /** Karavanen: farten i sin egen slinga och efter dadlarna, hur snävt den svänger (m), hur långt från dadlarna den stannar, hur länge den tuggar och innan det finns nya dadlar, och hur fort den stora går med dem. */
    karavan: { gang: 1.35, foljer: 2.7, svang: 2.6, stannar: 4.1, mumsar: 1.7, nya: 1.3, bar: 4.1, tar: 2.4 },
    /** Ormens visa: sekunder mellan tonerna i varje vers, slag i inräkningen, hur länge ormen svarar och gäspar, och marginalen. Så långt reser den sig för varje vers, så mycket gungar den högst upp, och så fort springer man uppför den. */
    orm: { takt: [1.1, 1, 0.85], inrakning: 2, svar: 1.3, gasp: 1.5, marginal: 0.3, varv: 0.3, gung: 0.8, fart: 6.2 },
    /**
     * Den lösa sanden: farten i den och hur mycket långsammare det går när man har sjunkit. För den lilla och den stora: sekunder innan bara huvudet sticker upp, hur djupt det är, hur djupt den plumsar när den hoppar i, och hur långt den lilla vågar springa. I virveln sjunker man så här mycket fortare.
     * Hur nära mitten av vännens huvud man står på det, sekunder mellan bubblorna (snabbare för varje hopp ihop), hur stor bubblan måste vara, hur länge den stora drar, hur länge sanden väntar innan den rapar upp den som sitter fast (och om båda gör det), och hur långt de hoppar ihop.
     */
    los: { fart: 5.5, trog: 0.78, liten: { tid: 1.6, djup: 0.5, plums: 0.3, racker: 5.9 }, stor: { tid: 0.8, djup: 0.86, plums: 0.7, racker: 0 }, virvel: 0.65, huvud: 0.62, bubbla: [1.25, 1.1, 0.95], uppe: 0.55, drar: 0.9, rapar: 5.5, bada: 2.2, hopp: 3 },
    /** Skalbaggens boll: farten när båda rullar, och hur länge den faller. */
    boll: { fart: 2, fall: 0.7 },
    /** Solpingisen: så länge flyger bollen i varje del, och i början och slutet av duellen. Returerna i första och sista delen, sekunder före och efter som räknas som träff, så länge den stora orkar hålla kvar den, hur fort hon vrider spegeln och hur nära lampan hon måste sikta. */
    ping: { flyg: [1.25, 1.1, 0.95, 0.6], faller: 1.7, viaLampa: 1.4, rakt: 4, duell: 6, fore: 0.26, efter: 0.36, halls: 4.5, sikte: 1.05, traff: 0.13, studs: 1.5, stiger: 0.9, smalter: 0.9 },
    /** Mumien: hur fort den går och hur länge den tittar. */
    mumie: { fart: 1.5, tittar: 2.4 },
    /** Timglaset: hur fort sanden stiger och läcker, sekunder som gonggongen håller luckan öppen, hur länge man kan stå still utan att begravas, hur nära repet den stora måste stå och hur fort glaset snurrar. */
    glas: { fyller: 1.4, lacker: 0.45, gong: 2.2, begravs: 1.3, rep: 2.4, snurr: 1.75 },
    /** Mattan: hur många gånger de drar innan den vaknar, och hur länge den skakar av sig dammet. Farten, farten upp genom toppen, extra fart efter en krok, sidledes fart, hur mycket den som lutar ensam räcker, hur långt ut från mitten den kan komma och hur brett den tar i. Framkanten är `nos` meter före mitten, vid en pelare viker den undan `viker` meter i förväg med farten `knuff`, och så långt som `hal` säger håller den sig nära mitten för att komma ut genom hålet i kammaren. Så långt fram når skallet, och så långt före ett hörn går kroken att nå. */
    matta: { drag: 4, skakar: 1.5, fart: 9.2, uppat: 13, slung: 3, sidled: 5.2, ensam: 0.35, halv: 2.4, traff: 1.35, nos: 1.7, viker: 2.7, knuff: 7, hal: [12, 1.2], skall: 15, krok: 6.5 },
    /** Tidsmaskinen på toppen, i sekunder efter att de ylade: solstrålen, den första timmen som tänds och tiden mellan dem, när taket skakar, när kabinen börjar stiga, när den är uppe och när dörren öppnas. */
    maskin: { strale: 0.7, timmar: 1.3, timme: 0.11, skalv: 2.7, stiger: 3.35, uppe: 5.3, dorr: 5.7 },
  },
  yta: { bredd: 20, djup: 12 }, // m
  spak: { radie: 56, dodzon: 0.14 }, // radie i css-pixlar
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
