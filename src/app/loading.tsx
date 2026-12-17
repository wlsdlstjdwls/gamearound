// 루트 로딩 — 제 뼈대가 없는 곳의 폴백. 무난한 제목 한 줄과 문단 몇 줄만 세운다.
//
// 여기 오는 경우: 로그인, 가입, 온보딩처럼 폼 하나라 거의 바로 뜨는 화면과, (user) 레이아웃이 로그인 확인을
// await 하는 동안. 예전엔 여기가 홈 카드 격자였는데(2026-10-08 까지) 그 탓에 뼈대 없는 화면이 전부 홈 모양을 띄웠다.
// 홈 뼈대는 (public)/(home)/loading 으로 옮겼고, 이 폴백은 어느 화면 앞에 떠도 "다른 화면" 으로 읽히지 않을 만큼만 그린다.
// 2026-12-17 문단 줄을 실물 글자 줄 높이(14px x 1.6)로, 폭을 줄마다 달리 세운다 — 폭을 꽉 채운 막대 넷은 로딩바처럼 읽혔다(사용자).
// 제목도 실물 화면 제목 글자 높이다(skeleton-parts 의 PageTitleBone).
import { PageTitleBone, TextBone } from "@/components/skeleton-parts";
import { SkeletonPage } from "@/components/ui/skeleton";

/** 문단 줄 폭 — 실물 문단처럼 줄 끝이 들쭉날쭉하고 마지막 줄이 짧다 */
const LINE_W = ["w-[92%]", "w-[84%]", "w-[88%]", "w-1/2"] as const;

export default function RootLoading() {
  return (
    <SkeletonPage width="tight" gap={20}>
      <PageTitleBone width="w-40" />
      <div className="flex flex-col">
        {LINE_W.map((w) => (
          <TextBone key={w} text="text-[14px] leading-[1.6]" bone={`h-3 ${w}`} />
        ))}
      </div>
    </SkeletonPage>
  );
}
