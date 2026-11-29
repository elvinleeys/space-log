import { planetImage, toShape } from '../lib/planet';
import { groupAccent } from '../lib/groupColor';

// 모양별 그림 자리 (시안 값). 기본은 사진 가운데를 원으로 자른다(background-size 230%, 49% 62%)
// panel: 그룹 창 머리 썸네일 (W02 th*) — 고리·탐사선이 칸 밖으로 넘친다
const PANEL: Record<string, string> = {
  basic: 'top-[-18.3%] left-[-63.7%] w-[230%] max-w-none',
  ring: 'top-[-16.5%] left-[-52.2%] h-[136.2%] w-[204.3%] max-w-none',
  nebula: 'inset-[-35%] size-[170%] max-w-none object-contain',
  earth: 'inset-[-3%] size-[106%] max-w-none object-contain',
  probe: 'top-0 left-[-30%] h-full w-[160%] max-w-none object-contain',
};
// swatch: 새 그룹·그룹 수정의 색 칸 (W01 npLooks, 32px 칸 기준) — 고리는 좌우로 조금만, 지구·탐사선은 원 안에 넣고 둘레 띠로 색을 보인다
const SWATCH: Record<string, string> = {
  basic: PANEL.basic,
  ring: 'top-[12.5%] left-[-31.25%] h-3/4 w-[162.5%] max-w-none',
  nebula: 'inset-[-18.75%] size-[137.5%] max-w-none object-contain',
  earth: 'inset-[9.4%] size-[81.2%] object-contain',
  probe: 'inset-[15.6%] size-[68.8%] object-contain',
};

/** 행성 썸네일 (그룹 창 머리, 색 고르기 칸 등) */
export function PlanetThumb({
  shape,
  color,
  isDefault,
  fit = 'panel',
  className = 'size-9',
}: {
  shape: string | null;
  color: string | null;
  isDefault: boolean;
  fit?: 'panel' | 'swatch';
  className?: string;
}) {
  const s = toShape(shape, isDefault);
  const swatch = fit === 'swatch';
  // 고리 색 칸은 사진 원(몸통)을 7px 안쪽에 두고 그 위에 고리 그림을 겹친다 (시안 aInset 7px)
  const ringBody = swatch && s === 'ring';
  const band =
    swatch && (s === 'earth' || s === 'probe')
      ? `ring-[3px] ring-inset ${groupAccent(color, isDefault).ring}`
      : '';
  return (
    <span
      aria-hidden="true"
      className={`relative block flex-none rounded-full ${s === 'basic' ? 'overflow-hidden bg-space' : ''} ${band} ${className}`}
    >
      {ringBody && (
        <span className="absolute inset-[21.9%] overflow-hidden rounded-full bg-space">
          <img
            src={planetImage('basic', color, isDefault)}
            alt=""
            className={`absolute ${PANEL.basic}`}
          />
        </span>
      )}
      <img
        src={planetImage(shape, color, isDefault)}
        alt=""
        className={`absolute ${(swatch ? SWATCH : PANEL)[s]}`}
      />
    </span>
  );
}
