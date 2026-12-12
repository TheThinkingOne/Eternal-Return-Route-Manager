import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { fetchItemDetail, type ItemDetail, type ItemMaterialNode } from "../../api/itemDetailApi";
import "../../styles/item-tooltip.css";

function ItemPicture({ src, name }: { src: string | null; name: string }) {
  const [failed, setFailed] = useState(!src);
  useEffect(() => setFailed(!src), [src]);
  return failed ? <span className="er-tooltip-image-fallback">?</span> :
    <img src={src || undefined} alt={name} loading="lazy" onError={() => setFailed(true)} />;
}

const GRADE_NAMES: Record<string, string> = {
  EPIC: "영웅", LEGENDARY: "전설", LEGEND: "전설", MYTHIC: "초월", TRANSCENDENT: "초월",
  RARE: "희귀", UNCOMMON: "고급", COMMON: "일반",
};

function Material({ material, onFocusMaterial }: {
  material: ItemMaterialNode;
  onFocusMaterial: (value: ItemMaterialNode) => void;
}) {
  const name = material.nameKor || material.nameEn || `재료 #${material.itemCode}`;
  return <span className="er-tooltip-material" tabIndex={0}
    onMouseEnter={() => onFocusMaterial(material)} onFocus={() => onFocusMaterial(material)}
    aria-label={`${name} ${material.quantity}개, 획득 지역 확인`}>
    <span className="er-tooltip-material-pic"><ItemPicture src={material.imageUrl} name={name} /></span>
    <span className="er-tooltip-material-label">{name}</span>
    <b>×{material.quantity}</b>
  </span>;
}

function MaterialRegions({ material }: { material: ItemMaterialNode }) {
  const name = material.nameKor || material.nameEn || `재료 #${material.itemCode}`;
  return <section className="er-tooltip-region-panel" aria-live="polite">
    <strong>{name} · 획득 정보</strong>
    <p>{material.acquisitionHint}</p>
    {material.regions.length ? <div className="er-tooltip-region-tags">
      {material.regions.map(region => <span key={`${region.regionId}-${region.areaCode}`}>{region.name}</span>)}
    </div> : null}
    {material.stats.length > 0 && <div className="er-tooltip-stat-grid er-tooltip-child-stats">
      {material.stats.map((stat, index) => <div key={`${stat.name}-${index}`}><span>{stat.name}</span><b>{stat.value}</b></div>)}
    </div>}
    {material.uniqueEffects.map((effect, index) =>
      <p className="er-tooltip-effect" key={index}>{effect}</p>)}
    {material.materials.length > 0 && <p className="er-tooltip-subrecipe">
      중간 제작 아이템 · 하위 조합: {material.materials.map(m => m.nameKor || m.nameEn || `#${m.itemCode}`).join(" + ")}
      {material.craftYield > 1 ? ` · 제작 1회 ${material.craftYield}개` : ""}
    </p>}
  </section>;
}

