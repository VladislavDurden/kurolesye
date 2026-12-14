import type { Link, Wire } from './wire';

const ICE: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }];
const PREFIX = 'KRL1.';

const toB64 = (b: Uint8Array): string => {
  let s = '';
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromB64 = (s: string): Uint8Array => {
  const t = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  const b = new Uint8Array(t.length);
  for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i);
  return b;
};

const pipe = async (data: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> => {
  const out = new Blob([data as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
};

const encode = async (d: RTCSessionDescriptionInit): Promise<string> => PREFIX + toB64(await pipe(new TextEncoder().encode(JSON.stringify({ t: d.type, s: d.sdp })), new CompressionStream('deflate-raw')));

export const pickCode = (text: string): string | null => /KRL1\.[A-Za-z0-9_-]+/.exec(text.replace(/\s+/g, ''))?.[0] ?? null;

export const invite = (code: string): string => `${location.origin}${location.pathname}#join=${code}`;

const read = async (text: string): Promise<{ t: string; s: string }> => {
  const s = pickCode(text);
  if (!s) throw new Error('Это не код Куролесья');
  let o: { t?: string; s?: string };
  try {
    o = JSON.parse(new TextDecoder().decode(await pipe(fromB64(s.slice(PREFIX.length)), new DecompressionStream('deflate-raw'))));
  } catch {
    throw new Error('Код повреждён: скопируйте его целиком');
  }
  if ((o.t !== 'offer' && o.t !== 'answer') || typeof o.s !== 'string') throw new Error('Код повреждён: скопируйте его целиком');
  return { t: o.t, s: o.s };
};

export const kindOf = async (text: string): Promise<'offer' | 'answer'> => (await read(text)).t as 'offer' | 'answer';

const decode = async (code: string, want: RTCSdpType): Promise<RTCSessionDescriptionInit> => {
  const o = await read(code);
  if (o.t !== want) throw new Error(want === 'offer' ? 'Это ответный код. Нужна ссылка или код того, кто создал игру' : 'Это ссылка создателя игры. Нужен ответный код друга');
  return { type: want, sdp: o.s };
};

const gathered = (pc: RTCPeerConnection): Promise<void> =>
  new Promise((done) => {
    if (pc.iceGatheringState === 'complete') return done();
    const t = setTimeout(done, 4000);
    pc.addEventListener('icegatheringstatechange', () => {
      if (pc.iceGatheringState === 'complete') {
        clearTimeout(t);
        done();
      }
    });
  });

class RtcLink implements Link {
  onMessage: (m: Wire) => void = () => {};
  onClose: () => void = () => {};
  private shut = false;

  constructor(private readonly pc: RTCPeerConnection, private readonly dc: RTCDataChannel) {
    dc.onmessage = (e) => {
      try {
        this.onMessage(JSON.parse(String(e.data)) as Wire);
      } catch {
        return;
      }
    };
    dc.onclose = () => this.end();
    pc.addEventListener('connectionstatechange', () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') this.end();
    });
  }

  send(m: Wire): void {
    if (this.dc.readyState === 'open') this.dc.send(JSON.stringify(m));
  }

  close(): void {
    this.shut = true;
    this.dc.close();
    this.pc.close();
  }

  private end(): void {
    if (this.shut) return;
    this.shut = true;
    this.onClose();
  }
}

const opened = (pc: RTCPeerConnection, dc: RTCDataChannel): Promise<Link> =>
  new Promise((done, fail) => {
    dc.onopen = () => done(new RtcLink(pc, dc));
    pc.addEventListener('connectionstatechange', () => {
      if (pc.connectionState === 'failed') fail(new Error('Не удалось соединиться. Возможно, сеть одного из вас не пускает прямые соединения'));
    });
  });

export interface Hosting {
  code: string;
  accept(answer: string): Promise<void>;
  link: Promise<Link>;
  cancel(): void;
}

export const host = async (): Promise<Hosting> => {
  const pc = new RTCPeerConnection({ iceServers: ICE });
  const dc = pc.createDataChannel('game', { ordered: true });
  const link = opened(pc, dc);
  await pc.setLocalDescription(await pc.createOffer());
  await gathered(pc);
  return {
    code: await encode(pc.localDescription!),
    accept: async (answer) => pc.setRemoteDescription(await decode(answer, 'answer')),
    link,
    cancel: () => pc.close(),
  };
};

export const join = async (offer: string): Promise<{ code: string; link: Promise<Link>; cancel(): void }> => {
  const desc = await decode(offer, 'offer');
  const pc = new RTCPeerConnection({ iceServers: ICE });
  const link = new Promise<Link>((done, fail) => {
    pc.ondatachannel = (e) => opened(pc, e.channel).then(done, fail);
  });
  await pc.setRemoteDescription(desc);
  await pc.setLocalDescription(await pc.createAnswer());
  await gathered(pc);
  return { code: await encode(pc.localDescription!), link, cancel: () => pc.close() };
};

type Env = { from: string; to?: string; knock?: boolean; welcome?: boolean; m?: Wire; bye?: boolean };

class TabLink implements Link {
  onMessage: (m: Wire) => void = () => {};
  onClose: () => void = () => {};
  private shut = false;

  constructor(private readonly ch: BroadcastChannel, private readonly id: string, private readonly peer: string) {
    ch.onmessage = (e) => {
      const v = e.data as Env;
      if (v.to !== this.id || v.from !== this.peer) return;
      if (v.bye) this.end();
      else if (v.m) this.onMessage(v.m);
    };
    window.addEventListener('pagehide', () => this.close());
  }

  send(m: Wire): void {
    if (!this.shut) this.ch.postMessage({ from: this.id, to: this.peer, m } satisfies Env);
  }

  close(): void {
    if (this.shut) return;
    this.ch.postMessage({ from: this.id, to: this.peer, bye: true } satisfies Env);
    this.shut = true;
    this.ch.close();
  }

  private end(): void {
    if (this.shut) return;
    this.shut = true;
    this.ch.close();
    this.onClose();
  }
}

export const tab = (hosting: boolean): { link: Promise<Link>; cancel(): void } => {
  const ch = new BroadcastChannel('kurolesye-net');
  const id = Math.random().toString(36).slice(2);
  let timer = 0;
  const link = new Promise<Link>((done) => {
    ch.onmessage = (e) => {
      const v = e.data as Env;
      if (hosting && v.knock) {
        ch.postMessage({ from: id, to: v.from, welcome: true } satisfies Env);
        done(new TabLink(ch, id, v.from));
      } else if (!hosting && v.welcome && v.to === id) {
        clearInterval(timer);
        done(new TabLink(ch, id, v.from));
      }
    };
    if (!hosting) {
      const knock = () => ch.postMessage({ from: id, knock: true } satisfies Env);
      knock();
      timer = window.setInterval(knock, 500);
    }
  });
  return {
    link,
    cancel: () => {
      clearInterval(timer);
      ch.close();
    },
  };
};
