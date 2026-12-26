import { type Region } from "./region";
export function CoastArt({ city }: { city: Region }) {
  const river = city === "da-nang";
  return (
    <svg
      className="highlands seaScene"
      viewBox="0 0 480 140"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <rect width="480" height="140" fill={river ? "#e1f4f8" : "#ffeace"} />
      <circle
        className="sunrise"
        cx="337"
        cy="47"
        r="35"
        fill={river ? "#ffc55b" : "#fd925c"}
      />
      <path
        d="M223 49q42-2 54-6 17-9 33 1l44 5M363 29l40-4q22-15 37-1l40 5"
        fill="#fff9ee"
      />
      <path
        className="swifts"
        d="M239 24q7-2 10 4 4-6 10-5m10-8q5 0 7 4 4-5 8-5m-18 18q4 0 6 3l6-4"
        fill="none"
        stroke="#365462"
      />
      <path
        d="M180 105l91-40 35 9 24-10 36 11 75-43 39 23v65H180Z"
        fill={river ? "#85b7be" : "#8bb5a0"}
      />
      <path
        d="M0 100Q75 88 172 101T480 85V140H0Z"
        fill={river ? "#4898b7" : "#50b6b6"}
      />
      <path
        d="M0 114q113-20 195-4t285-9v39H0Z"
        fill={river ? "#226890" : "#13787e"}
      />
      <g
        className="surf"
        fill="none"
        stroke="#d5f5ec"
        strokeWidth="1.4"
        opacity=".8"
      >
        <path d="M-12 118q36-6 76 0t90-4m37 7h39m18-4h43m-255 12h76m245-15h77m-273 16h77m-157-6h73m108 3h81" />
        <path d="M308 106h54m-46 6h32m-39 7h45m-29 6h20" stroke="#ffdd99" />
      </g>
      {river ? (
        <g className="bridgeScene">
          <g fill="#366381">
            {[38, 27, 44, 64, 27, 43, 32, 50, 57, 38, 25, 42, 31, 49].map(
              (h, i) => (
                <g key={i} transform={`translate(${282 + i * 14} 92)`}>
                  <rect width={12} y={-h} height={h} />
                  <path
                    stroke="#cce5dc"
                    strokeWidth="2"
                    strokeDasharray="2 4"
                    d={`M4 -5v-${h - 9}m4 0v${h - 9}`}
                  />
                </g>
              ),
            )}
          </g>
          <path
            d="M215 96H480M268 96v17m70-17v18m75-18v17"
            stroke="#193f5c"
            strokeWidth="6"
          />
          <path
            d="M243 95Q293 41 326 88T414 69Q433 37 460 59"
            stroke="#9e4517"
            strokeWidth="14"
            fill="none"
          />
          <path
            d="M243 95Q293 41 326 88T414 69Q433 37 460 59"
            stroke="#ffbc31"
            strokeWidth="10"
            fill="none"
          />
          <path
            d="M243 95Q293 41 326 88T414 69Q433 37 460 59"
            stroke="#ffe19b"
            strokeDasharray="2 4"
            strokeWidth="9"
            fill="none"
            className="scales"
          />
          <path
            d="M432 54l-13-15 20 6-5-12 19 14 14-1 11 10-8 7-14-2 9 7-17-1Z"
            fill="#faa81a"
            stroke="#a84a16"
          />
          <circle cx="459" cy="53" r="2.6" fill="#743521" />
          <path d="M215 96H480" stroke="#ffe28f" strokeWidth="3" />
        </g>
      ) : (
        <g>
          <path d="M243 140q32-18 75-26t61-27l35-4 66-26v83Z" fill="#285d4d" />
          <path d="M270 140q66-14 87-29t85-13l38-13v55Z" fill="#224340" />
          <path d="M374 95l7-57h20l9 57Z" fill="#fffdf1" stroke="#674e3c" />
          <path d="M395 41l6 1 8 52h-10Z" fill="#d5c6aa" />
          <path d="M378 38h26v5h-26zM375 26l16-11 16 11Z" fill="#bc4632" />
          <path d="M380 27h22v10h-22Z" fill="#174554" />
          <path d="M383 32h16" stroke="#ffdd90" strokeWidth="6" />
          <path
            className="beacon"
            fill="#fffdf4"
            opacity=".7"
            d="M383 32L264 9v44z"
          />
          <path
            d="M391 14v-6m0 46v7m0 7v6m0 9v10"
            stroke="#174554"
            strokeWidth="4"
          />
          <path d="M285 112h38l-10 7h-21Z" fill="#99452c" />
          <path d="M303 79v31h-19zm3 7v24h12Z" fill="#fff4d3" />
          <path d="M417 140l22-78" stroke="#633b24" strokeWidth="6" />
          <path
            d="M438 65q-25-20-45 3l40-4q-26 4-28 31l34-28q20 13 25 30 8-25-19-33 20-6 36 6-2-22-34-12 15-18 34-20-30-9-42 18-7-26-28-24Z"
            fill="#1c4a3e"
          />
        </g>
      )}
    </svg>
  );
}
export function Lighthouse() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      <path d="M10 26l3-14h6l3 14M10 12h12M12 11V6l4-3 4 3v5M2 28q3-4 7 0t7 0 7 0 7 0M2 6l7 2-7 3m28-5-7 2 7 3" />
      <path stroke="#ffaf72" d="M13 18h6m-4-9h2" />
    </svg>
  );
}
export function Bridge() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      <path d="M1 19h30M7 19v6m16-6v6M2 27q4-3 8 0t8 0 8 0M3 18q6-17 12-4t11-6" />
      <path stroke="#ffc05a" d="M2 16q6-17 12-4t11-6l5 4-6 1" />
    </svg>
  );
}
export function Boat() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      <path d="M3 20h26l-5 6H8zm12-2V3L5 18ZM19 7l8 11h-8Z" />
    </svg>
  );
}
