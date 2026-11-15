import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";

import {
  adminAssetCategories,
  adminCategoryRequiresSubFolder,
  deleteAdminAsset,
  listAdminAssets,
  uploadAdminAsset,
} from "../../api/adminApi";

import type {
  AdminAssetFile,
  AdminAssetResponse,
} from "../../api/adminApi";

export default function AdminAssetPage() {
  const [category, setCategory] = useState<string>("CRAFT_ITEMS");
  const [subFolder, setSubFolder] = useState("");
  const [assetKey, setAssetKey] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [assets, setAssets] = useState<AdminAssetFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const requiresSubFolder = useMemo(() => adminCategoryRequiresSubFolder(category), [category]);

  const fetchAssets = async (nextCategory = category) => {
    try {
      const response = await listAdminAssets(nextCategory);
      setAssets(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : "이미지 목록 조회 실패");
    }
  };

  useEffect(() => {
    void fetchAssets(category);
  }, [category]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    setFile(event.target.files?.[0] ?? null);
  };

  const handleUpload = async (event: FormEvent) => {
    event.preventDefault();

    if (!file) {
      setError("업로드할 png 파일을 선택해주세요.");
      return;
    }

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const response: AdminAssetResponse = await uploadAdminAsset({
        category,
        subFolder: requiresSubFolder ? subFolder : undefined,
        assetKey,
        file,
      });
      setMessage(response.message);
      setFile(null);
      await fetchAssets(category);
    } catch (err) {
      setError(err instanceof Error ? err.message : "이미지 업로드 실패");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (target: AdminAssetFile) => {
    const ok = window.confirm(`${target.category}/${target.subFolder || ""}/${target.assetKey}.png 파일을 삭제할까요?`);
    if (!ok) return;

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const response = await deleteAdminAsset({
        category: target.category,
        subFolder: target.subFolder || undefined,
        assetKey: target.assetKey,
      });
      setMessage(response.message);
      await fetchAssets(category);
    } catch (err) {
      setError(err instanceof Error ? err.message : "이미지 삭제 실패");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="er-admin-stack">
      <section className="er-admin-section-head">
        <div>
          <span className="er-kicker">ASSETS</span>
          <h1>이미지 관리</h1>
          <p>카테고리와 assetKey 기준으로 public assets 이미지를 업로드/교체합니다.</p>
        </div>
      </section>

      <section className="er-admin-panel">
        <form className="er-admin-form er-admin-asset-form" onSubmit={handleUpload}>
          <label>
            <span>카테고리</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              {adminAssetCategories.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>subFolder {requiresSubFolder ? "" : "(사용 안 함)"}</span>
            <input
              value={subFolder}
              onChange={(event) => setSubFolder(event.target.value)}
              placeholder={requiresSubFolder ? "예: chest, head, arcana, 19_emma" : "이 카테고리는 비워둠"}
              disabled={!requiresSubFolder}
            />
          </label>

          <label>
            <span>assetKey</span>
            <input
              value={assetKey}
              onChange={(event) => setAssetKey(event.target.value)}
              placeholder="예: aodai, chicken, thehangedman"
            />
          </label>

          <label>
            <span>png 파일</span>
            <input type="file" accept="image/png" onChange={handleFileChange} />
          </label>

          <button className="er-button" disabled={loading || !assetKey || !file || (requiresSubFolder && !subFolder)}>
            {loading ? "처리 중..." : "업로드/교체"}
          </button>
        </form>

        <div className="er-admin-helper-box">
          <strong>저장 예시</strong>
          <p>WILD_ANIMAL + assetKey=chicken → /assets/characters/wild_animal/chicken.png</p>
          <p>EQUIP_ITEMS_MYTHIC_WEAPON + assetKey=fafnir → /assets/equipitems_mythicweapon/fafnir.png</p>
          <p>EQUIP_ITEMS_LEGENDARY + subFolder=chest + assetKey=aodai → /assets/equipitems_legendary/chest/aodai.png</p>
        </div>
      </section>

      {message && <div className="er-admin-alert success">{message}</div>}
      {error && <div className="er-admin-alert error">{error}</div>}

      <section className="er-admin-panel">
        <div className="er-admin-panel-head">
          <h2>업로드된 이미지</h2>
          <button className="er-button-ghost" onClick={() => fetchAssets(category)}>
            새로고침
          </button>
        </div>

        <div className="er-admin-asset-list">
          {assets.length === 0 && <p className="er-admin-muted">현재 카테고리에 업로드 기록이 없습니다.</p>}

          {assets.map((asset) => (
            <article className="er-admin-asset-row" key={asset.id}>
              <div className="er-admin-asset-preview">
                {asset.publicUrl && <img src={asset.publicUrl} alt={asset.assetKey} />}
              </div>
              <div>
                <strong>{asset.assetKey}</strong>
                <p>{asset.publicUrl}</p>
                <small>
                  {asset.category} {asset.subFolder ? `/ ${asset.subFolder}` : ""}
                </small>
              </div>
              <button className="er-admin-danger-button" onClick={() => handleDelete(asset)}>
                삭제
              </button>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
