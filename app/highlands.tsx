import { coast, slug } from "./region";
import { CoastArt } from "./coast-art";
import { Museum } from "./ban-me";
import { useId } from "react";
// Original landscape. Separate layers keep the sun, swifts and coffee branch independent.
export function Highlands({ city = false }: { city?: boolean } = {}) {
  const prefix = useId();
  const ref =
    typeof location === "undefined" ? "" : location.pathname + location.search;
  if (coast) return <CoastArt city={slug} />;
  return (
    <svg
      className="highlands"
      viewBox="0 0 480 140"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={prefix + "daybreak"} x2="1" y2=".25">
          <stop stopColor="#fff9ea" />
          <stop offset=".55" stopColor="#faefd4" />
          <stop offset="1" stopColor="#f6daa7" />
        </linearGradient>
        <pattern
          id={prefix + "thatch"}
          width="4"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="skewX(-26)"
        >
          <rect width="4" height="6" fill="#9b4125" />
          <path d="M1 0v5" stroke="#dd8550" strokeWidth=".7" />
        </pattern>
        <g id={prefix + "pine"}>
          <path d="M0 0l-5 14 3-1-6 12 4-1-6 11 9-2v8h2v-8l9 2-6-11 4 1-6-12 3 1Z" />
        </g>
        <g id={prefix + "house"}>
          <path
            d="M2 0v-18h86V0M7-2V9m13-11V9m15-11V9m16-11V9m16-11V9m18-11V9"
            fill="#60351f"
            stroke="#452e20"
            strokeWidth="2"
          />
          <path d="M1-16h67v13H1z" fill="#c1743e" />
          {Array.from({ length: 16 }, (_, i) => (
            <path
              key={i}
              d={`M${i * 4 + 3}-15v12`}
              stroke="#844228"
              strokeWidth="1"
            />
          ))}
          <path
            d="M9-12h8v6H9zm20 0h8v6h-8zm19 0h8v6h-8zM72-13h10v12H72z"
            fill="#392c21"
          />
          <path
            d="M-7-14L9-40Q38-35 76-40L67-14Z"
            fill={"url(" + ref + "#" + prefix + "thatch)"}
            stroke="#632f21"
            strokeWidth="1.5"
          />
          <path d="M67-14l9-26 19 26Z" fill="#532d21" />
          <path d="M71-15l6-19 13 19M-6-17h73" stroke="#e0a368" fill="none" />
          <path
            d="M6-43Q35-37 79-43M-5-14h74M-1-1h92"
            stroke="#462d21"
            strokeWidth="2"
            fill="none"
          />
          <path d="M73 0l7 12h7L80 0z" fill="#e1aa6c" stroke="#532d21" />
        </g>
      </defs>
      <path
        fill={"url(" + ref + "#" + prefix + "daybreak)"}
        d="M0 0H480V140H0z"
      />
      <g className="sunrise">
        <circle
          cx={city ? "328" : "351"}
          cy="43"
          r="38"
          fill="#f5b667"
          opacity=".38"
        />
        <circle cx={city ? "328" : "351"} cy="43" r="30" fill="#dc6937" />
      </g>
      <path
        fill="#fff4d9"
        d="M268 40q7-4 17-3 13-10 25 0l31 3zM355 52q16-1 22-5 12-7 24 1l33 4z"
      />
      <g
        className="swifts"
        stroke="#613923"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      >
        <path d="M261 26q6-2 9 3 3-7 9-7m-2 11q4-1 6 2 1-4 6-5m-4-14q4-1 6 2 2-4 6-5" />
      </g>
      <path
        fill="#dbab78"
        d="M167 115l87-39 17 1 36-21 18 9 38-10 21 3 49-27 47 18v91H0Z"
      />
      <path
        fill="#96a17c"
        d="M0 114l56-15 28 4 32-7 45 12 55-19 18 1 39-16 45 8 55-17 38 4 69-35v106H0Z"
      />
      <path
        fill="#65785a"
        d="M0 103l49 9 54-8 66 15 66-22 51-10 34-15 39 13 53-12 68-20v87H0Z"
      />
      <g fill="#395940">
        {[
          275, 288, 298, 309, 324, 340, 352, 369, 395, 411, 425, 441, 451, 470,
        ].map((x, i) => (
          <use
            key={x}
            href={ref + "#" + prefix + "pine"}
            transform={`translate(${x} ${99 - (i % 4) * 6 - i * 2}) scale(${0.45 + i * 0.045})`}
          />
        ))}
      </g>
      <path d="M0 108Q122 142 225 106T480 96V140H0" fill="#879453" />
      <path
        fill="#f1cc88"
        d="M0 121q95-13 186-3t154-15q-30 17-107 23t-68 14H0Z"
      />
      {city ? (
        <g transform="translate(283 22) scale(1.05)">
          <Museum />
        </g>
      ) : (
        <>
          <use
            href={ref + "#" + prefix + "house"}
            transform="translate(293 103) scale(.56)"
          />
          <use
            href={ref + "#" + prefix + "house"}
            transform="translate(345 96)"
          />
        </>
      )}
      <path
        d="M0 117q74-8 174 23H0M235 140q99-34 157-33l88-22v55"
        fill="#415d37"
      />
      <g stroke="#adad64" strokeWidth="2.2" fill="none">
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d={`M${240 + i * 24} 144Q${325 + i * 9} 111 438 100`} />
        ))}
      </g>
      <path d="M0 125q57-4 123 15H0M330 140q97-22 150-45v45" fill="#233f30" />
      <g className="berries">
        {[
          [358, 120],
          [368, 131],
          [450, 99],
        ].map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            {Array.from({ length: 5 }, (_, i) => (
              <ellipse
                key={i}
                cy="-4"
                rx="2.5"
                ry="4"
                transform={`rotate(${i * 72})`}
                fill="#fffaf0"
              />
            ))}
            <circle r="2" fill="#d69227" />
          </g>
        ))}
        <image
          href="./branch.svg"
          width="171"
          height="81"
          x="323"
          y="89"
          transform="rotate(-9 462 111)"
        />
      </g>
    </svg>
  );
}
