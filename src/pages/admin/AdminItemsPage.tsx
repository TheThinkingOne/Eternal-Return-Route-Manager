import { useState } from "react";
import type { FormEvent } from "react";

import {
  craftItemTypes,
  equipItemSlots,
  itemGrades,
  itemTypes,
  upsertAdminCraftItem,
  upsertAdminEquipItem,
  weaponTypes,
} from "../../api/adminApi";

import type {
  AdminCraftItemUpsertRequest,
  AdminEquipItemUpsertRequest,
  AdminItemUpsertResponse,
} from "../../api/adminApi";

const emptyCraft: AdminCraftItemUpsertRequest = {
  itemCode: 0,
  itemGrade: "COMMON",
  craftItemEngName: "",
  craftItemKorName: "",
  itemSlug: "",
  craftItemType: "FIELD_DROP",
  itemType: "MATERIAL",
  makeMaterial1: null,
  makeMaterial2: null,
};

const emptyEquip: AdminEquipItemUpsertRequest = {
  itemCode: 0,
  itemGrade: "COMMON",
  itemNameEn: "",
  itemNameKr: "",
  itemSlug: "",
  equipItemSlot: "WEAPON",
  weaponType: "DIRECT_FIRE",
  apiWeaponType: "",
  makeMaterial1: null,
  makeMaterial2: null,
};

