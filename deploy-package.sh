#!/bin/bash

# 创建部署包脚本
# 适用于没有Docker环境的部署

APP_NAME="simple-chat"
VERSION="1.0"
PACKAGE_NAME="${APP_NAME}-${VERSION}.tar.gz"

echo "创建部署包..."

# 创建临时目录
mkdir -p deploy/package

# 复制必要文件
cp -r server.js deploy/package/ 2>/dev/null || echo "server.js不存在"
cp -r public deploy/package/ 2>/dev/null || echo "public目录不存在"
cp -r src deploy/package/ 2>/dev/null || echo "src目录不存在"
cp package.json deploy/package/
cp package-lock.json deploy/package/ 2>/dev/null || echo "package-lock.json不存在"
cp pnpm-lock.yaml deploy/package/ 2>/dev/null || echo "pnpm-lock.yaml不存在"

# 创建部署脚本
cat > deploy/package/install.sh << 'EOF'
#!/bin/bash

# 安装依赖
echo "安装依赖..."
if command -v pnpm &> /dev/null; then
    pnpm install --prod
elif command -v npm &> /dev/null; then
    npm install --prod
else
    echo "请安装Node.js和npm"
    exit 1
fi

# 创建systemd服务（可选）
if command -v systemctl &> /dev/null; then
    read -p "是否创建systemd服务？(y/n): " create_service
    if [ "$create_service" = "y" ]; then
        cat > /etc/systemd/system/simple-chat.service << 'SERVICE'
[Unit]
Description=Simple Chat Application
After=network.target

[Service]
Type=simple
User=nodejs
WorkingDirectory=/opt/simple-chat
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=10
Environment=NODE_ENV=production
Environment=PORT=3000

[Install]
WantedBy=multi-user.target
SERVICE
        systemctl daemon-reload
        echo "服务已创建，可以使用以下命令管理："
        echo "systemctl start simple-chat"
        echo "systemctl enable simple-chat"
    fi
fi

echo "部署完成！运行方式："
echo "1. 直接运行: node server.js"
echo "2. 使用PM2: pm2 start server.js"
echo "3. 使用systemd: systemctl start simple-chat"
EOF

chmod +x deploy/package/install.sh

# 创建运行脚本
cat > deploy/package/run.sh << 'EOF'
#!/bin/bash
export NODE_ENV=production
export PORT=3000
node server.js
EOF

chmod +x deploy/package/run.sh

# 打包
cd deploy/package
tar -czf ../../${PACKAGE_NAME} .
cd ../..

# 清理
rm -rf deploy

echo "部署包创建完成: ${PACKAGE_NAME}"
echo "部署步骤："
echo "1. 解压: tar -xzf ${PACKAGE_NAME}"
echo "2. 运行安装脚本: ./install.sh"
echo "3. 启动应用: ./run.sh"