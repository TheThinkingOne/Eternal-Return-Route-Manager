import { useEffect, useState } from "react";
import { fetchCharDBDetail, type CharDBDetail } from "../api/characterDbApi";

// 서버에서 사용자가 선택한 캐릭터 DB 가져오는 로직 수행
export function useCharDBDetail(characterNum: number | null) {
  const [data, setData] = useState<CharDBDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  //   useEffect(() => {
  //     if (characterNum == null) return;

  //     const controller = new AbortController();

  //     setLoading(true);
  //     setError(null);

  //     fetchCharDBDetail(characterNum, controller.signal)
  //       .then((detail) => {
  //         if (controller.signal.aborted) return;
  //         setData(detail);
  //       })
  //       .catch((e) => {
  //         if (controller.signal.aborted) return;
  //         setError(e?.message ?? "상세 정보를 불러오는데 실패했습니다.");
  //       })
  //       .finally(() => {
  //         if (controller.signal.aborted) return;
  //         setLoading(false);
  //       });

  //     return () => controller.abort();
  //   }, [characterNum]);

  //   // ✅ characterNum이 null이면, 반환값에서만 초기화된 것처럼 보이게 처리
  //   if (characterNum == null) {
  //     return { data: null, loading: false, error: null };
  //   }

  //   return { data, loading, error };
  // }

  useEffect(() => {
    if (characterNum == null) return;

    let cancelled = false;
    const controller = new AbortController();

    // ✅ 동기 setState를 한 틱 미루기
    queueMicrotask(() => {
      if (cancelled || controller.signal.aborted) return;
      setLoading(true);
      setError(null);
    });

    fetchCharDBDetail(characterNum, controller.signal)
      .then((detail) => {
        if (cancelled || controller.signal.aborted) return;
        setData(detail);
      })
      .catch((e) => {
        if (cancelled || controller.signal.aborted) return;
        setError(e?.message ?? "상세 정보를 불러오는데 실패했습니다.");
      })
      .finally(() => {
        if (cancelled || controller.signal.aborted) return;
        setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [characterNum]);

  if (characterNum == null) {
    return { data: null, loading: false, error: null };
  }

  return { data, loading, error };
}