function toNumberOrNull(value: string): number | null {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export default function AdminItemsPage() {
  const [tab, setTab] = useState<"craft" | "equip">("craft");
  const [craft, setCraft] = useState<AdminCraftItemUpsertRequest>(emptyCraft);
  const [equip, setEquip] = useState<AdminEquipItemUpsertRequest>(emptyEquip);
  const [result, setResult] = useState<AdminItemUpsertResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleCraftSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await upsertAdminCraftItem({
        ...craft,
        itemSlug: craft.itemSlug || null,
        makeMaterial1: craft.makeMaterial1 || null,
        makeMaterial2: craft.makeMaterial2 || null,
      });
      setResult(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : "재료 아이템 저장 실패");
    } finally {
      setLoading(false);
    }
  };

  const handleEquipSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await upsertAdminEquipItem({
        ...equip,
        itemSlug: equip.itemSlug || null,
        weaponType: equip.equipItemSlot === "WEAPON" ? equip.weaponType : null,
        apiWeaponType: equip.apiWeaponType || null,
        makeMaterial1: equip.makeMaterial1 || null,
        makeMaterial2: equip.makeMaterial2 || null,
      });
      setResult(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : "장비 아이템 저장 실패");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="er-admin-stack">
      <section className="er-admin-section-head">
        <div>
          <span className="er-kicker">ITEM MASTER</span>
          <h1>아이템 수동 추가</h1>
          <p>신규 재료/비장착 아이템은 craft_items, 장착 가능한 무기/방어구는 equip_items에 저장합니다.</p>
        </div>
      </section>

      <div className="er-admin-tab-row">
        <button className={tab === "craft" ? "active" : ""} onClick={() => setTab("craft")}>
          재료/비장착 아이템
        </button>
        <button className={tab === "equip" ? "active" : ""} onClick={() => setTab("equip")}>
          장착 아이템
        </button>
      </div>

      {tab === "craft" ? (
        <section className="er-admin-panel">
          <form className="er-admin-form er-admin-two-column-form" onSubmit={handleCraftSubmit}>
            <label>
              <span>itemCode</span>
              <input type="number" value={craft.itemCode || ""} onChange={(event) => setCraft({ ...craft, itemCode: Number(event.target.value) })} />
            </label>
            <label>
              <span>등급</span>
              <select value={craft.itemGrade || ""} onChange={(event) => setCraft({ ...craft, itemGrade: event.target.value })}>
                <option value="">없음</option>
                {itemGrades.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label>
              <span>한글명</span>
              <input value={craft.craftItemKorName} onChange={(event) => setCraft({ ...craft, craftItemKorName: event.target.value })} />
            </label>
            <label>
              <span>영문명</span>
              <input value={craft.craftItemEngName} onChange={(event) => setCraft({ ...craft, craftItemEngName: event.target.value })} />
            </label>
            <label>
              <span>slug</span>
              <input value={craft.itemSlug || ""} onChange={(event) => setCraft({ ...craft, itemSlug: event.target.value })} placeholder="비우면 영문명 기준 자동 생성" />
            </label>
            <label>
              <span>craftItemType</span>
              <select value={craft.craftItemType || ""} onChange={(event) => setCraft({ ...craft, craftItemType: event.target.value })}>
                <option value="">없음</option>
                {craftItemTypes.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label>
              <span>itemType</span>
              <select value={craft.itemType || ""} onChange={(event) => setCraft({ ...craft, itemType: event.target.value })}>
                <option value="">없음</option>
                {itemTypes.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label>
              <span>makeMaterial1</span>
              <input type="number" value={craft.makeMaterial1 ?? ""} onChange={(event) => setCraft({ ...craft, makeMaterial1: toNumberOrNull(event.target.value) })} />
            </label>
            <label>
              <span>makeMaterial2</span>
              <input type="number" value={craft.makeMaterial2 ?? ""} onChange={(event) => setCraft({ ...craft, makeMaterial2: toNumberOrNull(event.target.value) })} />
            </label>
            <button className="er-button" disabled={loading}>craft_items 저장</button>
          </form>
        </section>
      ) : (
        <section className="er-admin-panel">
          <form className="er-admin-form er-admin-two-column-form" onSubmit={handleEquipSubmit}>
            <label>
              <span>itemCode</span>
              <input type="number" value={equip.itemCode || ""} onChange={(event) => setEquip({ ...equip, itemCode: Number(event.target.value) })} />
            </label>
            <label>
              <span>등급</span>
              <select value={equip.itemGrade} onChange={(event) => setEquip({ ...equip, itemGrade: event.target.value })}>
                {itemGrades.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label>
              <span>한글명</span>
              <input value={equip.itemNameKr} onChange={(event) => setEquip({ ...equip, itemNameKr: event.target.value })} />
            </label>
            <label>
              <span>영문명</span>
              <input value={equip.itemNameEn} onChange={(event) => setEquip({ ...equip, itemNameEn: event.target.value })} />
            </label>
            <label>
              <span>slot</span>
              <select value={equip.equipItemSlot} onChange={(event) => setEquip({ ...equip, equipItemSlot: event.target.value })}>
                {equipItemSlots.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label>
              <span>weaponType</span>
              <select value={equip.weaponType || ""} disabled={equip.equipItemSlot !== "WEAPON"} onChange={(event) => setEquip({ ...equip, weaponType: event.target.value })}>
                {weaponTypes.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label>
              <span>slug</span>
              <input value={equip.itemSlug || ""} onChange={(event) => setEquip({ ...equip, itemSlug: event.target.value })} placeholder="비우면 영문명 기준 자동 생성" />
            </label>
            <label>
              <span>apiWeaponType</span>
              <input value={equip.apiWeaponType || ""} onChange={(event) => setEquip({ ...equip, apiWeaponType: event.target.value })} />
            </label>
            <label>
              <span>makeMaterial1</span>
              <input type="number" value={equip.makeMaterial1 ?? ""} onChange={(event) => setEquip({ ...equip, makeMaterial1: toNumberOrNull(event.target.value) })} />
            </label>
            <label>
              <span>makeMaterial2</span>
              <input type="number" value={equip.makeMaterial2 ?? ""} onChange={(event) => setEquip({ ...equip, makeMaterial2: toNumberOrNull(event.target.value) })} />
            </label>
            <button className="er-button" disabled={loading}>equip_items 저장</button>
          </form>
        </section>
      )}

      {error && <div className="er-admin-alert error">{error}</div>}
      {result && (
        <div className="er-admin-alert success">
          {result.message} — {result.itemTable} #{result.itemCode} {result.itemNameKor} / {result.itemSlug}
        </div>
      )}
    </div>
  );
}
