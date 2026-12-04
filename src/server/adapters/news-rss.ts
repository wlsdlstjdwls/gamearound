// 뉴스 RSS 어댑터 — 설계서 §4.1. RSS 2.0 / Atom 을 fast-xml-parser 로 파싱.
// §10 저작권: 제목 + 링크 + 공식 썸네일 + 소개글 한 줄만 추출, 본문(content:encoded)은 저장하지 않는다.
import { XMLParser } from "fast-xml-parser";
import { load } from "cheerio";
import { AdapterError, type NewsAdapter, type NewsItem, type SearchCandidate } from "./types";
import { createHttpClient } from "./http";
import { decodeHtmlEntities } from "@/lib/html-entities";
import { newsSummaryOf } from "@/lib/news/summary";

/**
 * 피드 목록(§11-4 확정, 2026-09-11 응답 확인). externalId = name.
 * 공식 RSS 를 공개한 매체만 넣는다(§10: 제목, 링크, 공식 썸네일만 저장). 응답이 끊기면 sync_logs 에 partial 로 남으니 거기서 정리.
 * 제외: VG247(최신 항목 3개월 전), Polygon(피드 응답 실패), 인벤, 디스이즈게임, 게임포커스(404), Xbox Wire(403).
 */
export interface RssFeed {
  name: string;
  url: string;
  /** 원 주소로 못 가는 피드만 켠다. 중계(JINA_READER_URL)를 거쳐 원본 XML 을 그대로 받는다 */
  viaReader?: boolean;
}

/**
 * 데이터센터 IP 를 막는 피드를 대신 받아 주는 중계. 주소 뒤에 원 주소를 붙이면 원본을 돌려준다.
 *
 * 왜 필요한가(2026-12-04 실측): 루리웹(103.24.8.4)은 AWS 대역의 연결을 받지 않는다.
 * 수집 크론(Vercel 서울, AWS)에서 UND_ERR_CONNECT_TIMEOUT, Vercel Sandbox(AWS 미국)에서도 12초 연결 시간 초과.
 * 가정용 회선은 200 이다. bbs., m. 모두 같은 IP 라 주소를 바꿔도 소용없다.
 * 같은 AWS 환경에서 이 중계는 200, 0.9초에 원본 RSS XML 을 그대로 줬다(링크, 썸네일 그대로).
 * 견준 대안: Google News RSS 는 링크가 구글 중계 주소로 바뀌고 썸네일이 없다, allorigins 는 시간 초과.
 * 키 없이 분당 20회까지라 하루 4회 도는 수집에는 넉넉하다. 중계가 막히면 이 피드만 partial 로 남는다.
 */
export const JINA_READER_URL = "https://r.jina.ai/";
const JINA_READER_HEADERS: Readonly<Record<string, string>> = {
  // 글로 바꾸지 말고 받은 그대로 달라는 뜻. 기본값(markdown)이면 XML 이 깨진다
  "X-Return-Format": "html",
  // 중계 쪽 캐시를 건너뛴다 — 6시간 간격 수집이 옛 피드를 받으면 새 글을 놓친다
  "X-No-Cache": "true",
};

/** 피드 하나를 어디로 어떤 헤더로 요청할지. 중계 여부만 여기서 가른다 */
export function feedRequest(feed: RssFeed): { url: string; headers?: Record<string, string> } {
  return feed.viaReader ? { url: `${JINA_READER_URL}${feed.url}`, headers: { ...JINA_READER_HEADERS } } : { url: feed.url };
}

