// A template remounts on every navigation, so the page-enter animation replays.
export default function AdminTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
