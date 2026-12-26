import { region, slug, coast } from "./region";
import { project, type Line, type Point } from "./geo";
import { dist, type Coords } from "./model";
type Node = { pt: Point; edges: Map<Node, number> };
let network: Node[] = [];
let pending: Promise<Line[]> | undefined;
export const tiles = () =>
  (pending ||= fetch(coast ? "./" + slug + ".json" : "/map.json").then((r) =>
    r.json(),
  ));
function graph(lines: Line[]) {
  const vertices = new Map<string, Node>();
  for (const [kind, c, xy] of lines) {
    if (
      kind !== "r" ||
      ![
        "primary",
        "trunk",
        "secondary",
        "tertiary",
        "minor",
        "service",
      ].includes(c)
    )
      continue;
    let last: Node | undefined;
    for (let i = 0; i < xy.length; i += 2) {
      const pt: Point = [xy[i], xy[i + 1]];
      let node = vertices.get(pt.join());
      if (!node) {
        node = { pt, edges: new Map() };
        vertices.set(pt.join(), node);
      }
      if (last) {
        const len = gap(last.pt, pt);
        node.edges.set(last, len);
        last.edges.set(node, len);
      }
      last = node;
    }
  }
  // Keep the connected street network for snapping, excluding isolated driveways.
  const seen = new Set<Node>();
  for (const n of vertices.values()) {
    if (seen.has(n)) continue;
    const nodes = [n];
    seen.add(n);
    for (let i = 0; i < nodes.length; i++)
      for (const dest of nodes[i].edges.keys()) {
        if (!seen.has(dest)) {
          seen.add(dest);
          nodes.push(dest);
        }
      }
    if (nodes.length > network.length) network = nodes;
  }
}
const gap = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const closest = (pt: Point) =>
  network.reduce((a, b) => (gap(a.pt, pt) < gap(b.pt, pt) ? a : b));
const cache = new Map<
  string,
  { points: Point[]; km: number; direct: boolean }
>();
export async function pathBetween(a: Coords, b: Coords) {
  const from = project(a),
    to = project(b),
    key = [...from, ...to].join();
  const saved = cache.get(key);
  if (saved) return saved;
  if (!network.length) graph(await tiles());
  const start = closest(from),
    end = closest(to),
    weights = new Map([[start, 0]]),
    via = new Map<Node, Node>(),
    next = new Map([[start, 0]]);
  while (next.size) {
    let current = start,
      minimum = Infinity;
    for (const [p, weight] of next)
      if (weight < minimum) {
        current = p;
        minimum = weight;
      }
    if (current === end) {
      const pts: Point[] = [to];
      let cur: Node | undefined = end;
      while (cur) {
        pts.push(cur.pt);
        cur = via.get(cur);
      }
      pts.push(from);
      const data = {
        points: pts.reverse(),
        km:
          (weights.get(end)! + gap(start.pt, from) + gap(end.pt, to)) *
          ((40075.017 * Math.cos((region.lat * Math.PI) / 180)) / 67108864),
        direct: false,
      };
      cache.set(key, data);
      return data;
    }
    next.delete(current);
    for (const [p, edge] of current.edges) {
      const d = weights.get(current)! + edge;
      if (d >= (weights.get(p) ?? Infinity)) continue;
      weights.set(p, d);
      via.set(p, current);
      next.set(p, d + gap(p.pt, to));
    }
  }
  const data = { points: [from, to], km: dist(a, b), direct: true };
  cache.set(key, data);
  return data;
}
