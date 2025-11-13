# Docker 多注册表推送配置

这个 GitHub Actions 工作流支持同时推送到两个容器注册表：

## 1. GitHub Container Registry (ghcr.io)
- **地址**: `ghcr.io/你的用户名/仓库名`
- **认证**: 使用 GitHub 自动提供的 `GITHUB_TOKEN`
- **权限**: 自动配置，无需额外设置

## 2. Docker Hub (docker.io)
- **地址**: `docker.io/你的dockerhub用户名/仓库名`
- **认证**: 需要设置密钥

## 配置步骤

### 1. 修改 Docker Hub 用户名
编辑 `.github/workflows/docker-build.yml` 文件，将：
```yaml
DOCKERHUB_USERNAME: your-dockerhub-username  # 替换为你的Docker Hub用户名
```

改为你的实际 Docker Hub 用户名，例如：
```yaml
DOCKERHUB_USERNAME: johndoe
```

### 2. 添加 Docker Hub 密钥
在 GitHub 仓库设置中添加以下密钥：

1. 进入仓库的 `Settings` → `Secrets and variables` → `Actions`
2. 点击 `New repository secret`
3. 添加密钥：
   - **Name**: `DOCKERHUB_TOKEN`
   - **Value**: 你的 Docker Hub 访问令牌

#### 获取 Docker Hub 访问令牌：
1. 登录 [Docker Hub](https://hub.docker.com)
2. 进入 `Account Settings` → `Security`
3. 点击 `New Access Token`
4. 创建令牌并复制

### 3. 可选：修改镜像名称
如果你想使用不同的镜像名称，可以修改：

```yaml
# GitHub Container Registry
images: ${{ env.GHCR_REGISTRY }}/${{ env.IMAGE_NAME }}

# Docker Hub
images: ${{ env.DOCKERHUB_USERNAME }}/${{ env.IMAGE_NAME }}
```

## 推送结果

当推送到 master 分支或创建版本标签时，镜像会同时推送到：

- **GitHub**: `ghcr.io/用户名/仓库名:标签`
- **Docker Hub**: `用户名/仓库名:标签`

例如，对于 v1.0 版本：
- `ghcr.io/johndoe/simple-chat:v1.0`
- `johndoe/simple-chat:v1.0`

## 使用镜像

### 从 GitHub Container Registry 拉取：
```bash
docker pull ghcr.io/你的用户名/仓库名:v1.0
```

### 从 Docker Hub 拉取：
```bash
docker pull 你的用户名/仓库名:v1.0
```

## 故障排除

### Docker Hub 推送失败
- 检查 `DOCKERHUB_TOKEN` 是否正确
- 确认 Docker Hub 用户名是否正确
- 检查令牌是否有写权限

### GitHub Container Registry 推送失败
- 确认仓库的 Actions 权限设置
- 检查 `GITHUB_TOKEN` 是否有包写入权限

## 成本说明

- **GitHub Container Registry**: 公共仓库免费，私有仓库有免费额度
- **Docker Hub**: 免费账户可以创建 1 个私有仓库，公共仓库无限制