import type { Room } from '@trystero-p2p/nostr';
import { snabbkanal, type Lank, type StartaTjanst } from './lank';

// Ett rum måste lämnas helt innan samma rum öppnas igen.
let lamnar: Promise<unknown> = Promise.resolve();

/** Reserven. Samma kod på båda sidor. Biblioteket laddas först när det behövs, men ligger i vårt eget bygge. */
export const trystero: StartaTjanst = (kod, lyssnare) => {
  let slut = false;
  let rum: Room | null = null;
  const lankar = new Map<string, { lank: Lank; ta: (m: unknown) => void; stang: () => void }>();

  void (async () => {
    try {
      const [{ joinRoom }] = await Promise.all([import('@trystero-p2p/nostr'), lamnar]);
      if (slut) return;
      const r = (rum = joinRoom({ appId: 'tva-nosar', password: kod }, kod));
      const kanal = r.makeAction<string>('m');
      kanal.onMessage((text, { peerId }) => {
        try {
          lankar.get(peerId)?.ta(JSON.parse(text));
        } catch {
          /* Inte vårt format. */
        }
      });
      r.onPeerJoin(({ peerId }) => {
        const snabb = snabbkanal(r.getPeers()[peerId]?.connection, (m) => lank.onMeddelande(m));
        const lank: Lank = {
          tjanst: 'Trystero',
          sakert: (m) => void kanal.send(JSON.stringify(m), { target: peerId }).catch(() => {}),
          snabbt: (m) => void (snabb.skicka(m) || lank.sakert(m)),
          stang: () => {
            snabb.stang();
            lankar.delete(peerId);
          },
          onMeddelande: () => {},
          onStangd: () => {},
        };
        lankar.set(peerId, { lank, ta: (m) => lank.onMeddelande(m), stang: snabb.stang });
        lyssnare.onLank(lank);
      });
      r.onPeerLeave(({ peerId }) => {
        const l = lankar.get(peerId);
        lankar.delete(peerId);
        l?.stang();
        l?.lank.onStangd();
      });
    } catch (e) {
      if (!slut) lyssnare.onFel(String(e));
    }
  })();

  return {
    namn: 'Trystero',
    stang() {
      slut = true;
      lankar.clear();
      if (rum) lamnar = rum.leave().catch(() => {});
    },
  };
};
