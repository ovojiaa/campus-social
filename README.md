# Campus Social · 校园社交小程序

> 基于性格（MBTI）与兴趣的校园匹配社交 —— Tinder 式滑卡 + 实时聊天 + 动态广场。
> Vue 3 + uni-app + 微信云开发（云函数 + 云数据库 + 云存储），前后端独立完成。

## ✨ 功能特性

- **每日智能匹配**：自研匹配推荐算法（见下文），云端计算并缓存当日推荐列表
- **Tinder 式滑卡**：左滑跳过 / 右滑超喜欢，匹配分可视化圆环 + MBTI + 兴趣标签
- **实时聊天**：消息历史、未读数、已读回执
- **动态广场**：发帖（支持云存储图片上传）、点赞、按学校 / 同城过滤的推荐流
- **个人主页**：资料编辑、MBTI、兴趣、学校 / 城市

## 🛠 技术栈

| 层 | 技术 |
|---|---|
| 前端 | Vue 3（Composition API / `<script setup>`）· uni-app · Vite |
| 后端 | 微信云开发 · 云函数（Node.js）· 云数据库 · 云存储 |
| 平台 | 微信小程序 / 多端 |

## 🧠 每日匹配算法

加权评分，在 `matchDaily` 云函数中批量计算并缓存当日结果：

```
score = MBTI 兼容度   × 0.30
      + 兴趣 Jaccard 相似度 × 0.40
      + 学校 / 同城加分   × 0.30
```

- **MBTI 兼容矩阵**：16 × 16 兼容度查表
- **兴趣相似度**：标签集合的 Jaccard 系数 `|A ∩ B| / |A ∪ B|`
- **学校 / 同城**：同校、同城额外加权

## ☁️ 云函数清单（13 个）

`login` · `getUser` · `updateUser` · `matchDaily` · `getMatched` · `getPosts` · `createPost` · `likePost` · `sendMsg` · `getMsgHistory` · `markMsgRead` · `getUnreadCount` · `sendMessage`

统一通过 `src/utils/api.js` 的 `callFunction` 封装调用，含错误处理与 openId 缓存；图片上传走 `wx.cloud.uploadFile`。

## 📂 项目结构

```
src/
├── pages/            # 页面：discover 发现 / chat 聊天 / profile 我的 …
├── cloudfunctions/   # 13 个云函数
├── utils/api.js      # 云开发 API 封装
├── pages.json        # 路由配置
└── manifest.json
```

## 🚀 运行

1. 安装依赖：`npm install`
2. 用 **HBuilderX** 打开项目，或 CLI：`npm run dev:mp-weixin`
3. **微信开发者工具** 导入 `dist/dev/mp-weixin`，开通云开发环境
4. 上传并部署全部云函数

> 微信小程序项目，需在微信开发者工具中运行。
