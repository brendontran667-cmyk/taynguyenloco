import { region, slug } from "./region";

export function RegionalLogo() {
  return (
    <span className="regionalSignature" aria-hidden="true">
      <svg
        viewBox="0 0 52 60"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          d="M3 38V26a23 23 0 0 1 46 0v12M3 43q23 23 46 0"
          stroke="var(--gilt)"
        />
        {slug === "tay-nguyen" ? (
          <>
            <circle
              className="sealSun"
              cx="26"
              cy="17"
              r="7"
              fill="var(--gilt)"
              stroke="none"
            />
            <path d="M3 32l12-10 11 9 9-7 14 10M4 37q16-9 43 4M6 42q10-5 29 6M15 47q6-1 11 4M28 35q10-5 20 3" />
            <path d="M26 7V5M15 13l-2-1M37 13l2-1" stroke="var(--gilt)" />
          </>
        ) : slug === "da-nang" ? (
          <>
            <circle
              className="sealSun"
              cx="19"
              cy="20"
              r="7"
              fill="var(--gilt)"
              stroke="none"
            />
            <path d="M28 26V16h5v8m4-1v-4h4v5M3 36h46M13 36v4m20-4v4" />
            <path
              stroke="var(--gilt)"
              strokeWidth="2.5"
              d="M4 35q8-15 17-5t14 0q4-6 9-3l3 3-5-1"
            />
            <path d="M42 27l-2-4m2 6 2 3" stroke="var(--gilt)" />
          </>
        ) : (
          <>
            <path d="M19 38l4-17h7l3 15M21 21h11M23 18v-5h7v5m-9-5 5.5-5 5.5 5zM26.5 8V6" />
            <path d="M13 34l-3-6 6 3m20-7q3-3 5 0 1-3 4-3" />
            <path
              d="M23 28l7-3m-9 9 10-4"
              stroke="var(--gilt)"
              strokeWidth="2.7"
            />
            <path
              className="sealRay"
              d="M34 15l10-3v6zm-15 0L9 12v6z"
              fill="var(--gilt)"
              stroke="none"
            />
          </>
        )}
        {slug !== "tay-nguyen" && (
          <path d="M6 42q5 3 10 0t10 0 10 0 10 0M14 48q4-3 10 0t12 0" />
        )}
        <path d="M26 53l3 3-3 3-3-3z" stroke="none" fill="var(--gilt)" />
      </svg>
      <span>
        <b>Lô Cồ</b>
        <small>{region.name}</small>
      </span>
    </span>
  );
}
