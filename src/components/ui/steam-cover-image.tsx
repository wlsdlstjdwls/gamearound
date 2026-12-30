// 스팀 커버를 스팀 서버에서 바로 받아 그리는 그림. 부모가 relative 와 크기를 정한다(FadeImage 의 fill 과 같은 자리).
//
// next/image 를 쓰지 않는 이유: 변환(/_next/image)을 안 거치게 하려는 것이 목적이고(lib/cover-src 머리 주석),
// 후보가 "460 판, 920 판" 둘뿐이라 폭 10종을 만드는 next/image 의 srcset 이 맞지 않는다. 그래서 맨 img 에 srcset 을 직접 단다.
// 페이드와 실패 처리는 FadeImage 와 같은 규칙이다(기본은 보임, 아직 안 온 그림에만 data-fade 를 붙였다 뗀다).
//
// 두 배 판이 없는 게임이 있다. 그때는 원래 그림만으로 한 번 되돌아가고, 그것도 실패하면 대체 면을 놓는다.
"use client";

import { useEffect, useRef, useState } from "react";
import { steamCoverSrcSet } from "@/lib/cover-src";

/** both: 두 판을 후보로 준다, single: 두 배 판이 없어 원래 그림만 쓴다, failed: 원래 그림도 못 받았다 */
type Stage = "both" | "single" | "failed";

type Props = {
  src: string;
  /** 두 배 판 주소. 규칙에 안 맞는 그림(한국어판 배너 등)은 null 이고 처음부터 원래 그림만 쓴다 */
  src2x: string | null;
  alt: string;
  sizes: string;
  priority?: boolean;
  fallback: React.ReactNode;
};

export function SteamCoverImage({ src, src2x, alt, sizes, priority = false, fallback }: Props) {
  const ref = useRef<HTMLImageElement>(null);
  const [pending, setPending] = useState(false);
  // 단계는 주소와 함께 든다 — 목록이 다시 그려지며 같은 자리에 다른 게임이 오면 옛 실패가 새 그림을 가리면 안 된다(FadeImage 와 같은 이유)
  const [state, setState] = useState<{ src: string; stage: Stage }>({ src, stage: "both" });
  const stage: Stage = state.src === src ? state.stage : "both";
  const useBoth = stage === "both" && src2x !== null;

  const step = () => {
    setPending(false);
    setState({ src, stage: useBoth ? "single" : "failed" });
  };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // 하이드레이션 전에 이미 실패한 그림은 onError 가 안 온다 — 다 받았는데 폭이 0 이면 깨진 것이다
    if (el.complete && el.naturalWidth === 0) setState((s) => ({ src, stage: s.src === src && s.stage !== "both" ? "failed" : src2x ? "single" : "failed" }));
    else if (!el.complete) setPending(true);
    // 단계가 바뀌면 그림이 새로 걸리므로 다시 본다
  }, [src, src2x, stage]);

  if (stage === "failed") return <>{fallback}</>;

  return (
    // eslint-disable-next-line @next/next/no-img-element -- 변환을 거치지 않으려고 일부러 맨 img 를 쓴다(파일 머리 주석)
    <img
      ref={ref}
      src={src}
      srcSet={useBoth ? steamCoverSrcSet(src, src2x) : undefined}
      sizes={useBoth ? sizes : undefined}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      className="img-fade absolute inset-0 h-full w-full object-cover"
      data-fade={pending && !priority ? "in" : undefined}
      onLoad={() => setPending(false)}
      onError={step}
    />
  );
}
