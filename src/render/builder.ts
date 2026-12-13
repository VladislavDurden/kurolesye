import * as THREE from 'three';

export const PART = { body: 0, legL: 1, legR: 2, armL: 3, armR: 4, head: 5, spin: 6, float: 7, sway: 8, wing: 9 } as const;

export interface Opt {
  s?: [number, number, number];
  rx?: number;
  ry?: number;
  rz?: number;
  part?: number;
  piv?: [number, number, number];
  team?: boolean;
  glow?: boolean;
  seg?: number;
}

export class Builder {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private prt: number[] = [];
  private piv: number[] = [];
  private tm: number[] = [];

  raw(g: THREE.BufferGeometry, color: number, x: number, y: number, z: number, o: Opt = {}): this {
    const n = g.index ? g.toNonIndexed() : g;
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)),
      new THREE.Vector3(...(o.s ?? [1, 1, 1])),
    );
    n.applyMatrix4(m);
    n.computeVertexNormals();
    const p = n.attributes.position;
    const q = n.attributes.normal;
    const r = ((color >> 16) & 255) / 255;
    const gr = ((color >> 8) & 255) / 255;
    const b = (color & 255) / 255;
    const pv = o.piv ?? [x, y, z];
    for (let i = 0; i < p.count; i++) {
      this.pos.push(p.getX(i), p.getY(i), p.getZ(i));
      this.nor.push(q.getX(i), q.getY(i), q.getZ(i));
      this.col.push(r, gr, b);
      this.prt.push(o.part ?? 0);
      this.piv.push(pv[0], pv[1], pv[2]);
      this.tm.push(o.team ? 1 : o.glow ? 2 : 0);
    }
    return this;
  }

  box(w: number, h: number, d: number, c: number, x: number, y: number, z: number, o?: Opt): this {
    return this.raw(new THREE.BoxGeometry(w, h, d), c, x, y, z, o);
  }

  cyl(top: number, bot: number, h: number, c: number, x: number, y: number, z: number, o?: Opt): this {
    return this.raw(new THREE.CylinderGeometry(top, bot, h, o?.seg ?? 7), c, x, y, z, o);
  }

  cone(r: number, h: number, c: number, x: number, y: number, z: number, o?: Opt): this {
    return this.raw(new THREE.ConeGeometry(r, h, o?.seg ?? 6), c, x, y, z, o);
  }

  ball(r: number, c: number, x: number, y: number, z: number, o?: Opt): this {
    return this.raw(new THREE.SphereGeometry(r, o?.seg ?? 7, Math.max(4, (o?.seg ?? 7) - 2)), c, x, y, z, o);
  }

  dome(r: number, c: number, x: number, y: number, z: number, o?: Opt): this {
    return this.raw(new THREE.SphereGeometry(r, o?.seg ?? 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), c, x, y, z, o);
  }

  gem(r: number, c: number, x: number, y: number, z: number, o?: Opt): this {
    return this.raw(new THREE.OctahedronGeometry(r), c, x, y, z, o);
  }

  legs(c: number, dx: number, h: number, r = 0.08): this {
    this.cyl(r, r * 1.2, h, c, -dx, h / 2, 0, { part: PART.legL, piv: [-dx, h, 0], seg: 5 });
    return this.cyl(r, r * 1.2, h, c, dx, h / 2, 0, { part: PART.legR, piv: [dx, h, 0], seg: 5 });
  }

  arms(c: number, dx: number, y: number, len: number, r = 0.06): this {
    this.cyl(r, r, len, c, -dx, y - len / 2, 0.02, { part: PART.armL, piv: [-dx, y, 0], seg: 5, rz: -0.15 });
    return this.cyl(r, r, len, c, dx, y - len / 2, 0.02, { part: PART.armR, piv: [dx, y, 0], seg: 5, rz: 0.15 });
  }

  eyes(dx: number, y: number, z: number, r: number, o: { part?: number; sad?: number; c?: number; pupil?: number; lid?: number } = {}): this {
    const part = o.part ?? PART.head;
    for (const s of [-1, 1]) {
      this.ball(r, o.c ?? 0xffffff, dx * s, y, z, { part, seg: 6 });
      this.ball(r * 0.55, o.pupil ?? 0x15121c, dx * s, y - r * 0.15, z + r * 0.68, { part, seg: 5 });
      if (o.sad !== undefined) this.box(r * 2.5, r * 0.7, r * 1.4, o.lid ?? 0x3a2a2a, dx * s, y + r * 0.85, z + r * 0.35, { part, rz: -s * o.sad });
    }
    return this;
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aPart', new THREE.Float32BufferAttribute(this.prt, 1));
    g.setAttribute('aPivot', new THREE.Float32BufferAttribute(this.piv, 3));
    g.setAttribute('aTeam', new THREE.Float32BufferAttribute(this.tm, 1));
    return g;
  }
}
