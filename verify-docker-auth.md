# Docker Hub 认证验证步骤

## 1. 检查GitHub Secrets

确认已添加以下secrets：
- ✅ `DOCKERHUB_USERNAME` = azhuoa
- ✅ `DOCKERHUB_TOKEN` = 你的Docker Hub访问令牌

## 2. 获取Docker Hub访问令牌

1. 登录 [Docker Hub](https://hub.docker.com)
2. 点击右上角头像 → `Account Settings`
3. 左侧选择 `Security`
4. 点击 `New Access Token`
5. 填写描述：`GitHub Actions CI/CD`
6. 权限选择：`Read & Write`
7. 生成并复制令牌

## 3. 验证令牌权限

确保令牌有以下权限：
- ✅ 读取仓库信息
- ✅ 推送镜像权限

## 4. 重新触发构建

完成secrets设置后，可以：
1. 重新推送v1.0标签，或
2. 手动触发GitHub Actions工作流

## 5. 检查构建日志

在GitHub仓库的 `Actions` 标签页查看构建详情，确认认证是否成功。

## 备用方案

如果Docker Hub认证持续失败，可以：
1. 暂时只推送到GitHub Container Registry (ghcr.io)
2. 使用GitHub Container Registry作为主要镜像仓库
3. ghcr.io是完全免费的公共仓库