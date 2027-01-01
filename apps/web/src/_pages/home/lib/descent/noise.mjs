/**
 * 이어 붙여도 티가 안 나는 잡음 그림. 흙·천·나뭇잎·외벽 얼룩이 함께 쓴다.
 */
import * as THREE from "three/webgpu";
import { breathe, due } from "./breathe.mjs";

export async function noiseTexture(size = 512, cells = 8, octaves = 5, seed = 1, ridged = false) {
  const rnd = (x, y, o) => {
    let h = (x * 374761393 + y * 668265263 + (seed + o * 97) * 982451653) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const data = new Float32Array(size * size);
  let lo = 9,
    hi = -9;
  for (let y = 0; y < size; y++) {
    if (due()) await breathe();
    for (let x = 0; x < size; x++) {
      let v = 0,
        a = 0.5,
        c = cells;
      for (let o = 0; o < octaves; o++) {
        const fx = (x / size) * c,
          fy = (y / size) * c,
          ix = Math.floor(fx),
          iy = Math.floor(fy);
        let u = fx - ix,
          w = fy - iy;
        u = u * u * (3 - 2 * u);
        w = w * w * (3 - 2 * w);
        const n =
          (rnd(ix % c, iy % c, o) * (1 - u) + rnd((ix + 1) % c, iy % c, o) * u) * (1 - w) +
          (rnd(ix % c, (iy + 1) % c, o) * (1 - u) + rnd((ix + 1) % c, (iy + 1) % c, o) * u) * w;
        v += a * (ridged ? 1 - Math.abs(n * 2 - 1) : n);
        a *= 0.5;
        c *= 2;
      }
      data[y * size + x] = v;
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
  }
  const out = new Uint8Array(size * size * 4);
  for (let i = 0; i < data.length; i++) {
    const v = ((data[i] - lo) / (hi - lo)) * 255;
    out.set([v, v, v, 255], i * 4);
  }
  const t = new THREE.DataTexture(out, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
