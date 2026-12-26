import { region } from "./region";

export function RegionalLogo() {
  return (
    <span className="regionalSignature" aria-hidden="true">
      <small>{region.name}</small>
      <b>Lô Cồ</b>
      <svg viewBox="0 0 42 50" fill="currentColor">
        <g className="coffeeLeaves">
          <path d="M5 31C1 17 9 8 26 4c-3 13-6 21-18 25 4-8 9-13 13-18C14 16 9 22 5 31Z" />
          <path d="M12 31c7-11 18-12 28-7-7 10-15 13-25 9 5-3 11-5 19-7-8 0-16 2-22 5Z" />
        </g>
        <g fill="var(--fruitInk)">
          <circle cx="7" cy="39" r="5.1" />
          <circle cx="18.5" cy="42" r="4.2" />
        </g>
      </svg>
    </span>
  );
}
