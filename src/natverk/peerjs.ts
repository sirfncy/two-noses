import { Peer, type DataConnection } from 'peerjs';
import { snabbkanal, type Lank, type StartaTjanst } from './lank';

const adress = (kod: string) => `tvanosar-${kod}`;

function packa(c: DataConnection): Lank {
  let stangd = false;
  const l: Lank = {
    tjanst: 'PeerJS',
    sakert: (m) => void (c.open && c.send(m)),
    snabbt: (m) => void (snabb.skicka(m) || l.sakert(m)),
    stang: () => {
      stangd = true;
      snabb.stang();
      c.close();
    },
    onMeddelande: () => {},
    onStangd: () => {},
  };
  const snabb = snabbkanal(c.peerConnection, (m) => l.onMeddelande(m));
  c.on('data', (m) => l.onMeddelande(m));
  c.on('close', () => {
    if (!stangd) l.onStangd();
    stangd = true;
  });
  c.on('error', () => c.close());
  return l;
}

/** Spelskärmens sida: håller adressen öppen så att telefoner kan hitta hit, även efter avbrott. */
export const peerjsVard: StartaTjanst = (kod, lyssnare) => {
  let peer: Peer | null = null;
  let slut = false;
  let timer = 0;
  const omstart = (ms: number) => {
    clearTimeout(timer);
    if (!slut) timer = window.setTimeout(starta, ms);
  };
  function starta() {
    if (slut) return;
    if (peer && !peer.destroyed) {
      if (peer.disconnected) peer.reconnect();
      return;
    }
    const p = (peer = new Peer(adress(kod), { debug: 0 }));
    p.on('connection', (c) => c.on('open', () => lyssnare.onLank(packa(c))));
    p.on('disconnected', () => omstart(1500));
    p.on('close', () => omstart(2000));
    p.on('error', (e) => {
      lyssnare.onFel(e.type);
      omstart(2000);
    });
  }
  starta();
  return {
    namn: 'PeerJS',
    stang() {
      slut = true;
      clearTimeout(timer);
      peer?.destroy();
    },
  };
};

/** Telefonens sida. */
export const peerjsKlient: StartaTjanst = (kod, lyssnare) => {
  let slut = false;
  let timer = 0;
  const peer = new Peer({ debug: 0 });
  // Är spelskärmen inte framme än svarar tjänsten först efter flera sekunder. Ring därför upp igen utan att vänta.
  const ring = () => {
    clearTimeout(timer);
    if (slut || peer.destroyed) return;
    timer = window.setTimeout(ring, 2500);
    if (peer.disconnected) {
      peer.reconnect();
      return;
    }
    const c = peer.connect(adress(kod), { reliable: true, serialization: 'json' });
    c?.on('open', () => {
      clearTimeout(timer);
      if (slut) c.close();
      else lyssnare.onLank(packa(c));
    });
  };
  peer.on('open', ring);
  peer.on('error', (e) => {
    if (!slut && e.type !== 'peer-unavailable') lyssnare.onFel(e.type);
  });
  return {
    namn: 'PeerJS',
    stang() {
      slut = true;
      clearTimeout(timer);
      peer.destroy();
    },
  };
};
