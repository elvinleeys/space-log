// Space 3D 엔진 (three.js). 시안 docs/design/spacelog-prototype.html의 spacelog-3d.js(사진 행성 모드)를 옮겼다.
// 좌표: 그룹 (x, y, z) → 3D (x, -y, -z). 만화풍(toon)·별자리 선·거리 선·밝은 테마는 시안에서 숨긴 기능이라 옮기지 않았다.
// 이름표 등 DOM은 이 파일이 직접 만들고 위치(transform)를 매 프레임 쓴다 (JSX 인라인 style이 아니라 ESLint 규칙과 무관)
import {
  AdditiveBlending,
  AmbientLight,
  Box3,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DirectionalLight,
  Fog,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Raycaster,
  RepeatWrapping,
  Scene,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';

export interface SpacePlanet {
  id: string;
  name: string;
  /** 이름표 단위: 기록, 분류 안 된 기록은 조각 */
  unit: string;
  count: number;
  x: number;
  y: number;
  z: number;
  r: number;
  shape: 'basic' | 'ring' | 'nebula' | 'earth' | 'probe';
  /** 행성 그림 주소 (색을 칠한 파일) */
  image: string;
  /** 기록 점·이름표 숫자 색 */
  accent: string;
}

export interface SpaceData {
  planets: SpacePlanet[];
  /** 그룹 창이 열린 행성. 나머지는 흐리게 */
  focusId: string | null;
  /** 오른쪽 그룹 창 폭만큼 화면 중심을 옮긴다 */
  occ: number;
  /** 방향키를 받을지 (그룹 창·가운데 안내가 있으면 끔) */
  keys: boolean;
  /** 착륙을 막고 행성을 흐리게 (N2: 기록이 하나도 없음) */
  locked: boolean;
  /** 행성 이름표를 보일지 (가운데 안내가 있으면 숨김) */
  labels: boolean;
}

export interface SpaceEngine {
  setData(d: SpaceData): void;
  flyTo(id: string, ms?: number): void;
  overview(ms?: number): void;
  dispose(): void;
}

const ease = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const hash = (i: number, n: number) => {
  const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const SPEED = 560;
const FOV = 50;
// 그림 원본 비율 (docs/design/screen-map.md)
const RING_ASPECT = 614 / 922;
const PROBE_ASPECT = 390 / 828;

// 우주인 그림: 시안의 astro3-* 이름 → public/space/characters
const ASTRO: Record<string, string> = {
  '01': 'front-stand',
  '04': 'side-stand',
  '07': 'back-stand',
  '10': 'front-fly',
  '11': 'side-fly',
  '12': 'back-fly',
  'run-front-a': 'front-walk-a',
  'run-front-b': 'front-walk-b',
  'run-side-a': 'side-walk-a',
  'run-side-b': 'side-walk-b',
  'run-back-a': 'back-walk-a',
  'run-back-b': 'back-walk-b',
  'fly-front': 'front-fly-straight',
  'fly-front-straight': 'front-stop',
  'fly-front-start': 'front-fly-start',
  'fly-front-t1': 'front-fly-tilt-1',
  'fly-front-t2': 'front-fly-tilt-2',
  'fly-front-t3': 'front-fly-tilt-3',
  'fly-back-straight': 'back-fly-straight',
  'tilt-back-02': 'back-tilt-1',
  'tilt-back-03': 'back-tilt-2',
  'tilt-back-04': 'back-tilt-3',
  'tilt-back-05': 'back-tilt-4',
};

const images = new Map<string, Promise<HTMLImageElement>>();
const loadImage = (src: string) => {
  let p = images.get(src);
  if (!p) {
    p = new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error(src));
      i.src = src;
    });
    images.set(src, p);
  }
  return p;
};

