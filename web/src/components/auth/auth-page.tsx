import type { ReactNode } from "react";
import Bar from "@/components/site/bar";

/** Every sign-in screen: what it's for on the left, one sheet to fill in on the right. */
export default function AuthPage({ title, lede, foot, children }: { title: string; lede?: ReactNode; foot?: ReactNode; children: ReactNode }) {
  return (
    <>
      <Bar cta={false} />
      <main id="main" className="auth">
        <div className="auth-in">
          <div className="auth-say">
            <h1 className="t-2">{title}</h1>
            {lede && <p className="lede">{lede}</p>}
          </div>
          <div className="auth-sheet">{children}</div>
          {foot && <p className="auth-foot">{foot}</p>}
        </div>
      </main>
    </>
  );
}
