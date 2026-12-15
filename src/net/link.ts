import type { Link, Wire } from './wire';

const relay = (spec: string): RTCIceServer[] => {
  const [urls, username, credential] = spec.split('|');
  const list = (urls ?? '').split(',').map((u) => u.trim()).filter((u) => /^turns?:/.test(u));
  return list.length && username && credential ? [{ urls: list, username, credential }] : [];
};

const TURN_SERVERS = relay(typeof __TURN__ === 'string' ? __TURN__ : '');
const ICE: RTCIceServer[] = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }, { urls: 'stun:stun.cloudflare.com:3478' }, ...TURN_SERVERS];
const FAST = { negotiated: true, id: 40, ordered: false, maxRetransmits: 0 } satisfies RTCDataChannelInit;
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

export const SITE = 'https://vladislavdurden.github.io/kurolesye/';

export const isLocal = (name: string): boolean => name === '' || name === '[::1]' || /^127\./.test(name) || /(^|\.)localhost$/.test(name);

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
    let soon = 0;
    const finish = () => {
      clearTimeout(t);
      clearTimeout(soon);
      done();
    };
    const t = setTimeout(finish, 4000);
    pc.addEventListener('icegatheringstatechange', () => {
      if (pc.iceGatheringState === 'complete') finish();
    });
    pc.addEventListener('icecandidate', (e) => {
      const kind = e.candidate?.type;
      if (!soon && kind === (TURN_SERVERS.length ? 'relay' : 'srflx')) soon = window.setTimeout(finish, 400);
    });
  });

type Stat = { type: string; nominated?: boolean; state?: string; selectedCandidatePairId?: string; localCandidateId?: string; remoteCandidateId?: string; candidateType?: string };

const routeOf = async (pc: RTCPeerConnection): Promise<string | null> => {
  const stats = await pc.getStats();
  let pair: Stat | undefined;
  stats.forEach((r: Stat) => {
    if (r.type === 'transport' && r.selectedCandidatePairId) pair = stats.get(r.selectedCandidatePairId) as Stat | undefined;
  });
  if (!pair) stats.forEach((r: Stat) => {
    if (!pair && r.type === 'candidate-pair' && r.nominated && r.state === 'succeeded') pair = r;
  });
  if (!pair) return null;
  const a = (stats.get(pair.localCandidateId ?? '') as Stat | undefined)?.candidateType;
  const b = (stats.get(pair.remoteCandidateId ?? '') as Stat | undefined)?.candidateType;
  if (a === 'relay' || b === 'relay') return 'relay';
  return a === 'host' && b === 'host' ? 'local' : 'direct';
};

class RtcLink implements Link {
  onMessage: (m: Wire) => void = () => {};
  onClose: () => void = () => {};
  private shut = false;

  constructor(private readonly pc: RTCPeerConnection, private readonly dc: RTCDataChannel, private readonly quick: RTCDataChannel) {
    const read = (e: MessageEvent) => {
      if (this.shut) return;
      try {
        this.onMessage(JSON.parse(String(e.data)) as Wire);
      } catch {
        return;
      }
    };
    dc.onmessage = read;
    quick.onmessage = read;
    dc.onclose = () => this.end();
    pc.addEventListener('connectionstatechange', () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') this.end();
    });
  }

  send(m: Wire): void {
    if (this.dc.readyState === 'open') this.dc.send(JSON.stringify(m));
  }

  fast(m: Wire): void {
    if (this.quick.readyState === 'open' && this.quick.bufferedAmount < 16384) this.quick.send(JSON.stringify(m));
  }

  route(): Promise<string | null> {
    return routeOf(this.pc);
  }

  close(): void {
    this.shut = true;
    this.quick.close();
    this.dc.close();
    this.pc.close();
  }

  private end(): void {
    if (this.shut) return;
    this.shut = true;
    this.onClose();
  }
}

const opened = (pc: RTCPeerConnection, dc: RTCDataChannel, quick: RTCDataChannel): Promise<Link> =>
  new Promise((done, fail) => {
    let made = false;
    const make = () => {
      if (made) return;
      made = true;
      done(new RtcLink(pc, dc, quick));
    };
    if (dc.readyState === 'open') make();
    else dc.onopen = make;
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
  const link = opened(pc, dc, pc.createDataChannel('fast', FAST));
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
  const quick = pc.createDataChannel('fast', FAST);
  const link = new Promise<Link>((done, fail) => {
    pc.ondatachannel = (e) => opened(pc, e.channel, quick).then(done, fail);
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
