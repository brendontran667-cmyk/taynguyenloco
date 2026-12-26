import { build } from "esbuild";
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
const out = "docs";
await mkdir(out, { recursive: true });
await cp("public", out, { recursive: true });
await build({
  stdin: {
    contents:
      "import {createRoot} from 'react-dom/client'; import Page from './app/city'; createRoot(document.getElementById('root')).render(<Page/>);",
    resolveDir: process.cwd(),
    loader: "tsx",
  },
  define: {
    "process.env.NODE_ENV": '"production"',
    GITHUB_PAGES_BUILD: "true",
  },
  jsx: "automatic",
  bundle: true,
  minify: true,
  platform: "browser",
  target: "es2022",
  outfile: out + "/site.js",
  plugins: [
    {
      name: "relative-assets",
      setup(ctx) {
        ctx.onLoad({ filter: /\/app\/[^/]+\.tsx?$/ }, async ({ path }) => ({
          contents: (await readFile(path, "utf8")).replace(
            /(["'])\/(cafes\/|favicon\.svg|hills\.svg|branch\.svg|map\.json)/g,
            "$1./$2",
          ),
          loader: path.endsWith("tsx") ? "tsx" : "ts",
        }));
      },
    },
  ],
});
const css = (await readFile("app/globals.css", "utf8")).replace(
  /url\((['"]?)\//g,
  "url($1./",
);
await writeFile(out + "/site.css", css);
await writeFile(out + "/.nojekyll", "");
await build({
  stdin: {
    contents:
      "import {createRoot} from 'react-dom/client'; import Atlas from './app/atlas'; createRoot(document.getElementById('root')).render(<Atlas/>);",
    resolveDir: process.cwd(),
    loader: "tsx",
  },
  define: { "process.env.NODE_ENV": '"production"' },
  jsx: "automatic",
  bundle: true,
  minify: true,
  platform: "browser",
  target: "es2022",
  outfile: out + "/atlas.js",
});
for (const [slug, title, color] of [
  ["", "Lô Cồ · Bản đồ cà phê Việt Nam", "#354936"],
  ["tay-nguyen", "Tây Nguyên Lô Cồ · Bản đồ cà phê Buôn Ma Thuột", "#354936"],
  ["da-nang", "Đà Nẵng Lô Cồ · Bản đồ cà phê Đà Nẵng", "#123f63"],
  ["vung-tau", "Vũng Tàu Lô Cồ · Bản đồ cà phê Vũng Tàu", "#12504e"],
]) {
  const dir = slug ? out + "/" + slug : out;
  await mkdir(dir, { recursive: true });
  await writeFile(
    dir + "/index.html",
    `<!doctype html>
<html lang="vi" data-region="${slug}"><head><meta charset="utf-8">${slug ? '<base href="../">' : '<script>function legacy(){if(location.hash)location.replace("./tay-nguyen/"+location.search+location.hash)}legacy();addEventListener("hashchange",legacy)</script>'}
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${title}</title>
<meta name="theme-color" content="${color}"><meta name="description" content="${title}. Tìm quán, lưu những góc cà phê yêu thích và lên lịch trình khám phá.">
<link rel="icon" href="./favicon.svg"><link rel="stylesheet" href="./site.css"><script defer src="./${slug ? "site" : "atlas"}.js"></script></head>
<body><div id="root"></div><noscript>Hãy bật JavaScript để mở bản đồ cà phê.</noscript></body></html>`,
  );
}
