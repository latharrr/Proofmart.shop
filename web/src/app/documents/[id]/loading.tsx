import Bar from "@/components/site/bar";

export default function Loading() {
  return (
    <>
      <Bar app current="/documents" email={null} />
      <main id="main" className="report">
        <div className="report-top">
          <h1 className="t-2 answer" data-word="Opening it." data-state="busy">
            Opening it.
          </h1>
        </div>
        <div className="desk" />
      </main>
    </>
  );
}
