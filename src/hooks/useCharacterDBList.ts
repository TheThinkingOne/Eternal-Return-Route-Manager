import { useEffect, useState } from "react";
import { fetchCharDBList, type CharDBListItem } from "../api/characterDbApi";

// 서버에서 캐릭터들 목록 가져오는 로직 수행
export function useCharDBList() {
  const [data, setData] = useState<CharDBListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    fetchCharDBList()
      .then((list) => {
        if (!mounted) return;
        setData(list);
      })
      .catch((e) => {
        if (!mounted) return;
        setError(e?.message ?? "캐릭터 DB 목록을 불러오는데 실패했습니다.");
      })
      .finally(() => {
        if (!mounted) return;
        setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  return { data, loading, error };
}
