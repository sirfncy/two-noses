/** En öppen förbindelse till en annan enhet. Resten av spelet vet inte vilken tjänst som ligger bakom. */
export interface Lank {
  readonly tjanst: string;
  /** Kommer alltid fram, i ordning. För val och bekräftelser. */
  sakert(m: unknown): void;
  /** Snabbast möjligt. Gamla paket får tappas. För styrningen. */
  snabbt(m: unknown): void;
  stang(): void;
  onMeddelande: (m: unknown) => void;
  onStangd: () => void;
}

/** En tjänst som hjälper två enheter att hitta varandra. */
export interface Tjanst {
  readonly namn: string;
  stang(): void;
}
export interface TjanstLyssnare {
  onLank(l: Lank): void;
  /** Tjänsten går inte att nå just nu. */
  onFel(orsak: string): void;
}
export type StartaTjanst = (kod: string, lyssnare: TjanstLyssnare) => Tjanst;

/**
 * Egen datakanal utan omsändning och ordning, ovanpå den anslutning tjänsten redan har öppnat.
 * Samma id på båda sidor gör att ingen ny förhandling behövs.
 */
export function snabbkanal(pc: RTCPeerConnection | null | undefined, onMeddelande: (m: unknown) => void) {
  let kanal: RTCDataChannel | null = null;
  try {
    kanal = pc?.createDataChannel('snabb', { negotiated: true, id: 100, ordered: false, maxRetransmits: 0 }) ?? null;
  } catch {
    /* Saknas kanalen går allt den säkra vägen. */
  }
  if (kanal)
    kanal.onmessage = (e) => {
      try {
        onMeddelande(JSON.parse(e.data));
      } catch {
        /* Trasigt paket: strunta i det, nästa kommer strax. */
      }
    };
  return {
    /** Falskt om kanalen inte är öppen. */
    skicka(m: unknown): boolean {
      if (kanal?.readyState !== 'open') return false;
      if (kanal.bufferedAmount < 2048) kanal.send(JSON.stringify(m));
      return true;
    },
    stang() {
      kanal?.close();
    },
  };
}
