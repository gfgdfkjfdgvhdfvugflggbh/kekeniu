# 可可牛网站项目交接记录

> 本文件是项目的长期上下文入口。每次开始新操作前先阅读；每次完成操作后更新“变更记录”“当前状态”和“待办”。不要在这里记录密码、SMTP 授权码、API Token 等敏感值。

## 项目定位

- 品牌：可可牛 / KOKO BOWL
- 站点：<https://www.kekeniu.vip>
- 仓库：<https://github.com/gfgdfkjfdgvhdfvugflggbh/kekeniu>
- 生产分支：`main`
- 部署：GitHub → Vercel → `www.kekeniu.vip`
- 项目目录：`/Users/ershat/Documents/kekeniu`

## 设计与叙事原则

- 暗红、米白、灰黑为主，整体要高级、克制、年轻，不俗气、不堆砌产品手册。
- 潮汕文化通过气质、工艺、日常感和叙事暗示，不直接贴标签或过度解释。
- 电脑端优先，同时兼顾移动端；避免页面像手机网页被放大。
- 首页核心交互：肉块、牛筋和圆形水珠落入锅内，落点要在锅内前景；清水波纹沿锅内胆边缘自然出现，肉块随后消失。
- 产品/图片素材要服务叙事，不要突兀地堆图或使用低清素材。
- 文案保留留白和余味，不把现场硬讲成卖点。

## 目录与关键文件

- `public/index.html`：页面结构、导航、首页交互、招聘区和对话框。
- `public/styles.css`：视觉样式、响应式布局、首页交互层和招聘区样式。
- `public/script.js`：滚动交互、导航、弹窗、招聘投递表单。
- `public/assets/`：页面素材；当前使用 `logo-koko-clean.png`，不要随意替换为旧 SVG。
- `api/apply.js`：Vercel Serverless 简历投递接口，解析 multipart、校验附件并通过 SMTP 发邮件。
- `vercel.json`：Vercel 函数配置。
- `.gitignore`：忽略 `.vercel` 和 `.env*`，防止本地凭证进入 GitHub。

## 招聘投递功能（当前已上线）

- 顶部导航“联系我们”已改为“加入我们”，目标锚点为 `#careers`。
- 招聘岗位：店长、值班主管、门店训练员、后厨作业员、前厅服务员、兼职。
- 用户填写姓名、电话、岗位、城市、经历并上传简历，附件限制为 4MB。
- 线上接口：`POST /api/apply`。
- 收件邮箱：`5113366@qq.com`。
- SMTP 环境变量已在 Vercel Production 配置并加密保存；授权码不写入代码、不写入本文件。
- 本地 `file://` 预览不会真实发信；真实发信必须在 Vercel 线上域名测试。

## 最近变更记录

### 2026-07-13

- 新增招聘区、岗位 JD、投递弹窗和简历附件表单。
- 新增 `api/apply.js`，支持 QQ SMTP 发信。
- 配置 Vercel Production SMTP 环境变量并重新部署。
- 已推送提交：`a561f56 add careers and resume application flow`。
- 增加本地 Vercel 凭证保护规则并推送提交：`f8678e1 ignore local vercel credentials`。
- 线上入口：<https://www.kekeniu.vip/#careers>。

## 每次操作的标准流程

1. 先阅读本文件和 `git status`，确认当前需求、部署状态及未提交文件。
2. 明确本次操作属于：视觉/交互、文案、素材、功能、部署或配置。
3. 只修改需求范围内的文件；不要覆盖用户已有的无关改动。
4. 修改后执行适当检查：`node --check`、HTML 解析、`git diff --check`，并进行本地或线上验证。
5. 更新本文件的“最近变更记录”“当前状态”和“待办”。
6. 用户要求上线时，只提交相关文件，推送 `main`，并返回线上测试链接。
7. 涉及密钥时只使用 Vercel 环境变量；绝不把密钥写进源码、日志、截图或 handoff。

## 当前状态

- 页面和招聘模块：已完成。
- SMTP 线上配置：已完成。
- 生产部署：已完成。
- 真实简历邮件：尚未用真实附件做最终验收，下一步可从线上“加入我们”提交一份测试简历并检查收件箱/垃圾箱。
- 未跟踪但属于既有工作区的素材：`public/assets/hero-pot-clean-cutout.webp`、`public/assets/hero-pot-clean-mask.webp`；除非用户明确要求，不要擅自加入提交。

## 待办

- 完成一次线上真实附件投递验收。
- 后续任何新需求先更新本文件，再开始修改代码。