export const RSS_FEEDS: ReadonlyArray<RssFeed> = [
  { name: "PC Gamer", url: "https://www.pcgamer.com/rss/" },
  { name: "Eurogamer", url: "https://www.eurogamer.net/feed" },
  { name: "Rock Paper Shotgun", url: "https://www.rockpapershotgun.com/feed" },
  { name: "GameSpot", url: "https://www.gamespot.com/feeds/news/" },
  { name: "IGN", url: "https://www.ign.com/rss/articles/feed?tags=games" },
  { name: "Kotaku", url: "https://kotaku.com/feed" },
  { name: "GamesIndustry.biz", url: "https://www.gamesindustry.biz/feed" },
  { name: "Nintendo Life", url: "https://www.nintendolife.com/feeds/latest" },
  { name: "PlayStation Blog", url: "https://blog.playstation.com/feed/" },
  { name: "Steam 뉴스", url: "https://store.steampowered.com/feeds/news/" },
  { name: "게임메카", url: "https://www.gamemeca.com/rss.php" },
  // 데이터센터 IP 차단이라 중계로 받는다(JINA_READER_URL 주석, 2026-12-04 실측)
  { name: "루리웹 뉴스", url: "https://bbs.ruliweb.com/news/rss", viaReader: true },
];

const http = createHttpClient({
  source: "rss",
  label: "RSS",
  headers: { Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" },
});

// ---- XML 파서 설정 ----
const ARRAY_PATHS = new Set(["rss.channel.item", "feed.entry", "feed.entry.link", "rss.channel.item.enclosure", "rss.channel.item.media:content"]);
const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  isArray: (_name, jpath) => ARRAY_PATHS.has(typeof jpath === "string" ? jpath : jpath.toString()),
  htmlEntities: true,
  parseTagValue: false,
  trimValues: true,
});

type Node = Record<string, unknown>;

