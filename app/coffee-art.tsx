import { useApp } from "./store";

export function CoffeeCup() {
  return (
    <svg className="coffeeCup" viewBox="0 0 150 100" aria-hidden="true">
      <circle cx="73" cy="51" r="44" fill="var(--milk)" />
      <path
        fill="var(--sage)"
        d="M48 85Q13 82 9 47Q42 48 48 85M87 84Q95 50 140 47Q135 81 87 84"
      />
      <path fill="none" stroke="#fff5d9" d="M45 81L13 52m81 28 40-29" />
      <ellipse fill="var(--brown)" cx="74" cy="86" rx="54" ry="5" />
      <path
        d="M98 46C131 34 127 72 95 70"
        stroke="var(--clay)"
        strokeWidth="7"
        fill="none"
      />
      <path d="M40 39H106Q105 73 88 84H58Q41 73 40 39" fill="var(--clay)" />
      <ellipse cx="73" cy="39" rx="33" ry="8" fill="#ffebc8" />
      <ellipse cx="73" cy="40" rx="29" ry="5" fill="var(--brown)" />
      <path
        d="M44 55l9 8 10-8 10 8 10-8 10 8 10-8M47 66l6 5 10-8 10 8 10-8 10 8 7-6"
        fill="none"
        stroke="#ffdd99"
        strokeWidth="2"
      />
      {[60, 73, 86].map((x, i) => (
        <path
          className="steam"
          key={x}
          d={`M${x} 32c-9-10 9-11 0-23`}
          fill="none"
          stroke="var(--brown)"
          strokeWidth="2.5"
          strokeLinecap="round"
          style={{ animationDelay: i * -0.55 + "s" }}
        />
      ))}
    </svg>
  );
}

export function Album({ ids }: { ids: string[] }) {
  const a = useApp();
  const photos = ids
    .flatMap(
      (id) =>
        a
          .find(id)
          ?.photos?.filter((u) => !u.endsWith("illustration.svg"))
          .slice(0, 1) || [],
    )
    .slice(0, 3);
  if (!photos.length) return null;
  return (
    <span className="album" aria-hidden="true">
      {photos.map((url, i) => (
        <img key={i} src={url} alt="" />
      ))}
    </span>
  );
}

export function Trail() {
  return (
    <svg className="trailArt" viewBox="0 0 104 36" aria-hidden="true">
      <path
        d="M6 27C18 -7 32 37 50 17S77 38 98 7"
        stroke="#ffdf9d"
        fill="none"
        strokeDasharray="4 3"
        strokeWidth="2"
      />
      {[
        [6, 27],
        [50, 17],
        [98, 7],
      ].map(([x, y], i) => (
        <circle
          key={x}
          cx={x}
          cy={y}
          r="4"
          fill="var(--clay)"
          stroke="#fff4d5"
          strokeWidth="2"
          style={{ animationDelay: i * 0.18 + "s" }}
        />
      ))}
    </svg>
  );
}