/** 행성 그림 → 텍스처. 기본 모양은 시안처럼 사진 가운데를 공 모양(256px)으로 자른다 */
function planetTexture(p: SpacePlanet, im: HTMLImageElement) {
  const c = document.createElement('canvas');
  const g = c.getContext('2d')!;
  if (p.shape === 'basic') {
    const side = im.width / 2.3;
    const sx = (im.width * 0.637) / 2.3;
    const sy = Math.max(
      0,
      (1 - im.width / (2.3 * im.height)) * 0.62 * im.height,
    );
    c.width = c.height = 256;
    g.beginPath();
    g.arc(128, 128, 127, 0, Math.PI * 2);
    g.clip();
    g.drawImage(im, sx, sy, side, side, 0, 0, 256, 256);
  } else {
    c.width = im.width;
    c.height = im.height;
    g.drawImage(im, 0, 0);
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/** WebGL을 쓸 수 있는지 (없으면 List로 돌아간다) */
export function canUseWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export function createSpaceEngine(
  host: HTMLElement,
  cb: { onPick: (id: string) => void; onBg: () => void },
): SpaceEngine {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setClearColor(0x000000, 1);
  const el = renderer.domElement;
  el.className = 'absolute inset-0 block size-full touch-none cursor-grab';
  const labels = document.createElement('div');
  labels.className = 'pointer-events-none absolute inset-0 overflow-hidden';
  host.appendChild(el);
  host.appendChild(labels);

  const scene = new Scene();
  scene.fog = new Fog(0x000000, 1, 20000);
  const fog = scene.fog;
  const camera = new PerspectiveCamera(FOV, 1, 1, 30000);
  scene.add(new AmbientLight(0xffffff, 0.42));
  const sun = new DirectionalLight(0xffffff, 1.15);
  sun.position.set(-1, 0.7, 0.9);
  scene.add(sun);

  const dotTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const g = c.getContext('2d')!;
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(16, 16, 14, 0, Math.PI * 2);
    g.fill();
    return new CanvasTexture(c);
  })();
  const points = (
    n: number,
    at: (i: number) => [number, number, number],
    size: number,
    opacity: number,
    near: boolean,
  ) => {
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) pos.set(at(i), i * 3);
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(pos, 3));
    const pts = new Points(
      geo,
      new PointsMaterial({
        color: 0xffffff,
        size,
        sizeAttenuation: false,
        map: dotTex,
        alphaTest: 0.05,
        transparent: true,
        opacity,
        fog: near,
        depthWrite: false,
      }),
    );
    pts.frustumCulled = false;
    return pts;
  };
  // 먼 별(카메라를 따라다녀 무한히 멀게 보임)과 가까운 먼지(지나가며 시차를 만듦)
  const stars = points(
    840,
    (i) => {
      const u = hash(i, 1) * 2 - 1;
      const th = hash(i, 2) * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      return [9000 * s * Math.cos(th), 9000 * u, 9000 * s * Math.sin(th)];
    },
    1.6,
    0.8,
    false,
  );
  const dust = points(
    310,
    (i) => [
      (hash(i, 3) - 0.5) * 7000,
      (hash(i, 4) - 0.5) * 4200,
      (hash(i, 5) - 0.5) * 7000 - 600,
    ],
    2.6,
    0.5,
    true,
  );
  scene.add(stars, dust);

  const world = new Group();
  scene.add(world);
  type Node = {
    p: SpacePlanet;
    g: Group;
    mesh: Sprite;
    orbit: Group;
    pick: Mesh;
    el: HTMLButtonElement;
    at: Vector3;
    base: number;
    dotMat: MeshBasicMaterial;
    fade: number;
    w?: number;
    h?: number;
    vis?: boolean;
    sx?: number;
    sy?: number;
    pr?: number;
    disc?: number[];
  };
  const nodes = new Map<string, Node>();
  let data: SpaceData = {
    planets: [],
    focusId: null,
    occ: 0,
    keys: true,
    locked: false,
    labels: true,
  };
  let sig = '';
  let disposed = false;
  const cam = {
    pos: new Vector3(0, 0, 1600),
    yaw: 0,
    pitch: 0,
    vel: new Vector3(),
    fov: FOV,
    fly: null as null | {
      t: number;
      ms: number;
      p0: Vector3;
      p1: Vector3;
      y0: number;
      y1: number;
      x0: number;
      x1: number;
      warp: boolean;
    },
  };
  const keys: Record<string, boolean> = {};
  let wheel = 0;
  let sw = 0;
  let sh = 0;
  let occ = 0;
  let blocks: number[][] = [];
  let tick = 0;
  const P = (p: SpacePlanet) => new Vector3(p.x, -p.y, -p.z);
  const angles = (from: Vector3, to: Vector3) => {
    const d = to.clone().sub(from).normalize();
    return {
      yaw: Math.atan2(-d.x, -d.z),
      pitch: Math.asin(Math.max(-1, Math.min(1, d.y))),
    };
  };

  const free = (g: Group) => {
    g.traverse((o) => {
      const m = o as Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as MeshBasicMaterial | undefined;
      if (mat) {
        mat.map?.dispose();
        mat.dispose();
      }
    });
    while (g.children.length) g.remove(g.children[0]);
  };

  // 우주인: 카메라 앞에서 날아다니는 실사 캐릭터 (앞·옆·뒤 × 서기·걷기·날기). 왼쪽은 옆 그림을 좌우로 뒤집는다
  let roam = false;
  const homePos = new Vector3(0, 0, 400);
  const player = (() => {
    const root = new Group();
    const S = 7.6;
    const H = 3.8;
    const Wd = (H * 1199) / 1312;
    const LD = new TextureLoader();
    const puffs: { m: Sprite; life: number }[] = [];
    let puffIdx = 0;
    const tex = (n: string) => {
      const t = LD.load(`/space/characters/astronaut-${ASTRO[n]}.webp`);
      t.colorSpace = SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    };
    const flip = (n: string) => {
      const t = tex(n);
      t.wrapS = RepeatWrapping;
      t.repeat.x = -1;
      t.offset.x = 1;
      return t;
    };
    const FR: Record<string, string[]> = {
      front: ['01', 'run-front-a', 'run-front-b', '10'],
      side: ['04', 'run-side-a', 'run-side-b', '11'],
      back: ['07', 'run-back-a', 'run-back-b', '12'],
    };
    const TX: Record<string, Texture> = {};
    Object.keys(FR).forEach((d) =>
      FR[d].forEach((n, i) => {
        TX[d + i] = tex(n);
        if (d === 'side') TX['sideL' + i] = flip(n);
      }),
    );
    // 날기 그림은 원래 기운 방향이 있다: 앞은 오른쪽, 뒤는 왼쪽 → 반대로 갈 때 좌우 반전
    TX.frontF3 = flip('10');
    TX.backF3 = flip('12');
    ['02', '03', '04', '05'].forEach((n, i) => {
      TX['tb' + i] = tex('tilt-back-' + n);
      TX['tbL' + i] = flip('tilt-back-' + n);
    });
    TX.backS3 = tex('fly-back-straight');
    TX.frontS3 = tex('fly-front');
    TX.frontS3.userData = { asp: 1312 / 1199 };
    TX.frontStop = tex('fly-front-straight');
    TX.frontStopL = flip('fly-front-straight');
    TX.frontS0 = tex('fly-front-start');
    ['t1', 't2', 't3'].forEach((n, i) => {
      TX['tf' + (i + 1)] = tex('fly-front-' + n);
      TX['tfL' + (i + 1)] = flip('fly-front-' + n);
    });
    let fsT = 0;
    let tr = 0;
    let fs = -1;
    let fsW = 0;
    let straight = true;
    let stW = 0;
    const ASP = 1024 / 1120;
    let stepT = 0;
    let step = 0;
    const mat = new SpriteMaterial({
      map: TX.front0,
      transparent: true,
      alphaTest: 0.04,
      depthWrite: false,
    });
    const spr = new Sprite(mat);
    spr.scale.set(H * ASP, H, 1);
    spr.position.y = 0.7;
    root.add(spr);
    let mode = 0;
    let want = 'front0';
    let wantT = 0;
    let prevMode = 0;
    let stopT = 0;
    let lat = 0;
    const gc = document.createElement('canvas');
    gc.width = gc.height = 64;
    {
      const g = gc.getContext('2d')!;
      const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      rg.addColorStop(0, 'rgba(207,227,255,1)');
      rg.addColorStop(0.4, 'rgba(207,227,255,0.35)');
      rg.addColorStop(1, 'rgba(207,227,255,0)');
      g.fillStyle = rg;
      g.fillRect(0, 0, 64, 64);
    }
    const glowMat = new SpriteMaterial({
      map: new CanvasTexture(gc),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    const glow = new Sprite(glowMat);
    glow.scale.set(1.6, 1.6, 1);
    glow.position.y = -0.2;
    root.add(glow);
    root.scale.setScalar(S);
    const puffTex = new CanvasTexture(gc);
    for (let i = 0; i < 40; i++) {
      const m = new Sprite(
        new SpriteMaterial({
          map: puffTex,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: AdditiveBlending,
        }),
      );
      m.visible = false;
      scene.add(m);
      puffs.push({ m, life: 0 });
    }
    scene.add(root);
    let placed = false;
    let blend = 0;
    let hd = 0;
    let cur = 'front0';
    const tgt = new Vector3();
    const f = new Vector3();
    return {
      root,
      update(
        dt: number,
        tm: number,
        vel: Vector3,
        kIn: number,
        camPos: Vector3,
        camYaw: number,
        camPitch: number,
        roamOn: boolean,
        home: Vector3,
      ) {
        f.set(
          -Math.sin(camYaw) * Math.cos(camPitch),
          Math.sin(camPitch),
          -Math.cos(camYaw) * Math.cos(camPitch),
        );
        tgt.copy(camPos).addScaledVector(f, 96);
        tgt.y -= 15;
        if (!placed) {
          blend = roamOn ? 1 : 0;
          hd = camYaw + Math.PI;
          placed = true;
        } else blend += ((roamOn ? 1 : 0) - blend) * (1 - Math.exp(-dt * 5));
        root.position.copy(home).lerp(tgt, blend);
        const k = Math.min(kIn, 1);
        let dy =
          (vel.length() > 20 ? Math.atan2(vel.x, vel.z) : camYaw + Math.PI) -
          hd;
        dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        hd += dy * (1 - Math.exp(-8 * dt));
        const dx = Math.sin(hd);
        const dz = Math.cos(hd);
        const toCam = dx * Math.sin(camYaw) + dz * Math.cos(camYaw);
        const right = dx * Math.cos(camYaw) - dz * Math.sin(camYaw);
        // 상태 전환에 여유를 둬 경계에서 깜빡이지 않게: 0 서기 · 1 걷기 · 2 날기
        if (mode === 2) {
          if (k < 0.38) mode = k > 0.1 ? 1 : 0;
        } else if (mode === 1) {
          if (k > 0.62) mode = 2;
          else if (k < 0.06) mode = 0;
        } else if (k > 0.62) mode = 2;
        else if (k > 0.14) mode = 1;
        // 좌우는 지금 움직이는 방향으로 0.06초 안에 정한다
        let flipNow = false;
        {
          const vl = vel.length();
          const rv =
            vl > 20
              ? (vel.x * Math.cos(camYaw) - vel.z * Math.sin(camYaw)) / vl
              : right;
          const w = rv < -0.3 ? 1 : rv > 0.3 ? -1 : fs;
          if (w !== fs) {
            fsW += dt;
            if (fsW > 0.06) {
              fs = w;
              fsW = 0;
              flipNow = true;
            }
          } else fsW = 0;
        }
        // 좌우로 꺾지 않고 곧게 날 때는 대칭 자세. 0.3초 넘게 유지될 때만 바꾼다
        {
          const wantS = straight
            ? Math.abs(right) < 0.4
            : Math.abs(right) < 0.22;
          if (wantS !== straight) {
            stW += dt;
            if (stW > 0.3) {
              straight = wantS;
              stW = 0;
            }
          } else stW = 0;
        }
        const ang = Math.atan2(right * (mode ? 2.2 : 1), toCam);
        const a = Math.abs(ang);
        const L = fs === 1;
        const base =
          a < Math.PI * 0.3 ? 'front' : a > Math.PI * 0.7 ? 'back' : 'side';
        if (mode === 1) {
          stepT += dt * (1.6 + k * 1.8);
          if (stepT >= 1) {
            stepT -= 1;
            step ^= 1;
          }
        } else {
          stepT = 0;
          step = 0;
        }
        const flipFly =
          mode === 2 &&
          ((base === 'front' && fs === -1) || (base === 'back' && fs === 1));
        // 앞모습으로 곧게 날기 시작하면 0.6초 동안 팔 벌린 자세
        fsT = mode === 2 && base === 'front' && straight ? fsT + dt : 0;
        const ar = Math.abs(right);
        const lvl = ar < 0.6 ? 1 : ar < 0.85 ? 2 : 3;
        const diag = (fs === 1 ? 'tbL' : 'tb') + lvl;
        // 앞모습으로 날다 멈추면 0.5초 동안 멈추는 자세
        if (prevMode === 2 && mode < 2 && base === 'front') stopT = 0.5;
        else if (mode === 2 || base !== 'front') stopT = 0;
        else stopT = Math.max(0, stopT - dt);
        prevMode = mode;
        const pick =
          stopT > 0
            ? fs === -1
              ? 'frontStopL'
              : 'frontStop'
            : mode === 2 && base === 'back'
              ? straight
                ? 'backS3'
                : diag
              : mode === 2 && base === 'front'
                ? straight
                  ? fsT < 0.6
                    ? 'frontS0'
                    : 'frontS3'
                  : (fs === 1 ? 'tfL' : 'tf') + lvl
                : (base === 'side' && L
                    ? 'sideL'
                    : flipFly
                      ? base + 'F'
                      : base) + (mode === 2 ? 3 : mode === 1 ? 1 + step : 0);
        // 방향·상태가 바뀌어도 잠시 유지될 때만 그림을 바꾼다 (걸음 교대는 바로)
        if (pick !== want) {
          want = pick;
          wantT = 0;
        } else wantT += dt;
        const stepOnly =
          cur.replace(/\d$/, '') === pick.replace(/\d$/, '') &&
          /[12]$/.test(cur) &&
          /[12]$/.test(pick);
        if (pick !== cur && TX[pick] && (stepOnly || flipNow || wantT > 0.25)) {
          cur = pick;
          mat.map = TX[pick];
          mat.needsUpdate = true;
        }
        // 걷기↔날기 사이 뒷모습 전환 그림 4장
        {
          const tgtTr = mode === 2 ? 1 : 0;
          const rate = tgtTr > tr ? 2 : 2.5;
          tr +=
            Math.sign(tgtTr - tr) * Math.min(Math.abs(tgtTr - tr), dt * rate);
          if (base === 'back' && !straight && tr > 0.02 && tr < 0.98) {
            const fi = Math.min(3, Math.floor(tr * 4));
            const nm = (fs !== 1 ? 'tb' : 'tbL') + fi;
            if (cur !== nm) {
              cur = nm;
              mat.map = TX[nm];
              mat.needsUpdate = true;
            }
          }
        }
        const asp =
          (mat.map?.userData as { asp?: number } | undefined)?.asp ?? ASP;
        const flying = mode === 2;
        const side = (base === 'side' ? 1 : 0) * (L ? -1 : 1);
        spr.position.y =
          0.7 +
          Math.sin(tm * (mode === 1 ? 4.4 : 1.8)) *
            (mode === 1 ? 0.05 : 0.12) *
            (1 - k * 0.5);
        {
          const sp = Math.hypot(vel.x, vel.z);
          const l =
            sp > 1
              ? (vel.x * Math.cos(camYaw) - vel.z * Math.sin(camYaw)) / sp
              : 0;
          lat += (l * k - lat) * (1 - Math.exp(-2.5 * dt));
          const roll = -lat * (flying ? 0.1 : 0.12);
          mat.rotation +=
            (roll + Math.sin(tm * 1.3) * 0.04 - mat.rotation) *
            (1 - Math.exp(-6 * dt));
          spr.position.x = lat * 0.05;
          spr.scale.x =
            (asp === ASP ? Wd : H * asp) * (1 - Math.abs(lat) * 0.04);
        }
        glowMat.opacity = Math.min(0.55, k * 0.7);
        if (k > 0.25 && Math.random() < k * 0.9) {
          const pf = puffs[puffIdx++ % 40];
          pf.life = 1;
          pf.m.visible = true;
          pf.m.position.copy(root.position);
          pf.m.position.y -= 0.4 * S;
          pf.m.position.x -= side * 0.6 * S;
        }
        puffs.forEach((pf) => {
          if (pf.life <= 0) return;
          pf.life -= dt * 1.8;
          pf.m.material.opacity = Math.max(pf.life, 0) * 0.28;
          pf.m.scale.setScalar((0.35 + (1 - pf.life) * 0.9) * S);
          if (pf.life <= 0) pf.m.visible = false;
        });
      },
    };
  })();

  function rebuild() {
    free(world);
    labels.innerHTML = '';
    nodes.clear();
    data.planets.forEach((p, idx) => {
      const g = new Group();
      g.position.copy(P(p));
      const dim = (p.count ? 1 : 0.7) * (data.locked ? 0.45 : 1);
      const mat = new SpriteMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new Sprite(mat);
      // 그림이 오면 끼운다 (그 전에는 보이지 않음)
      loadImage(p.image)
        .then((im) => {
          if (disposed || !nodes.has(p.id)) return;
          mat.map = planetTexture(p, im);
          mat.opacity = dim * (nodes.get(p.id)?.fade ?? 1);
          mat.needsUpdate = true;
        })
        .catch(() => {});
      if (p.shape === 'ring') {
        const wd = (p.r * 2) / 0.492;
        mesh.scale.set(wd, wd * RING_ASPECT, 1);
        mesh.center.set(0.501, 0.512);
      } else if (p.shape === 'nebula') mesh.scale.set(p.r * 4.2, p.r * 4.2, 1);
      else if (p.shape === 'earth') mesh.scale.set(p.r * 2.12, p.r * 2.12, 1);
      else if (p.shape === 'probe') {
        const wd = p.r * 3.4;
        mesh.scale.set(wd, wd * PROBE_ASPECT, 1);
      } else mesh.scale.set(p.r * 2, p.r * 2, 1);
      g.add(mesh);
      // 기록 = 그룹 둘레를 도는 점 (최대 12개)
      const orbit = new Group();
      orbit.rotation.set(1.15, 0, 0.35 + hash(idx, 7));
      const n = Math.min(12, p.count);
      const dotMat = new MeshBasicMaterial({
        color: p.accent,
        transparent: true,
      });
      const k = p.shape === 'ring' ? 2.5 : 1.45;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const rr = p.r * (k + hash(i, idx) * 0.45);
        const d = new Mesh(
          new SphereGeometry(Math.max(2.5, p.r * 0.045), 8, 8),
          dotMat,
        );
        d.position.set(Math.cos(a) * rr, Math.sin(a) * rr, 0);
        orbit.add(d);
      }
      g.add(orbit);
      const pick = new Mesh(
        new SphereGeometry(p.r * (p.shape === 'nebula' ? 1.4 : 1.15), 12, 8),
        new MeshBasicMaterial({ visible: false }),
      );
      pick.userData.id = p.id;
      g.add(pick);
      world.add(g);

      const lb = document.createElement('button');
      lb.type = 'button';
      lb.className =
        'pointer-events-auto absolute top-0 left-0 flex cursor-pointer flex-col items-center gap-0.5 px-2 py-1 disabled:cursor-default';
      lb.disabled = data.locked;
      lb.style.transform = 'translate(-9999px,0)';
      const a = document.createElement('span');
      a.textContent = p.name;
      a.className = 'text-caption font-semibold whitespace-nowrap text-fg';
      const b = document.createElement('span');
      b.textContent = `${p.unit} ${p.count}`;
      b.className = 'text-tiny tabular-nums';
      b.style.color = p.accent;
      lb.append(a, b);
      lb.setAttribute(
        'aria-label',
        `${p.name}, ${p.unit} ${p.count}개. 눌러서 착륙`,
      );
      lb.onpointerdown = (e) => e.stopPropagation();
      lb.onclick = (e) => {
        e.stopPropagation();
        cb.onPick(p.id);
      };
      labels.appendChild(lb);
      nodes.set(p.id, {
        p,
        g,
        mesh,
        orbit,
        pick,
        el: lb,
        at: g.position,
        base: dim,
        dotMat,
        fade: 1,
      });
    });
  }

  function pose(
    pos: Vector3,
    a: { yaw: number; pitch: number },
    ms: number,
    warp: boolean,
  ) {
    cam.vel.set(0, 0, 0);
    if (!ms) {
      cam.pos.copy(pos);
      cam.yaw = a.yaw;
      cam.pitch = a.pitch;
      cam.fly = null;
      return;
    }
    let dy = a.yaw - cam.yaw;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    cam.fly = {
      t: 0,
      ms,
      p0: cam.pos.clone(),
      p1: pos.clone(),
      y0: cam.yaw,
      y1: cam.yaw + dy,
      x0: cam.pitch,
      x1: a.pitch,
      warp,
    };
  }
  function flyTo(id: string, ms = 1100) {
    const p = data.planets.find((x) => x.id === id);
    if (!p) return;
    roam = true;
    const C = P(p);
    const dist = p.r * 4.4 + 140;
    const dir = cam.pos.clone().sub(C);
    dir.y *= 0.25;
    if (dir.lengthSq() < 1) dir.set(0, 0, 1);
    dir
      .normalize()
      .lerp(new Vector3(0, 0.12, 1), 0.6)
      .normalize();
    const pos = C.clone().addScaledVector(dir, dist);
    pose(pos, angles(pos, C), ms, true);
  }
  function overview(ms = 1100) {
    roam = false;
    const ps = data.planets;
    if (!ps.length) {
      pose(new Vector3(0, 0, 1600), { yaw: 0, pitch: 0 }, ms, false);
      return;
    }
    const lo = new Vector3(Infinity, Infinity, Infinity);
    const hi = new Vector3(-Infinity, -Infinity, -Infinity);
    ps.forEach((p) => {
      const c = P(p);
      const r = p.r * 2;
      lo.min(c.clone().subScalar(r));
      hi.max(c.clone().addScalar(r));
    });
    const c = lo.clone().add(hi).multiplyScalar(0.5);
    const ex = hi.x - lo.x;
    const ey = hi.y - lo.y;
    const asp =
      Math.max(200, (host.clientWidth || 16) - (data.occ || 0)) /
      (host.clientHeight || 9);
    const D =
      ((Math.max(ex / asp, ey) * 0.5) / Math.tan((FOV * Math.PI) / 360)) *
        1.15 +
      200;
    const pos = new Vector3(c.x, c.y + ey * 0.08, hi.z + D);
    homePos.set(c.x, lo.y - 30, hi.z + 140);
    pose(pos, angles(pos, c), ms, false);
  }

  const fwd = new Vector3();
  const right = new Vector3();
  const want = new Vector3();
  const up = new Vector3(0, 1, 0);
  const tmp = new Vector3();
  const tmp2 = new Vector3();
  let last = performance.now();
  let raf = 0;
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (disposed) return;
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    if (w !== sw || h !== sh) {
      sw = w;
      sh = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
    }
    let warp = 0;
    if (cam.fly) {
      const f = cam.fly;
      f.t = Math.min(1, f.t + (dt * 1000) / f.ms);
      const k = ease(f.t);
      cam.pos.lerpVectors(f.p0, f.p1, k);
      cam.yaw = f.y0 + (f.y1 - f.y0) * k;
      cam.pitch = f.x0 + (f.x1 - f.x0) * k;
      if (f.warp) warp = Math.sin(Math.PI * f.t);
      if (f.t >= 1) cam.fly = null;
      wheel = 0;
    } else {
      fwd.set(
        -Math.sin(cam.yaw) * Math.cos(cam.pitch),
        Math.sin(cam.pitch),
        -Math.cos(cam.yaw) * Math.cos(cam.pitch),
      );
      right.crossVectors(fwd, up).normalize();
      want.set(0, 0, 0);
      if (data.keys) {
        if (keys.arrowup) want.add(fwd);
        if (keys.arrowdown) want.sub(fwd);
        if (keys.arrowright) want.add(right);
        if (keys.arrowleft) want.sub(right);
        if (keys[' ']) want.y += 1;
        if (keys.shift) want.y -= 1;
      }
      if (want.lengthSq()) want.normalize().multiplyScalar(SPEED);
      cam.vel.lerp(want, 1 - Math.exp(-dt * 4));
      if (wheel) {
        cam.vel.addScaledVector(fwd, wheel);
        wheel = 0;
      }
      cam.pos.addScaledVector(cam.vel, dt);
    }
    // 시야각: 빠를수록, 날아갈수록 넓어진다
    const target =
      FOV + Math.min(1.6, cam.vel.length() / SPEED) * 14 + warp * 30;
    cam.fov += (target - cam.fov) * (1 - Math.exp(-dt * 6));
    camera.fov = cam.fov;
    occ += ((data.occ || 0) - occ) * (1 - Math.exp(-dt * 5));
    camera.setViewOffset(w, h, occ / 2, 0, w, h);
    camera.position.copy(cam.pos);
    camera.rotation.set(cam.pitch, cam.yaw, 0, 'YXZ');
    camera.updateMatrixWorld();
    stars.position.copy(cam.pos);
    {
      const f = cam.fly;
      if (f)
        tmp2
          .copy(f.p1)
          .sub(f.p0)
          .normalize()
          .multiplyScalar(SPEED * Math.sin(Math.PI * f.t));
      else tmp2.copy(cam.vel);
      player.update(
        dt,
        now / 1000,
        tmp2,
        tmp2.length() / SPEED,
        cam.pos,
        cam.yaw,
        cam.pitch,
        roam,
        homePos,
      );
    }
    nodes.forEach((n) => {
      n.orbit.rotation.z += dt * 0.22;
      const wantF = data.focusId && n.p.id !== data.focusId ? 0.55 : 1;
      if (Math.abs(n.fade - wantF) > 0.004) {
        n.fade += (wantF - n.fade) * Math.min(1, dt * 6);
        if (n.mesh.material.map) n.mesh.material.opacity = n.base * n.fade;
        n.dotMat.opacity = n.fade;
      }
    });
    let dmin = Infinity;
    let dmax = 0;
    nodes.forEach((n) => {
      const d = cam.pos.distanceTo(n.at);
      if (d < dmin) dmin = d;
      if (d > dmax) dmax = d;
    });
    if (dmax) {
      fog.near = dmin * 0.9;
      fog.far = fog.near + Math.max(400, dmax - fog.near) / 0.55;
    }
    renderer.render(scene, camera);
    placeLabels(w, h);
  }

  // 이름표: 화면 위 UI(버튼·창·목록)와 우주인, 다른 행성을 피해 위쪽에 둔다. 막히면 숨긴다
  function placeLabels(w: number, h: number) {
    if (!(tick++ % 15)) {
      const hr = host.getBoundingClientRect();
      blocks = [];
      host.ownerDocument
        .querySelectorAll(
          'button, aside, header, nav, [role=dialog], [role=status]',
        )
        .forEach((x) => {
          if (x === host || host.contains(x) || x.contains(host)) return;
          if (
            x.checkVisibility &&
            !x.checkVisibility({
              opacityProperty: true,
              visibilityProperty: true,
            })
          )
            return;
          const r = x.getBoundingClientRect();
          if (
            r.width < 2 ||
            r.height < 2 ||
            r.right < hr.left ||
            r.left > hr.right ||
            r.bottom < hr.top ||
            r.top > hr.bottom ||
            r.width * r.height > hr.width * hr.height * 0.6
          )
            return;
          blocks.push([
            r.left - hr.left,
            r.top - hr.top,
            r.right - hr.left,
            r.bottom - hr.top,
          ]);
        });
    }
    let pBlock: number[] | null = null;
    const bb = new Box3().setFromObject(player.root);
    if (!bb.isEmpty()) {
      let x0 = 1e9;
      let y0 = 1e9;
      let x1 = -1e9;
      let y1 = -1e9;
      let ok = false;
      let behind = false;
      for (let k = 0; k < 8; k++) {
        const p = new Vector3(
          k & 1 ? bb.max.x : bb.min.x,
          k & 2 ? bb.max.y : bb.min.y,
          k & 4 ? bb.max.z : bb.min.z,
        ).project(camera);
        if (p.z > 1 || p.z < -1) {
          behind = true;
          continue;
        }
        ok = true;
        const sx = ((p.x + 1) / 2) * w;
        const sy = ((1 - p.y) / 2) * h;
        x0 = Math.min(x0, sx);
        y0 = Math.min(y0, sy);
        x1 = Math.max(x1, sx);
        y1 = Math.max(y1, sy);
      }
      if (
        ok &&
        !behind &&
        x1 > 0 &&
        y1 > 0 &&
        x0 < w &&
        y0 < h &&
        (x1 - x0) * (y1 - y0) < w * h * 0.4
      )
        pBlock = [x0 - 6, y0 - 6, x1 + 6, y1 + 6];
    }
    const placed = pBlock ? blocks.concat([pBlock]) : blocks.slice();
    const hide = (x: HTMLElement) => {
      x.style.transform = 'translate(-9999px,0)';
    };
    const cut = (r: number[], q: number[]) =>
      r[0] < q[2] - 2 && r[2] > q[0] + 2 && r[1] < q[3] - 2 && r[3] > q[1] + 2;
    const clash = (r: number[]) => placed.some((q) => cut(r, q));
    const list = [...nodes.values()].sort(
      (a, b) =>
        cam.pos.distanceToSquared(a.at) - cam.pos.distanceToSquared(b.at),
    );
    const limit = w - (data.occ || 0) - 8;
    const pxK = h / 2 / Math.tan((camera.fov * Math.PI) / 360);
    list.forEach((n) => {
      tmp.copy(n.at).project(camera);
      n.vis = tmp.z <= 1 && tmp.z >= -1;
      n.sx = (tmp.x * 0.5 + 0.5) * w;
      n.sy = (-tmp.y * 0.5 + 0.5) * h;
      n.pr = (n.p.r / Math.max(1, cam.pos.distanceTo(n.at))) * pxK;
    });
    list.forEach((n, i) => {
      if (!data.labels || !n.vis || n.p.id === data.focusId || n.sx! > limit)
        return hide(n.el);
      if (!n.w) {
        n.w = n.el.offsetWidth;
        n.h = n.el.offsetHeight;
      }
      const v = n.pr! * (n.p.shape === 'ring' ? 1.35 : 1.08);
      const x = n.sx! - n.w / 2;
      const y = n.sy! - v - 6 - n.h!;
      const r = [x, y, x + n.w, y + n.h!];
      const near = list.slice(0, i);
      if (
        r[3] < 0 ||
        r[1] > h ||
        r[2] < 0 ||
        r[0] > limit + 8 ||
        clash(r) ||
        near.some(
          (m) =>
            m.vis &&
            cut(r, [
              m.sx! - m.pr!,
              m.sy! - m.pr!,
              m.sx! + m.pr!,
              m.sy! + m.pr!,
            ]),
        )
      )
        return hide(n.el);
      placed.push(r);
      n.el.style.transform = `translate(${r[0].toFixed(1)}px,${r[1].toFixed(1)}px)`;
      const f = Math.max(
        0,
        Math.min(
          1,
          (cam.pos.distanceTo(n.at) - fog.near) / (fog.far - fog.near),
        ),
      );
      n.el.style.opacity = Math.max(0.72, 1 - f * 0.5).toFixed(2);
    });
  }

  // 입력: 드래그 = 시점 회전, 휠 = 앞뒤 이동, 누르기 = 행성 고르기
  const ray = new Raycaster();
  let drag: null | {
    x: number;
    y: number;
    sx: number;
    sy: number;
    moved: boolean;
  } = null;
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    drag = {
      x: e.clientX,
      y: e.clientY,
      sx: e.clientX,
      sy: e.clientY,
      moved: false,
    };
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      // 캡처가 안 돼도 끌기는 동작한다
    }
    el.classList.replace('cursor-grab', 'cursor-grabbing');
  };
  const move = (e: PointerEvent) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 4)
      drag.moved = true;
    if (!drag.moved) return;
    cam.fly = null;
    cam.yaw += dx * 0.0035;
    cam.pitch = Math.max(-1.3, Math.min(1.3, cam.pitch + dy * 0.0035));
  };
  const upH = (e: PointerEvent) => {
    if (!drag) return;
    const d = drag;
    drag = null;
    el.classList.replace('cursor-grabbing', 'cursor-grab');
    if (d.moved) return;
    const r = el.getBoundingClientRect();
    ray.setFromCamera(
      new Vector2(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        -((e.clientY - r.top) / r.height) * 2 + 1,
      ),
      camera,
    );
    const hit = ray.intersectObjects(
      [...nodes.values()].map((n) => n.pick),
      false,
    )[0];
    if (hit && !data.locked) cb.onPick(hit.object.userData.id as string);
    else cb.onBg();
  };
  const cancel = () => {
    drag = null;
  };
  const wheelH = (e: WheelEvent) => {
    e.preventDefault();
    e.stopPropagation();
    cam.fly = null;
    roam = true;
    wheel += -e.deltaY * 6;
  };
  const keyName = (e: KeyboardEvent) =>
    e.key === 'Shift' ? 'shift' : (e.key || '').toLowerCase();
  const kd = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement | null;
    if (
      !data.keys ||
      /INPUT|TEXTAREA|SELECT/.test(t?.tagName ?? '') ||
      t?.isContentEditable ||
      e.metaKey ||
      e.ctrlKey ||
      e.altKey
    )
      return;
    const k = keyName(e);
    if (k === 'e') {
      if (data.locked) return;
      let best: { d: number; id: string } | null = null;
      fwd.set(
        -Math.sin(cam.yaw) * Math.cos(cam.pitch),
        Math.sin(cam.pitch),
        -Math.cos(cam.yaw) * Math.cos(cam.pitch),
      );
      nodes.forEach((n) => {
        const v = n.at.clone().sub(cam.pos);
        const d = v.length();
        if (v.dot(fwd) > 0 && (!best || d < best.d)) best = { d, id: n.p.id };
      });
      if (best) cb.onPick((best as { id: string }).id);
      return;
    }
    if (
      [
        'arrowup',
        'arrowleft',
        'arrowdown',
        'arrowright',
        ' ',
        'shift',
      ].includes(k)
    ) {
      // 버튼에 포커스가 있을 때 Space가 버튼을 누르지 않게 막는다
      keys[k] = true;
      cam.fly = null;
      roam = true;
      if (k !== 'shift') e.preventDefault();
    }
  };
  const ku = (e: KeyboardEvent) => {
    keys[keyName(e)] = false;
  };
  const blur = () => {
    Object.keys(keys).forEach((k) => {
      keys[k] = false;
    });
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', upH);
  el.addEventListener('pointercancel', cancel);
  el.addEventListener('wheel', wheelH, { passive: false });
  window.addEventListener('keydown', kd);
  window.addEventListener('keyup', ku);
  window.addEventListener('blur', blur);
  raf = requestAnimationFrame(frame);

  return {
    setData(d) {
      data = d;
      const s2 = JSON.stringify([d.planets, d.locked]);
      if (s2 !== sig) {
        sig = s2;
        rebuild();
      }
      if (!d.keys) blur();
    },
    flyTo,
    overview,
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      window.removeEventListener('blur', blur);
      free(world);
      renderer.dispose();
      el.remove();
      labels.remove();
    },
  };
}
