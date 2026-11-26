import * as THREE from 'three';
import { loadSeguradoraAgriAsset, disposeSeguradoraAgriAsset } from '../seguradora/loadSeguradoraAgriAsset';

// Também carrega o Trator MAX quando o caso veio de um episódio gravado com ele.
export async function loadLabHarvester(signal: AbortSignal, equipmentId: 'harvester' | 'max-tractor' = 'harvester'): Promise<{
  root: THREE.Object3D;
  wheels: THREE.Object3D[];
  pivotY: number;
  dispose(): void;
} | null> {
  let model: THREE.Object3D | null = null;
  try {
    if (signal.aborted) return null;
    model = await loadSeguradoraAgriAsset(equipmentId, signal);
    if (!model) return null;
    if (signal.aborted) { disposeSeguradoraAgriAsset(model); return null; }
    // The loader already faces +X and grounds the model. Preserve its transform
    // when LabScene assigns root.position.y = -pivotY.
    const root = new THREE.Group();
    root.name = `lab-${equipmentId}`;
    root.add(model);
    const box = new THREE.Box3().setFromObject(root);
    const pivotY = -box.min.y; // Zero after the loader's ground normalization.
    const wheels: THREE.Object3D[] = [];
    model.traverse(object => { if (/wheel|roda/i.test(object.name)) wheels.push(object); });
    const asset = model;
    return { root, wheels, pivotY, dispose() { disposeSeguradoraAgriAsset(asset); } };
  } catch {
    if (model) disposeSeguradoraAgriAsset(model);
    return null;
  }
}
