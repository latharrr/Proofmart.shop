import AppPage from "./app-page";

/** The page's own title straight away, with the logo's two plates working underneath. */
export default function AppLoading({ title, current }: { title: string; current: string }) {
  return (
    <AppPage title={title} current={current} email={null}>
      <p className="t-3 answer" data-state="busy" data-word="One moment." role="status">
        One moment.
      </p>
    </AppPage>
  );
}
