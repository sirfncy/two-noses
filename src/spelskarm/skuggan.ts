import * as THREE from 'three';

const vand = new THREE.Matrix4(), hoger = new THREE.Vector3(), upp = new THREE.Vector3(), bak = new THREE.Vector3(), flytt = new THREE.Vector3();

/**
 * Solen följer med hundarna, och skuggorna ritas i rutor på några centimeter. Glider solen fritt byter kanten på varje skugga ruta i varje bild, så att den kryper och flimrar fast saken står still.
 * Därför flyttas solen bara hela rutor åt gången, i sidled och i höjdled sett från solen. Då ligger skuggorna stilla på marken.
 */
export function stadigSkugga({ position, target, shadow }: THREE.DirectionalLight) {
  const { left, right, top, bottom } = shadow.camera;
  vand.lookAt(position, target.position, shadow.camera.up).extractBasis(hoger, upp, bak);
  flytt.set(0, 0, 0);
  for (const [axel, ruta] of [[hoger, (right - left) / shadow.mapSize.x], [upp, (top - bottom) / shadow.mapSize.y]] as const) {
    const s = position.dot(axel);
    flytt.addScaledVector(axel, Math.round(s / ruta) * ruta - s);
  }
  position.add(flytt);
  target.position.add(flytt);
}
