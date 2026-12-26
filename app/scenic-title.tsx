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
      <img alt="" className="foreground" src={"./" + id + ".webp"} />
      <small>{caption || regions[id].intro}</small>
    </span>
  );
}
