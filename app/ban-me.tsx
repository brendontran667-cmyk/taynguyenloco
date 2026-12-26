import { coast, slug } from "./region";
import { Boat, Bridge, Lighthouse } from "./coast-art";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { Cafe } from "./model";

// Each roof curves back towards the trees, with a pale gable and round window.
export function Museum() {
  return (
    <g className="museum">
      {[
        [3, 18, 0.72],
        [39, 9, 0.89],
        [83, 0, 1],
      ].map(([x, y, k]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
          <path fill="#3d433b" d="M18 16Q55 18 85 0L76 55L37 78H0Z" />
          <path fill="#8c7963" d="M18 16Q55 18 85 0L76 55L40 78Z" />
          {Array.from({ length: 10 }, (_, i) => (
            <path
              key={i}
              d={`M${22 + i * 2} ${19 + i * 5.55}q${35 - i} -1 ${61 - i * 3} -16`}
              fill="none"
              stroke="#e4be8e"
              strokeDasharray={i % 2 ? "6 2 9 3" : "2 3 5 1"}
            />
          ))}
          <path
            d="M18 17Q55 19 85 1"
            fill="none"
            stroke="#ffebc8"
            strokeWidth="3"
          />
          <path
            d="M0 78L14 22Q18 10 23 21L42 78Z"
            fill="#fff5de"
            stroke="#534130"
          />
          <path d="M3 78L16 23Q19 16 21 20L11 76Z" fill="#e0bd90" />
          <circle cx="19" cy="40" r="3.5" fill="#283f36" />
          <path fill="#233b33" d="M9 78Q9 47 35 70L38 78Z" />
          <path
            d="M15 64v14m6-16v16m6-13v13m5-10v10"
            stroke="#977b54"
            fill="none"
          />
        </g>
      ))}
      <path
        d="M0 77Q8 62 17 77L56 76Q75 53 83 71Q91 65 94 78L133 76Q139 54 152 61Q164 35 178 64V84H0"
        fill="#314831"
      />
      <path d="M-5 83L174 78L175 86H-5Z" fill="#c69158" />
    </g>
  );
}

export function Phin() {
  return (
    <svg
      className="phin"
      width="26"
      height="26"
      viewBox="0 0 32 32"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M13 4h6M6 7h20M8 7l1 10h14l1-10M5 17h22M10 18l1 11h10l1-11" />
      <path d="M11 26h10l-1 3h-8Z" fill="currentColor" />
      <path d="M12 10v4M8 21h-2a3 3 0 003 5h2" />
      <circle
        className="coffeeDrop"
        cx="16"
        cy="21"
        r="1.4"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  );
}
export function Cherries() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 32 32"
      aria-hidden="true"
      stroke="currentColor"
      fill="none"
      strokeLinecap="round"
    >
      <path d="M4 25Q7 10 22 5M12 12Q3 10 3 21q7-1 9-9ZM14 11Q23 1 30 13q-9 5-16-2Z" />
      <path d="M13 11l4 7m-2-7 9 9" />
      <g fill="var(--fruit,#b5472a)">
        <circle cx="14" cy="22" r="5.3" />
        <circle cx="24" cy="21" r="4.3" />
      </g>
      <path d="M11 22l1-2m10 1 1-2" stroke="#ffe7ac" />
    </svg>
  );
}
export function Longhouse() {
  return (
    <svg
      width="30"
      height="28"
      viewBox="0 0 34 32"
      aria-hidden="true"
      stroke="currentColor"
      strokeLinejoin="round"
      fill="none"
    >
      <path d="M2 17L10 6H24L32 17ZM16 17L24 6M5 17v7h24v-7M8 24v5m8-5v5m11-5v5M10 6L8 3m16 3 2-3M1 24h31" />
      <path d="M8 20h6M21 28l2-8h2l1 8" stroke="var(--fruit,#b5472a)" />
    </svg>
  );
}
export function Plateau() {
  return (
    <svg
      width="30"
      height="28"
      viewBox="0 0 34 32"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="22" cy="9" r="5" fill="var(--fruit,#b5472a)" stroke="none" />
      <path d="M2 19l9-10 9 9 6-4 6 5M2 23q7-5 14-2t16-1M7 28q8-4 14-2t8 0M11 14l-1 3" />
    </svg>
  );
}
const stops = [
  ["bao-tang", "Bảo tàng", "Cà phê"],
  ["arul", "Buôn", "Akô Dhông"],
  ["trung-nguyen", "Làng", "Cà phê"],
] as const;

