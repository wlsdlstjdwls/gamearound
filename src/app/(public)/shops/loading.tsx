"use client";
// 매장 찾기 뼈대 — 이 경계는 매장 페이지(/shops/[slug])도 감싼다. 바깥에서 매장 페이지로 바로 들어오면 이 경계가 먼저 서므로
// 경로를 보고 매장 페이지 모양을 고른다(라운지, 인디 loading 과 같은 까닭). 모양은 shops/skeletons 에 있다.
import { usePathname } from "next/navigation";
import { ShopSkeleton, ShopsSkeleton } from "@/app/(public)/shops/skeletons";
import { ROUTES } from "@/lib/routes";

export default function ShopsLoading() {
  const pathname = usePathname();
  return pathname === ROUTES.shops ? <ShopsSkeleton /> : <ShopSkeleton />;
}
