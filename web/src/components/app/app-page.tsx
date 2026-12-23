import type { ReactNode } from "react";
import Bar from "@/components/site/bar";

/** Every signed-in page: a title, one line on what it's for, and the work. */
export default function AppPage({ title, lede, current, email, aside, children }: { title: string; lede?: ReactNode; current: string; email: string | null; aside?: ReactNode; children: ReactNode }) {
  return (
    <>
      <Bar app current={current} email={email} />
      <main id="main" className="app">
        <header className="app-head">
          <div>
            <h1 className="t-2">{title}</h1>
            {lede && <p className="lede">{lede}</p>}
          </div>
          {aside}
        </header>
        {children}
      </main>
    </>
  );
}