function isNode(v: unknown): v is Node {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** 문자열 / {#text} / 배열 첫 요소 → 문자열 */
function text(v: unknown): string | null {
  if (v === undefined || v === null) return null;
  if (Array.isArray(v)) return text(v[0]);
  if (typeof v === "string") return v.trim() || null;
  if (typeof v === "number") return String(v);
  if (isNode(v)) {
    const t = v["#text"];
    if (typeof t === "string") return t.trim() || null;
    if (typeof t === "number") return String(t);
  }
  return null;
}

/**
 * 제목은 파서가 한 겹 벗긴 뒤에도 엔티티가 남을 수 있다 — 두 겹으로 인코딩해 보내는 매체가 있다
 * (게임메카, lib/html-entities 주석). 링크, 날짜는 그런 일이 없어 제목에만 건다
 */
function titleOf(v: unknown): string | null {
  const t = text(v);
  return t === null ? null : decodeHtmlEntities(t).trim() || null;
}

function attr(v: unknown, name: string): string | null {
  if (Array.isArray(v)) {
    for (const item of v) {
      const a = attr(item, name);
      if (a) return a;
    }
    return null;
  }
  if (!isNode(v)) return null;
  const a = v[`@_${name}`];
  return typeof a === "string" && a.trim() ? a.trim() : null;
}

function firstImgSrc(html: string | null): string | null {
  if (!html || !html.includes("<img")) return null;
  const src = load(html)("img").first().attr("src");
  return src?.trim() || null;
}

function toIso(dateStr: string | null, fallback: Date): string {
  if (dateStr) {
    const d = new Date(dateStr);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  return fallback.toISOString();
}

/** 이미지 타입인 enclosure/media:content 만 채택 */
function imageUrlFrom(v: unknown): string | null {
  const list = Array.isArray(v) ? v : v === undefined ? [] : [v];
  for (const item of list) {
    const url = attr(item, "url");
    if (!url) continue;
    const type = attr(item, "type") ?? "";
    const medium = attr(item, "medium") ?? "";
    if (type.startsWith("image/") || medium === "image" || (!type && !medium)) return url;
  }
  return null;
}

/** 썸네일 우선순위: media:thumbnail → media:content(image) → enclosure(image) → description/content 첫 <img> */
function pickThumbnail(item: Node): string | undefined {
  const candidates = [
    attr(item["media:thumbnail"], "url"),
    imageUrlFrom(item["media:content"]),
    imageUrlFrom(item["enclosure"]),
    firstImgSrc(text(item["content:encoded"])),
    firstImgSrc(text(item["description"])),
    firstImgSrc(text(item["content"])),
    firstImgSrc(text(item["summary"])),
  ];
  return candidates.find((c): c is string => Boolean(c));
}

function parseRssItems(channel: Node, sourceName: string, now: Date): NewsItem[] {
  const items = Array.isArray(channel.item) ? channel.item : [];
  const out: NewsItem[] = [];
  for (const raw of items) {
    if (!isNode(raw)) continue;
    const title = titleOf(raw.title);
    const url = text(raw.link) ?? attr(raw.link, "href") ?? text(raw.guid);
    if (!title || !url || !/^https?:\/\//.test(url)) continue;
    const publishedAt = toIso(text(raw.pubDate) ?? text(raw["dc:date"]), now);
    const thumbnailUrl = pickThumbnail(raw);
    const summary = newsSummaryOf(text(raw.description), title);
    out.push({ title, url, sourceName, publishedAt, ...(thumbnailUrl ? { thumbnailUrl } : {}), ...(summary ? { summary } : {}) });
  }
  return out;
}

function atomLink(entry: Node): string | null {
  const links = Array.isArray(entry.link) ? entry.link : entry.link === undefined ? [] : [entry.link];
  const alternate = links.find((l) => (attr(l, "rel") ?? "alternate") === "alternate");
  return attr(alternate ?? links[0], "href");
}

function parseAtomEntries(feed: Node, sourceName: string, now: Date): NewsItem[] {
  const entries = Array.isArray(feed.entry) ? feed.entry : [];
  const out: NewsItem[] = [];
  for (const raw of entries) {
    if (!isNode(raw)) continue;
    const title = titleOf(raw.title);
    const url = atomLink(raw);
    if (!title || !url || !/^https?:\/\//.test(url)) continue;
    const publishedAt = toIso(text(raw.published) ?? text(raw.updated), now);
    const thumbnailUrl = pickThumbnail(raw);
    // Atom 은 summary 가 소개글이다. content 는 본문이라 읽지 않는다
    const summary = newsSummaryOf(text(raw.summary), title);
    out.push({ title, url, sourceName, publishedAt, ...(thumbnailUrl ? { thumbnailUrl } : {}), ...(summary ? { summary } : {}) });
  }
  return out;
}

/** RSS 2.0 또는 Atom XML → NewsItem[]. 날짜가 없거나 깨진 항목은 now 로 대체 */
export function parseFeed(xml: string, sourceName: string, now: Date = new Date()): NewsItem[] {
  let doc: unknown;
  try {
    doc = parser.parse(xml);
  } catch (e) {
    throw new AdapterError(`RSS XML 파싱 실패 (${sourceName}): ${e instanceof Error ? e.message : String(e)}`, "rss", false);
  }
  if (!isNode(doc)) throw new AdapterError(`RSS 문서 형식 오류 (${sourceName})`, "rss", false);
  const rss = doc.rss;
  if (isNode(rss) && isNode(rss.channel)) return parseRssItems(rss.channel, sourceName, now);
  const feed = doc.feed;
  if (isNode(feed)) return parseAtomEntries(feed, sourceName, now);
  // RSS 1.0(RDF) 은 item 이 최상위에 옴
  const rdf = doc["rdf:RDF"];
  if (isNode(rdf)) return parseRssItems({ item: Array.isArray(rdf.item) ? rdf.item : rdf.item ? [rdf.item] : [] }, sourceName, now);
  throw new AdapterError(`지원하지 않는 피드 형식 (${sourceName})`, "rss", false);
}

export function findFeed(name: string): RssFeed | undefined {
  return RSS_FEEDS.find((f) => f.name === name);
}

// ---- 네트워크 ----

export const rssAdapter: NewsAdapter = {
  source: "rss",
  minIntervalMs: 1000,

  /** 뉴스는 매칭 대상이 아님 */
  async search(): Promise<SearchCandidate[]> {
    return [];
  },

  /** externalId = RSS_FEEDS[].name */
  async fetch(feedName: string): Promise<NewsItem[]> {
    const feed = findFeed(feedName);
    if (!feed) throw new AdapterError(`알 수 없는 피드: ${feedName}`, "rss", false);
    const req = feedRequest(feed);
    return parseFeed(await http.text(req.url, { context: feed.name, headers: req.headers }), feed.name);
  },
};
