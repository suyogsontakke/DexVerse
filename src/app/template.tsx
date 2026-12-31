/** Next remounts a template on every navigation, which replays the short entrance. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
