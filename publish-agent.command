#!/bin/bash
# 双击此文件即可启动「小红书本机发布助手」
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "未找到 Node.js，请先安装 Node.js 18 或更高版本。"
  read -r -p "按回车键退出..."
  exit 1
fi

if [ ! -d "node_modules/playwright-core" ]; then
  echo "首次运行，正在安装依赖..."
  npm install --no-audit --no-fund || {
    echo "依赖安装失败，请检查网络后重试。"
    read -r -p "按回车键退出..."
    exit 1
  }
fi

echo "正在启动小红书本机发布助手..."
node publisher-agent/server.cjs