function Stamp({ index }: { index: number }) {
  return (
    <svg viewBox="0 0 80 66" aria-hidden="true" className="stamp">
      <path fill="#f6dfab" d="M0 66V40a40 40 0 0180 0v26Z" />
      <circle cx="47" cy="20" r="13" fill="#d96631" />
      <path fill="#849257" d="M0 44l19-17 20 13 24-14 17 17v23H0Z" />
      <path fill="#354936" d="M0 41l10-6 16 12 27-7 27 3v23H0Z" />
      {index === 0 ? (
        <g transform="translate(4 19) scale(.41)">
          <Museum />
        </g>
      ) : index === 1 ? (
        <g>
          <path fill="#9b572e" d="M13 38h52v16H13z" />
          <path
            d="M16 54v9m13-9v9m17-9v9m15-9v9"
            stroke="#321d12"
            strokeWidth="4"
          />
          <path fill="#663e2a" d="M5 40L27 13l23-1 24 28Z" />
          <path
            d="M8 40l22-25 23 25"
            fill="#39291e"
            stroke="#ffeac2"
            strokeWidth="3"
          />
          <path d="M29 54V37h9v17" fill="#2b201a" />
          <path
            d="M12 54h56M42 51l11 14h8L50 51Z"
            fill="#d6ac72"
            stroke="#ffda92"
          />
          <circle cx="19" cy="44" r="9" fill="#798744" />
          <circle cx="65" cy="41" r="11" fill="#5a6a3c" />
        </g>
      ) : (
        <g transform="translate(7 4) scale(2.1)" color="#fff6d9">
          <Cherries />
        </g>
      )}
    </svg>
  );
}
export function CityStops({
  cafes,
  pick,
  expanded,
  setOpen,
}: {
  cafes: Cafe[];
  pick: (c: Cafe) => void;
  expanded: boolean;
  setOpen: (open: boolean) => void;
}) {
  const choices =
    slug === "da-nang"
      ? [
          ["da-nang-12", "Bạch Đằng", "Cộng"],
          ["da-nang-16", "Hải Châu", "Nam House"],
          ["da-nang-28", "Mỹ An", "XLIII"],
        ]
      : slug === "vung-tau"
        ? [
            ["vung-tau-10", "Hải Đăng", "Lightroom"],
            ["vung-tau-9", "Hạ Long", "Mũi Đá"],
            ["vung-tau-1", "Trần Phú", "Oasis Sea"],
          ]
        : stops;
  const options = choices.flatMap(([id, top, name], index) => {
    const c = cafes.find((c) => c.id === id);
    return c
      ? [
          <button
            key={id}
            title={c.name}
            aria-label={"Xem " + c.name}
            onClick={() => {
              pick(c);
              setOpen(false);
            }}
          >
            {coast ? (
              <i className="seaStamp">
                {index === 1 ? (
                  <Boat />
                ) : slug === "da-nang" ? (
                  <Bridge />
                ) : (
                  <Lighthouse />
                )}
              </i>
            ) : (
              <Stamp index={index} />
            )}
            <span>
              <small>{top}</small>
              {name}
            </span>
          </button>,
        ]
      : [];
  });
  if (!options.length) return null;
  return (
    <div className={"cityStops " + (expanded ? "opened" : "")}>
      <button
        className="cityToggle"
        aria-expanded={expanded}
        onClick={() => setOpen(!expanded)}
      >
        {coast ? <Boat /> : <Plateau />}
        {coast ? "Cà phê phố biển" : "Dấu ấn Ban Mê"}
        {expanded ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
      </button>
      {expanded && <div className="stopChoices">{options}</div>}
    </div>
  );
}
