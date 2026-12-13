/**
 * 기본 행성(절차적 구) 자리에 교체용 glTF 모델을 붙이는 도우미.
 * 모델은 기본 행성 메시의 "자식"으로 붙고 기본 행성의 재질만 숨긴다. 그래서 화면 코드가 기본 행성에 주던
 * 회전·크기·위치 움직임을 모델이 그대로 따르고, 모델이 없거나 망가지면 기본 행성이 그대로 보인다(오프라인 포함).
 */
import * as THREE from "three";

/** 모델 주소를 받아 장면에 넣을 물체를 돌려주는 함수(테스트에서는 가짜로 바꾼다) */
type LoadModel = (url: string) => Promise<THREE.Object3D>;

// 모델용 조명에 붙이는 이름(한 장면에 한 번만 넣으려고 찾는 표시)
const LIGHT_RIG = "gltf-light-rig";

/**
 * 기본 로더: GLTFLoader와 meshopt 해제기를 필요할 때만 받아 온다(모델이 없는 화면의 번들은 그대로).
 * meshopt 해제기는 JS 안에 들어 있어 바깥 파일·네트워크가 필요 없다. Draco·KTX2 압축은 지원하지 않는다.
 */
const loadGltf: LoadModel = async (url) => {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
    import("three/addons/loaders/GLTFLoader.js"),
    import("three/addons/libs/meshopt_decoder.module.js"),
  ]);
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
  return gltf.scene;
};

/**
 * 모델을 원점 가운데로 옮기고, 경계 구(모델을 감싸는 가장 작은 상자의 대각선 절반) 반지름이 radius가 되게 줄이거나 늘린다.
 * 받아 온 모델은 크기·원점이 제각각이라 기본 행성과 같은 자리·크기로 맞추는 단계다.
 */
export function fitModel(model: THREE.Object3D, radius: number): THREE.Group {
  model.updateMatrixWorld(true);
  const sphere = new THREE.Box3().setFromObject(model).getBoundingSphere(new THREE.Sphere());
  // 모델 자체를 가운데로 옮기고, 크기는 감싸는 그룹에서 바꾼다(모델 안의 변환을 건드리지 않는다).
  model.position.sub(sphere.center);
  const wrapper = new THREE.Group();
  wrapper.add(model);
  // 빈 모델(반지름 0)이면 0으로 나누지 않게 크기를 그대로 둔다.
  if (sphere.radius > 0) wrapper.scale.setScalar(radius / sphere.radius);
  return wrapper;
}

/** 모델이 쓰는 텍스처를 GPU에서 내린다(disposeStage는 도형·재질만 내린다). */
function disposeTextures(object: THREE.Object3D): void {
  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const materials: THREE.Material[] = Array.isArray(child.material)
      ? child.material
      : [child.material];
    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) value.dispose();
      }
    }
  });
}

/** glTF 재질(PBR)은 빛이 있어야 보인다. 기본 행성은 빛이 필요 없는 셰이더라 장면에 빛이 없으므로 한 번만 더한다. */
function ensureLights(scene: THREE.Scene): void {
  if (scene.getObjectByName(LIGHT_RIG)) return;
  const rig = new THREE.Group();
  rig.name = LIGHT_RIG;
  const sun = new THREE.DirectionalLight("#ffffff", 2.4);
  // 기본 행성 셰이더의 빛 방향(왼쪽 위 앞)과 비슷하게 둔다.
  sun.position.set(-4, 3, 5);
  rig.add(new THREE.AmbientLight("#ffffff", 0.9), sun);
  scene.add(rig);
}

/**
 * target(기본 행성 메시) 자리에 url의 모델을 붙인다. url이 없으면 아무것도 하지 않는다.
 * ready: 붙이기(또는 실패해 기본 행성을 남기기)가 끝나면 풀린다. cancel: 화면을 떠날 때 부른다(늦게 온 모델은 붙이지 않고 내린다).
 */
export function attachModel({
  target,
  scene,
  url,
  radius,
  load = loadGltf,
}: {
  target: THREE.Mesh;
  scene: THREE.Scene;
  url: string | undefined;
  radius: number;
  load?: LoadModel;
}): { ready: Promise<void>; cancel: () => void } {
  let cancelled = false;
  let attached: THREE.Object3D | null = null;
  const ready = (async () => {
    if (!url) return;
    try {
      const model = await load(url);
      if (cancelled) {
        disposeTextures(model);
        return;
      }
      attached = fitModel(model, radius);
      target.add(attached);
      ensureLights(scene);
      // 기본 행성의 재질만 숨긴다(target.visible을 끄면 자식인 모델도 함께 숨는다).
      for (const material of Array.isArray(target.material) ? target.material : [target.material])
        material.visible = false;
    } catch (error) {
      // 파일이 망가졌거나 받지 못하면 기본 행성을 그대로 둔다. 원인은 개발자 도구에서 볼 수 있게 남긴다.
      console.warn(`[3d] ${url} 모델을 불러오지 못해 기본 표현을 씁니다.`, error);
    }
  })();
  return {
    ready,
    cancel: () => {
      cancelled = true;
      // 도형·재질은 disposeStage가 장면을 돌며 내리므로 여기서는 텍스처만 내린다.
      if (attached) disposeTextures(attached);
    },
  };
}
