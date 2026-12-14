const CODE = 'const t={};onmessage=(e)=>{const[on,id,ms]=e.data;if(on)t[id]=setInterval(()=>postMessage(id),ms);else{clearInterval(t[id]);delete t[id]}}';

let worker: Worker | null | undefined;
const subs = new Map<number, () => void>();
let next = 1;

const start = (): Worker | null => {
  try {
    const w = new Worker(URL.createObjectURL(new Blob([CODE], { type: 'text/javascript' })));
    w.onmessage = (e: MessageEvent<number>) => subs.get(e.data)?.();
    return w;
  } catch {
    return null;
  }
};

export const every = (ms: number, fn: () => void): (() => void) => {
  if (worker === undefined) worker = start();
  const w = worker;
  if (!w) {
    const h = setInterval(fn, ms);
    return () => clearInterval(h);
  }
  const id = next++;
  subs.set(id, fn);
  w.postMessage([1, id, ms]);
  return () => {
    if (!subs.delete(id)) return;
    w.postMessage([0, id, 0]);
  };
};
