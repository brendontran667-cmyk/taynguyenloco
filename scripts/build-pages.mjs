import { build } from "esbuild";
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
const out = "docs";
await mkdir(out, { recursive: true });
await cp("public", out, { recursive: true });
await build({
  stdin: {
    contents:
      "import {createRoot} from 'react-dom/client'; import Page from './app/page'; createRoot(document.getElementById('root')).render(<Page/>);",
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
await writeFile(
  out + "/index.html",
  `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Tây Nguyên Lô Cồ · Bản đồ cà phê Buôn Ma Thuột</title>
<meta name="theme-color" content="#354936"><meta name="description" content="Tìm quán, lưu những góc cà phê yêu thích và lên lịch trình khám phá Buôn Ma Thuột.">
<link rel="icon" href="./favicon.svg"><link rel="stylesheet" href="./site.css"><script defer src="./site.js"></script></head>
<body><div id="root"></div><noscript>Hãy bật JavaScript để mở bản đồ cà phê.</noscript></body></html>`,
);