function ItemDetailPanel({ itemCode, detail, error, loading }: {
  itemCode: number; detail: ItemDetail | null; error: string | null; loading: boolean;
}) {
  const [material, setMaterial] = useState<ItemMaterialNode | null>(null);
  useEffect(() => setMaterial(null), [itemCode]);
  if (loading) return <div className="er-tooltip-status">아이템 정보를 불러오는 중...</div>;
  if (error) return <div className="er-tooltip-status er-tooltip-error">{error}</div>;
  if (!detail) return null;
  const title = detail.nameKor || detail.nameEn || `아이템 #${detail.itemCode}`;
  return <>
    <div className="er-tooltip-header">
      <div className="er-tooltip-main-image"><ItemPicture src={detail.imageUrl} name={title} /></div>
      <div><strong>{title}</strong><small>{detail.nameEn || `#${detail.itemCode}`}</small>
        <em>{GRADE_NAMES[detail.grade || ""] || detail.grade || "재료"}</em></div>
    </div>
    {detail.stats.length > 0 && <section className="er-tooltip-section">
      <h4>장비 능력치</h4><div className="er-tooltip-stat-grid">
        {detail.stats.map((stat, index) => <div key={`${stat.name}-${index}`}><span>{stat.name}</span><b>{stat.value}</b></div>)}
      </div></section>}
    {detail.uniqueEffects.length > 0 && <section className="er-tooltip-section">
      <h4>고유 효과</h4>{detail.uniqueEffects.map((effect, index) => <p className="er-tooltip-effect" key={index}>{effect}</p>)}
    </section>}
    {detail.baseMaterials.length > 0 && <section className="er-tooltip-section">
      <h4>최하위 제작재료 <small>{detail.baseMaterials.length}종</small></h4>
      <div className="er-tooltip-materials">{detail.baseMaterials.map((m, index) =>
        <Material key={`${m.itemCode}-${index}`} material={m} onFocusMaterial={setMaterial} />)}</div>
      <p className="er-tooltip-help">재료 위에 마우스를 올리면 파밍 지역이 표시됩니다.</p>
    </section>}
    {detail.baseMaterials.length === 0 &&
      <p className="er-tooltip-help">해당 아이템은 등록된 제작식이 없습니다.</p>}
    {material && <MaterialRegions material={material} />}
  </>;
}

// Avoid covering the item selection grid when the pointer only passes over a card.
const HOVER_OPEN_DELAY_MS = 400;

/** Hover/focus popover. Portal prevents clipping by modal scrolling and card overflow. */
export default function ItemHoverTooltip({ itemCode, children, className = "" }: {
  itemCode: number; children: ReactNode; className?: string;
}) {
  const anchor = useRef<HTMLSpanElement>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<CSSProperties>({});
  const [detail, setDetail] = useState<ItemDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const cancelHide = useCallback(() => {
    if (hideTimer.current !== null) {
      clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
  }, []);
  const cancelShow = useCallback(() => {
    if (showTimer.current !== null) {
      clearTimeout(showTimer.current);
      showTimer.current = null;
    }
  }, []);
  const show = useCallback(() => {
    cancelHide();
    const rect = anchor.current?.getBoundingClientRect();
    if (rect) {
      const width = Math.min(418, window.innerWidth - 24);
      const left = rect.right + 6 + width <= window.innerWidth - 12
        ? rect.right + 6 : Math.max(12, rect.left - width - 6);
      const top = Math.max(12, Math.min(rect.top, window.innerHeight - Math.min(630, window.innerHeight * .76) - 12));
      setPosition({ left, top, width });
    }
    setOpen(true);
  }, [cancelHide]);
  const scheduleShow = useCallback(() => {
    cancelHide();
    cancelShow();
    if (!open) {
      showTimer.current = setTimeout(show, HOVER_OPEN_DELAY_MS);
    }
  }, [cancelHide, cancelShow, open, show]);
  const delayHide = useCallback(() => {
    cancelShow(); // A quick pointer pass must never open a tooltip later.
    cancelHide();
    hideTimer.current = setTimeout(() => setOpen(false), 180);
  }, [cancelHide, cancelShow]);

  useEffect(() => () => {
    cancelHide();
    cancelShow();
  }, [cancelHide, cancelShow]);
  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setError(null);
    setDetail(null);
    fetchItemDetail(itemCode)
      .then(result => { if (active) setDetail(result); })
      .catch(() => { if (active) setError("상세 정보를 불러오지 못했습니다. 백엔드 API 배포 상태를 확인해 주세요."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [itemCode, open]);

  return <span ref={anchor} className={`er-tooltip-anchor ${className}`}
      onMouseEnter={scheduleShow} onMouseLeave={delayHide}
      onFocusCapture={scheduleShow} onBlurCapture={delayHide}>
    {children}
    {open && typeof document !== "undefined" && createPortal(
      <div className="er-item-tooltip" role="tooltip" style={position}
        onMouseEnter={cancelHide} onMouseLeave={delayHide}>
        <ItemDetailPanel key={itemCode} itemCode={itemCode} detail={detail} error={error} loading={loading} />
      </div>, document.body)}
  </span>;
}
