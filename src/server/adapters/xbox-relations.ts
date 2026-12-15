// Xbox 제품 사이의 관계(본편과 에디션)를 읽는다. Game Pass 에디션 짝 후보(sync/gamepass-editions)가 쓴다.
//
// 무엇을 읽나(2026-12-15 displaycatalog 실측):
//  - 에디션 응답의 RelatedProducts 에는 본편을 가리키는 "Extends" 가 있다.
//  - 본편 응답의 RelatedProducts 에는 그 본편을 담은 상품들이 "Bundle" 로 실린다.
// 둘 다 "같은 게임의 다른 판" 만 뜻하지 않는다 — 여러 게임 묶음, 재화 묶음도 본편을 Extends 로 가리키고 Bundle 에 실린다.
// 그래서 이 관계로 바로 포함을 넓히지 않고 사람에게 묻는 후보로만 쓴다(sync/gamepass-editions 머리말).
// "Parent" 는 읽지 않는다 — EA Play 패스(ProductKind PASS)도 Parent 로 걸려 남남을 잇는다.
//
// 어댑터는 가져오기만 한다. 어느 행과 맞출지는 sync 가 정한다.
import { z } from "zod";
import { createHttpClient } from "./http";
import { productsUrl, XBOX_BIGIDS_BATCH, XBOX_LANGUAGE } from "./xbox";

/** 에디션 → 본편 관계 이름 */
export const XBOX_EXTENDS_RELATION = "Extends";
/** 본편 → 그 본편을 담은 상품 관계 이름 */
export const XBOX_BUNDLE_RELATION = "Bundle";
/** 묶음 몇 개를 동시에 묻나. 가격 목록 훑기(XBOX_PRICE_LIST_PARALLEL)와 같은 수준이다 */
export const XBOX_RELATIONS_PARALLEL = 6;

const relationSchema = z.object({ RelatedProductId: z.string().nullish(), RelationshipType: z.string().nullish() });
const productSchema = z.object({
  ProductId: z.string(),
  ProductKind: z.string().nullish(),
  LocalizedProperties: z.array(z.object({ ProductTitle: z.string().nullish() })).nullish(),
  MarketProperties: z.array(z.object({ RelatedProducts: z.array(relationSchema).nullish() })).nullish(),
});
const envelopeSchema = z.object({ Products: z.array(z.unknown()).nullish() });

/** 제품 한 건의 관계 요약 */
export interface XboxRelations {
  /** Game, Durable, PASS 등 */
  kind: string | null;
  title: string | null;
  /** Extends 가 가리키는 본편. 없으면 null(본편이거나 관계가 없다) */
  extendsId: string | null;
  /** 이 제품을 담은 상품들(본편 응답에만 있다) */
  bundleIds: string[];
}

/** products?bigIds 응답 → ProductId 별 관계. 형식이 깨진 제품은 건너뛴다(그 제품만 후보를 못 낸다) */
export function parseXboxRelations(raw: unknown): Map<string, XboxRelations> {
  const out = new Map<string, XboxRelations>();
  const env = envelopeSchema.safeParse(raw);
  if (!env.success) return out;
  for (const item of env.data.Products ?? []) {
    const p = productSchema.safeParse(item);
    if (!p.success) continue;
    let extendsId: string | null = null;
    const bundleIds: string[] = [];
    for (const mp of p.data.MarketProperties ?? []) {
      for (const r of mp.RelatedProducts ?? []) {
        if (!r.RelatedProductId) continue;
        if (r.RelationshipType === XBOX_EXTENDS_RELATION && !extendsId) extendsId = r.RelatedProductId;
        else if (r.RelationshipType === XBOX_BUNDLE_RELATION && !bundleIds.includes(r.RelatedProductId)) bundleIds.push(r.RelatedProductId);
      }
    }
    const title = p.data.LocalizedProperties?.[0]?.ProductTitle?.trim() || null;
    out.set(p.data.ProductId, { kind: p.data.ProductKind ?? null, title, extendsId, bundleIds });
  }
  return out;
}

const http = createHttpClient({ source: "xbox", label: "Xbox 관계" });

/** 묶음 단위로 관계를 묻는다. 한 묶음이라도 실패하면 던진다 — 반쯤 읽은 관계로 후보를 고치면 열린 후보가 사라진다 */
export async function fetchXboxRelations(ids: readonly string[]): Promise<Map<string, XboxRelations>> {
  const unique = [...new Set(ids)];
  const batches: string[][] = [];
  for (let i = 0; i < unique.length; i += XBOX_BIGIDS_BATCH) batches.push(unique.slice(i, i + XBOX_BIGIDS_BATCH));
  const out = new Map<string, XboxRelations>();
  for (let i = 0; i < batches.length; i += XBOX_RELATIONS_PARALLEL) {
    const round = batches.slice(i, i + XBOX_RELATIONS_PARALLEL);
    const raws = await Promise.all(round.map((b) => http.json(productsUrl(b, XBOX_LANGUAGE), { context: `relations:${b.length}` })));
    for (const raw of raws) for (const [id, rel] of parseXboxRelations(raw)) out.set(id, rel);
  }
  return out;
}
