import { regions, type Region } from "./region";
export function ScenicTitle({
  id,
  caption,
  name,
}: {
  id: Region;
  caption?: string;
  name?: string;
}) {
  return (
    <span className={"sceneTitle " + id}>
      <img alt="" className="backdrop" src={"./" + id + ".webp"} />
      <span className="sceneType">{name || regions[id].name}</span>
      {id === "da-nang" ? (
        <img alt="" className="foreground" src="./da-nang.webp" />
      ) : id === "vung-tau" ? (
        <span className="lighthouse" aria-hidden="true">
          <img alt="" src="./hai-dang.webp" />
          <i />
        </span>
      ) : (
        <span className="coffeeSprig" aria-hidden="true">
          <img alt="" src="./coffee-sprig.svg" />
        </span>
      )}

      <small>{caption || regions[id].intro}</small>
    </span>
  );
}
