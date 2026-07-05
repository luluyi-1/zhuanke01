# 专科志愿参考（本地站点）

这是一个本地静态网站，用于给高考生参考专科院校（山东/江苏）分数线与院校信息。

## 部署到 GitHub Pages 或 Vercel 的快速步骤

1. 在本地准备并提交（已完成）：
   ```bash
   git init
   git add .
   git commit -m "Initial site commit for deployment"
   ```

2. 使用 GitHub（推荐长期托管）：
   - 在 GitHub 上创建一个新仓库（例如 `zhuanke-reference`）。
   - 将本地仓库关联到远程并推送：
     ```bash
     git remote add origin https://github.com/<你的用户名>/<仓库名>.git
     git branch -M main
     git push -u origin main
     ```
   - 打开仓库 Settings → Pages，选择 `main` 分支（根目录）作为发布源，保存后等待几分钟，页面地址通常为 `https://<你的用户名>.github.io/<仓库名>/`。

3. 使用 Vercel（简洁自动化部署）：
   - 在 https://vercel.com 登录并新建项目，连接你的 GitHub 仓库，默认设置即可完成部署。

## 临时公网访问（仅供快速分享）：
- 使用 `ngrok` 或 `localtunnel`。

## 注意事项
- 如果包含敏感数据（API Key、个人信息），请先从 `data/` 中移除或过滤后再发布。

如果你同意，我可以现在把本地仓库初始化并提交（我将不会推送到远程，除非你授权并提供远程信息）。
# 专科志愿参考平台

一个面向高考生的简洁查询平台，用于查看山东、江苏两省专科院校的分数线、校园环境、地理位置和周边情况。

## 功能
- 省份、城市、分数筛选
- 院校搜索
- 收藏院校
- 支持从官网数据源更新数据

## 快速启动
1. 安装 Node.js
2. 在项目目录运行：
   - `npm install`
   - `npm start`
3. 打开浏览器访问：http://localhost:8000

## 数据更新
- 运行 `npm run scrape` 可生成最新的示例数据文件。
- 后续可继续接入真实官网抓取逻辑。
