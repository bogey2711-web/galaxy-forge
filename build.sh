#!/bin/bash
# Rebuilds index.html from the modules in src/
cd "$(dirname "$0")"
{ cat src/00_head.html; for f in src/1*.js src/2*.js src/3*.js src/4*.js src/5*.js src/6*.js src/7*.js src/8*.js; do cat "$f"; echo; done; echo "boot();"; echo "</script></body></html>"; } > index.html
node -e "
const fs=require('fs'),os=require('os'),path=require('path');const h=fs.readFileSync('index.html','utf8');const m=h.match(/<script>([\s\S]*)<\/script>/);const t=path.join(os.tmpdir(),'gf-check.js');fs.writeFileSync(t,m[1]);require('child_process').execSync('node --check '+t,{stdio:'inherit'});console.log('SYNTAX_OK');"
