import { Children, isValidElement, type ReactElement, type ReactNode } from "react";
import Bar from "./bar";
import Footer from "./footer";

interface SectionProps {
  id: string;
  title: string;
  children: ReactNode;
}

export function Section({ id, title, children }: SectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className="t-3">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** A page to read: a title, its own contents list, and its sections. */
export default function Prose({ title, lede, current, children }: { title: string; lede: ReactNode; current?: string; children: ReactNode }) {
  const sections = Children.toArray(children).filter((c): c is ReactElement<SectionProps> => isValidElement(c) && c.type === Section);
  return (
    <>
      <Bar current={current} />
      <main id="main">
        <header className="read-head">
          <div>
            <h1 className="t-1">{title}</h1>
            <div className="lede">{lede}</div>
          </div>
        </header>
        <div className="read">
          <nav aria-label="On this page">
            <ul>
              {sections.map(({ props }) => (
                <li key={props.id}>
                  <a href={`#${props.id}`}>{props.title}</a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="prose">{children}</div>
        </div>
      </main>
      <Footer />
    </>
  );
}
