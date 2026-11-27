// "View in your room": the assembled model at real size, in the phone's own AR viewer.
// iPhone/iPad: AR Quick Look (USDZ, works from a blob). Android: Google Scene Viewer, which needs an https URL, so the GLB goes to /api/ar first.
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { USDZExporter } from 'three/examples/jsm/exporters/USDZExporter.js';
import type { Plan } from '@shared/types';
import { makeGeometry, makeMaterial, partBox, toEuler } from './assets';

import type { ArSupport } from './arSupport';

/** The assembled model in metres (plans are in cm), standing on y=0, centred. */
export function buildScene(plan: Plan) {
  const scene = new THREE.Scene();
  const root = new THREE.Group();
  root.scale.setScalar(0.01);
  const box = new THREE.Box3();
  for (const p of plan.parts) {
    const mat = makeMaterial(p.material, p.color, p.finish);
    const glass = (mat.userData.baseOpacity ?? 1) < 1;
    mat.transparent = glass; mat.opacity = glass ? 0.35 : 1; // the viewer keeps everything transparent for fades; AR viewers would sort it badly
    const mesh = new THREE.Mesh(makeGeometry(p), mat);
    mesh.name = p.name;
    mesh.position.set(...p.position);
    mesh.rotation.copy(toEuler(p.rotation));
    root.add(mesh);
    box.union(partBox(p));
  }
  if (!box.isEmpty()) root.position.set(-((box.min.x + box.max.x) / 2) * 0.01, -box.min.y * 0.01, -((box.min.z + box.max.z) / 2) * 0.01);
  scene.add(root);
  scene.updateMatrixWorld(true);
  return scene;
}

export const toUSDZ = (plan: Plan) => new USDZExporter().parseAsync(buildScene(plan));
export const toGLB = async (plan: Plan) => (await new GLTFExporter().parseAsync(buildScene(plan), { binary: true })) as ArrayBuffer;

export async function openAR(plan: Plan, kind: Exclude<ArSupport, null>) {
  if (kind === 'ios') {
    const usdz = await toUSDZ(plan);
    const a = document.createElement('a');
    a.rel = 'ar';
    const url = URL.createObjectURL(new Blob([usdz], { type: 'model/vnd.usdz+zip' }));
    a.href = url + '#allowsContentScaling=0'; // true size only: Quick Look never reports a pinch-resize back to us
    a.appendChild(document.createElement('img')); // Quick Look only opens from a link that wraps an image
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return;
  }
  const glb = await toGLB(plan);
  const res = await fetch('/api/ar', { method: 'POST', headers: { 'Content-Type': 'model/gltf-binary' }, body: glb });
  if (!res.ok) throw new Error('העלאת המודל נכשלה');
  const { id } = (await res.json()) as { id: string };
  const file = new URL(`/api/ar/${id}.glb`, location.href).href;
  const fallback = location.href;
  location.href = `intent://arvr.google.com/scene-viewer/1.2?file=${encodeURIComponent(file)}&mode=ar_preferred&resizable=false&title=${encodeURIComponent(plan.title)}`
    + `#Intent;scheme=https;package=com.google.ar.core;action=android.intent.action.VIEW;S.browser_fallback_url=${encodeURIComponent(fallback)};end;`;
}
