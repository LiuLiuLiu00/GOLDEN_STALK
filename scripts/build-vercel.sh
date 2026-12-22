#!/usr/bin/env bash
set -euo pipefail

# Vercel 构建：编译 Nest + Vite，并把前端模板 index.html 放到 views/ 交给 Serverless 函数渲染，
# 避免 Vercel 把 dist/client/index.html 当作静态首页直接返回（那样模板占位符不会被替换）。
npm run build:prod
mkdir -p views
cp dist/client/index.html views/index.html
node -e "const fs=require('fs');const p='views/index.html';let s=fs.readFileSync(p,'utf8');s=s.split('{{appName}}').join('Golden Stalk');fs.writeFileSync(p,s);"
rm -f dist/client/index.html
