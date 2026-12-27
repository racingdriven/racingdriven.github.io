// Reflejos y retrovisores en directo. Una sonda cúbica ve el mundo desde el coche (una cara por turno) y una cámara panorámica mira hacia atrás.
import * as T from './lib/three.module.js';
import { LOD } from './core.js';
const opt = { type: T.HalfFloatType, format: T.RGBAFormat, magFilter: T.LinearFilter, minFilter: T.LinearMipmapLinearFilter };
const cube = [0, 1].map(() => new T.WebGLCubeRenderTarget(160, { ...opt, generateMipmaps: true })), back = new T.WebGLRenderTarget(1280, 320, { ...opt, minFilter: T.LinearFilter, depthBuffer: true });
export const PROBE = { tex: { value: cube[0].texture }, k: { value: 0 }, rear: back.texture };
const cc = new T.CubeCamera(.4, 1600, cube[0]), rc = new T.PerspectiveCamera(33, 4, .3, 1800); let face = 0, n = 0, cur = 0;
export function resetProbe() { PROBE.k.value = 0; face = 0; }
// cada: cada cuántos fotogramas toca dibujar algo
export function updateProbe(r, scene, w, group, eye, cockpit, every, hide) {
  if (!every || ++n % every) return; const M = group.matrixWorld, hid = [], off = o => { if (o && o.visible) { o.visible = false; hid.push(o); } };
  off(group); off(w.gM); for (const o of hide) off(o); const nr = w.near3D.value, l0 = LOD.value, au = r.shadowMap.autoUpdate, near = cockpit; if (!near) { w.treeMesh.forEach(off); w.treeNear.forEach(off); w.near3D.value = .01; } r.shadowMap.autoUpdate = false; LOD.value = 1.4;
  if (cockpit) { rc.position.set(0, eye.y + .06, eye.z + .9).applyMatrix4(M); rc.quaternion.setFromRotationMatrix(M).multiply(Y180); rc.updateMatrixWorld(); r.setRenderTarget(back); r.clear(); r.render(scene, rc); }
  else { const rt = cube[1 - cur]; if (cc.coordinateSystem !== r.coordinateSystem) { cc.coordinateSystem = r.coordinateSystem; cc.updateCoordinateSystem(); } if (face === 0) { cc.position.set(0, .75, 0).applyMatrix4(M); cc.updateMatrixWorld(true); } rt.texture.generateMipmaps = face === 5; r.setRenderTarget(rt, face); r.clear(); r.render(scene, cc.children[face]); if (++face === 6) { face = 0; cur = 1 - cur; PROBE.tex.value = rt.texture; PROBE.k.value = 1; } }
  r.setRenderTarget(null); r.shadowMap.autoUpdate = au; w.near3D.value = nr; LOD.value = l0; for (const o of hid) o.visible = true;
}
const Y180 = new T.Quaternion(0, 1, 0, 0);
