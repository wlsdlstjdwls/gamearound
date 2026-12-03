// 내 게임 등록 폼(indie/post-form)의 한 단계 — 제목, 한 줄 도움말, 그 아래 칸들.
//
// 2026-10-27(사용자: "칸들은 다 좋은데 입력하기 불편할 것 같다"). 칸 열네 개가 한 기둥에 같은 간격으로 이어져
// 어디까지 왔는지, 무엇이 한 묶음인지 안 보였다. 넷으로 묶었다(기본 정보, 분류, 소개와 그림, 링크).
// 2026-10-28(사용자: "폼을 컴팩트하게") 단계 사이, 칸 사이 간격을 한 단씩 줄였다.
// 2026-12-03(사용자: "입력폼이 투박하고 숫자 번호도 굳이"): 번호 동그라미와 그 몫의 왼쪽 들여쓰기를 걷었다.
//   등록 화면 머리에 이미 1~3 단계 알약이 있어 폼 안 번호가 둘째 번호 줄이 됐다. 제목은 위 판들("스토어 주소", "혹시 이 게임이세요?")과
//   같은 크기, 굵기로 맞춰 한 화면이 한 문법으로 읽히게 한다. 묶음 사이는 가는 선 하나로 가른다.
// n 은 화면에 보이지 않고 제목 id 에만 쓴다.
// 서버, 클라이언트 양쪽에서 부르므로 "use client" 를 붙이지 않는다.
export function FormStep({ n, title, hint, children }: { n: number; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`form-step-${n}`} className="flex flex-col gap-3.5 border-t border-line-soft pt-5 first-of-type:border-t-0 first-of-type:pt-0">
      <div className="flex flex-col gap-1">
        <h2 id={`form-step-${n}`} className="text-[15px] font-extrabold text-ink">
          {title}
        </h2>
        {hint && <p className="text-[12.5px] leading-[1.6] text-mut">{hint}</p>}
      </div>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}
