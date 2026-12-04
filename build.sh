#!/bin/bash
cd "$(dirname "$0")"
{ cat src/00_head.html; for f in src/1*.js src/2*.js src/3*.js src/4*.js src/5*.js src/6*.js src/7*.js src/8*.js src/9*.js; do cat $f; echo; done; echo "boot();"; echo "</script></body></html>"; } > index.html
node -e "
const fs=require('fs');const h=fs.readFileSync('index.html','utf8');const m=h.match(/<script>([\s\S]*)<\/script>/);fs.writeFileSync('/tmp/check.js',m[1]);" && node --check /tmp/check.js && echo SYNTAX_OK; mkdir -p docs && node -e "
const fs=require('fs');let h=fs.readFileSync('index.html','utf8');
h=h.replace('<head>','<head>\n<script>window.__MOBILE=true;</script>').replace('<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">','<meta name=\"viewport\" content=\"width=device-width,initial-scale=1,viewport-fit=cover\">\n<meta name=\"theme-color\" content=\"#0b111c\">\n<meta name=\"apple-mobile-web-app-capable\" content=\"yes\">\n<link rel=\"manifest\" href=\"manifest.json\">\n<link rel=\"apple-touch-icon\" href=\"icon.png\">').replace(/<title>[^<]*<\/title>/,'<title>Galaxy Forge — Player</title>');
fs.writeFileSync('docs/index.html',h);"
cp -f build/icon.png docs/icon.png 2>/dev/null
wc -c index.html docs/index.html
