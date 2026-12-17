import { ICONS } from "./icons";

export default function Icon({
  n,
  className = "",
}: {
  n: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`i ${className}`.trim()}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: ICONS[n] ?? "" }}
    />
  );
}
