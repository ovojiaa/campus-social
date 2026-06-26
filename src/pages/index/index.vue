<template>
  <view class="index-page">
    <!-- 顶部 -->
    <view class="nav-header">
      <view class="nav-inner">
        <view class="brand">
          <text class="brand-icon">🎓</text>
          <text class="brand-name">Campus</text>
        </view>
        <view class="search-mini">
          <text class="search-mini-icon">🔍</text>
          <text class="search-mini-text">搜索动态...</text>
        </view>
      </view>
    </view>

    <!-- Tab -->
    <view class="tabs-bar">
      <view v-for="tab in tabs" :key="tab.key"
        :class="['tab-pill', { active: currentTab === tab.key }]"
        @click="switchTab(tab.key)">
        {{ tab.label }}
      </view>
    </view>

    <!-- 列表 -->
    <scroll-view class="post-scroll" scroll-y refresher-enabled
      :refresher-triggered="refreshing" @refresherrefresh="loadPosts">

      <!-- 发布入口 -->
      <view class="publish-row" @click="showPublish = true">
        <view class="avatar-lg" :style="{ background: userColor }">{{ userLetter }}</view>
        <view class="publish-hint">分享今天的校园生活 ✨</view>
        <view class="pub-btn">发布</view>
      </view>

      <!-- 加载中 -->
      <view v-if="loading" class="loading-tip">加载中...</view>

      <!-- 动态卡片 -->
      <view v-for="post in posts" :key="post._id || post.id" class="post-card">
        <view class="post-header">
          <view class="avatar-sm" :style="{ background: post.color }">
            {{ post.user?.nickname?.[0] || post.nickname?.[0] || '?' }}
          </view>
          <view class="user-detail">
            <view class="name-school">
              <text class="user-name">{{ post.user?.nickname || post.nickname }}</text>
              <text class="school-tag">{{ post.user?.school || post.school }}</text>
            </view>
            <text class="time-text">{{ post.timeAgo }}</text>
          </view>
        </view>

        <text class="post-content">{{ post.content }}</text>

        <!-- 图片 -->
        <view v-if="post.images && post.images.length" class="img-grid">
          <view v-for="(img, idx) in post.images.slice(0, 9)" :key="idx"
            class="img-thumb-wrap" @click="previewImg(post.images, idx)">
            <image :src="img" mode="aspectFill" class="img-thumb" />
          </view>
        </view>

        <!-- 话题 -->
        <view v-if="post.tags && post.tags.length" class="tag-pills">
          <text v-for="t in post.tags" :key="t" class="tag-pill"># {{ t }}</text>
        </view>

        <!-- 互动 -->
        <view class="post-footer">
          <view class="footer-item" :class="{ active: post.liked }" @click="toggleLike(post)">
            <text class="footer-icon">{{ post.liked ? '❤️' : '🤍' }}</text>
            <text class="footer-num">{{ post.likeCount || 0 }}</text>
          </view>
          <view class="footer-item" @click="viewPost(post)">
            <text class="footer-icon">💬</text>
            <text class="footer-num">{{ post.commentCount || 0 }}</text>
          </view>
          <view class="footer-item">
            <text class="footer-icon">🔗</text>
            <text class="footer-num">分享</text>
          </view>
        </view>
      </view>

      <!-- 空状态 -->
      <view v-if="!loading && posts.length === 0" class="empty-tip">
        <text class="empty-emoji">📝</text>
        <text class="empty-text">还没有动态</text>
        <text class="empty-desc">来做第一个发帖的人吧</text>
      </view>
    </scroll-view>

    <!-- 发布弹窗 -->
    <view v-if="showPublish" class="modal-bg" @click.self="showPublish = false">
      <view class="publish-panel">
        <view class="panel-top">
          <text class="panel-title">发布动态</text>
          <view class="panel-close" @click="showPublish = false">✕</view>
        </view>
        <textarea v-model="publishContent" class="write-box"
          placeholder="今天发生了什么有趣的事？" maxlength="500" auto-height />

        <!-- 图片预览 -->
        <view v-if="publishImages.length" class="img-preview">
          <view v-for="(img, idx) in publishImages" :key="idx" class="preview-item">
            <image :src="img" mode="aspectFill" class="preview-img" />
            <view class="preview-remove" @click="removeImage(idx)">✕</view>
          </view>
        </view>

        <view class="publish-bottom">
          <view class="attach-row">
            <view class="attach-btn" @click="chooseImage">
              <text v-if="publishImages.length">📷 ({{ publishImages.length }}/9)</text>
              <text v-else>📷 选择图片</text>
            </view>
          </view>
          <view class="publish-row2">
            <text class="char-tip">{{ publishContent.length }}/500</text>
            <button class="publish-submit" :class="{ disabled: !publishContent.trim() && publishImages.length === 0 }"
              @click="doPublish">
              {{ publishing ? '发布中...' : '发布'}}
            </button>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { postApi, uploadImage } from '@/utils/api.js'

const currentTab = ref('recommend')
const tabs = [
  { key: 'recommend', label: '推荐' },
  { key: 'school', label: '本校' },
  { key: 'nearby', label: '同城' },
]

const refreshing = ref(false)
const loading = ref(false)
const showPublish = ref(false)
const publishContent = ref('')
const publishImages = ref([])
const publishing = ref(false)
const userLetter = ref('我')
const userColor = 'linear-gradient(135deg, #667eea, #764ba2)'

const COLORS = [
  'linear-gradient(135deg, #667eea, #764ba2)',
  'linear-gradient(135deg, #f093fb, #f5576c)',
  'linear-gradient(135deg, #4facfe, #00f2fe)',
  'linear-gradient(135deg, #43e97b, #38f9d7)',
  'linear-gradient(135deg, #fa709a, #fee140)',
]

const posts = ref([])

// 加载动态（从云开发）
async function loadPosts() {
  if (!refreshing.value) loading.value = true
  try {
    const res = await postApi.getList(currentTab.value)
    if (res.success && res.posts) {
      posts.value = res.posts.map((p, i) => ({
        ...p,
        color: COLORS[i % COLORS.length],
        timeAgo: timeAgo(p.createdAt),
        liked: false,
      }))
    }
  } catch (e) {
    console.error('加载动态失败:', e)
    // 如果云函数还没部署好，先显示模拟数据
    if (posts.value.length === 0) {
      posts.value = getMockPosts()
    }
  }
  loading.value = false
  refreshing.value = false
}

function switchTab(key) {
  currentTab.value = key
  loadPosts()
}

function toggleLike(post) {
  post.liked = !post.liked
  post.likeCount = (post.likeCount || 0) + (post.liked ? 1 : -1)
}

function previewImg(images, idx) {
  uni.previewImage({ current: idx, urls: images })
}

function viewPost(post) {
  uni.navigateTo({ url: `/pages/post-detail/post-detail?id=${post._id}` })
}

// 选择图片
function chooseImage() {
  const remain = 9 - publishImages.value.length
  if (remain <= 0) { uni.showToast({ title: '最多9张图片', icon: 'none' }); return }
  uni.chooseImage({
    count: remain,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: (res) => {
      publishImages.value.push(...res.tempFilePaths)
    }
  })
}

function removeImage(idx) {
  publishImages.value.splice(idx, 1)
}

// 发布动态（上传到云开发）
async function doPublish() {
  if (!publishContent.value.trim() && publishImages.value.length === 0) return

  publishing.value = true
  uni.showLoading({ title: '发布中...' })

  try {
    // 先上传图片
    const imageUrls = []
    for (const path of publishImages.value) {
      const res = await uploadImage(path)
      if (res.success) imageUrls.push(res.url)
    }

    // 调用云函数
    const res = await postApi.create({
      content: publishContent.value,
      images: imageUrls,
      tags: [],
      visibility: 'public',
    })

    if (res.success) {
      // 刷新列表
      await loadPosts()
      publishContent.value = ''
      publishImages.value = []
      showPublish.value = false
      uni.showToast({ title: '发布成功 ✨', icon: 'success' })
    } else {
      uni.showToast({ title: '发布失败', icon: 'none' })
    }
  } catch (e) {
    console.error('发布失败:', e)
    uni.showToast({ title: '发布失败', icon: 'none' })
  }

  publishing.value = false
  uni.hideLoading()
}

// 时间格式化
function timeAgo(date) {
  if (!date) return '刚刚'
  const now = new Date()
  const d = new Date(date)
  const diff = Math.floor((now - d) / 1000)
  if (diff < 60) return '刚刚'
  if (diff < 3600) return Math.floor(diff / 60) + '分钟前'
  if (diff < 86400) return Math.floor(diff / 3600) + '小时前'
  return Math.floor(diff / 86400) + '天前'
}

// 模拟数据（备用）
function getMockPosts() {
  return [
    { id: '1', nickname: '小明同学', school: '北京大学', content: '今天的校园跑完成了！3.5km 🏃', images: [], tags: ['校园跑'], likeCount: 23, commentCount: 5, liked: false, timeAgo: '10分钟前', color: COLORS[0] },
    { id: '2', nickname: '摄影爱好者', school: '清华大学', content: '春天的清华园太美了 🌸', images: ['/static/logo.png'], tags: ['清华校园'], likeCount: 156, commentCount: 23, liked: true, timeAgo: '30分钟前', color: COLORS[1] },
    { id: '3', nickname: '代码达人', school: '浙江大学', content: '用一周写了个校园社交小程序！', images: [], tags: ['独立开发'], likeCount: 89, commentCount: 17, liked: false, timeAgo: '1小时前', color: COLORS[2] },
  ]
}

// 页面加载
onShow(() => {
  loadPosts()
})
</script>

<style scoped>
.index-page { min-height: 100vh; background: #F2F4F8; }
.nav-header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 16px 16px 14px; padding-top: 44px; }
.nav-inner { display: flex; align-items: center; gap: 12px; }
.brand { display: flex; align-items: center; gap: 6px; }
.brand-icon { font-size: 22px; }
.brand-name { font-size: 18px; font-weight: 700; color: #fff; }
.search-mini { flex: 1; background: rgba(255,255,255,0.2); border-radius: 20px; padding: 8px 14px; display: flex; align-items: center; gap: 6px; }
.search-mini-icon { font-size: 13px; }
.search-mini-text { font-size: 13px; color: rgba(255,255,255,0.7); }
.tabs-bar { background: #fff; padding: 10px 16px; display: flex; gap: 10px; border-bottom: 1px solid #EAECEF; }
.tab-pill { flex: none; padding: 6px 16px; border-radius: 16px; font-size: 13px; color: #666; background: #F2F4F8; }
.tab-pill.active { background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; font-weight: 600; }
.post-scroll { height: calc(100vh - 140px); }
.loading-tip { text-align: center; padding: 20px; color: #999; font-size: 14px; }

.publish-row { display: flex; align-items: center; padding: 14px 16px; margin: 12px 16px; background: #fff; border-radius: 14px; gap: 12px; box-shadow: 0 2px 12px rgba(0,0,0,0.04); }
.avatar-lg { width: 44px; height: 44px; border-radius: 50%; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 600; }
.publish-hint { flex: 1; color: #999; font-size: 14px; }
.pub-btn { background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; padding: 4px 14px; border-radius: 12px; font-size: 13px; }

.post-card { background: #fff; margin: 12px 16px; border-radius: 14px; padding: 16px; box-shadow: 0 2px 12px rgba(0,0,0,0.04); }
.post-header { display: flex; align-items: center; margin-bottom: 14px; }
.avatar-sm { width: 40px; height: 40px; border-radius: 50%; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 600; margin-right: 10px; }
.user-detail { flex: 1; }
.name-school { display: flex; align-items: center; gap: 8px; }
.user-name { font-size: 15px; font-weight: 600; color: #1D2129; }
.school-tag { font-size: 11px; color: #999; background: #F2F4F8; padding: 2px 8px; border-radius: 8px; }
.time-text { font-size: 12px; color: #999; margin-top: 2px; display: block; }
.post-content { font-size: 15px; line-height: 1.7; color: #333; display: block; margin-bottom: 12px; white-space: pre-line; }
.img-grid { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
.img-thumb-wrap { width: calc((100% - 12px) / 3); height: 110px; border-radius: 10px; overflow: hidden; }
.img-thumb { width: 100%; height: 100%; }
.tag-pills { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
.tag-pill { font-size: 12px; color: #667eea; background: #F0F0FF; padding: 4px 10px; border-radius: 10px; }
.post-footer { display: flex; justify-content: space-around; padding-top: 12px; border-top: 1px solid #F0F2F5; }
.footer-item { display: flex; align-items: center; gap: 4px; }
.footer-icon { font-size: 18px; }
.footer-num { font-size: 13px; color: #999; }
.footer-item.active .footer-num { color: #FF4D4F; }

.empty-tip { display: flex; flex-direction: column; align-items: center; padding: 60px 20px; }
.empty-emoji { font-size: 48px; margin-bottom: 12px; }
.empty-text { font-size: 16px; color: #666; }
.empty-desc { font-size: 13px; color: #999; margin-top: 4px; }

.modal-bg { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); z-index: 100; display: flex; align-items: flex-end; }
.publish-panel { background: #fff; border-radius: 20px 20px 0 0; padding: 20px; width: 100%; }
.panel-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.panel-title { font-size: 18px; font-weight: 700; color: #1D2129; }
.panel-close { width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; font-size: 20px; color: #999; }
.write-box { width: 100%; min-height: 100px; font-size: 15px; background: #F8F9FB; border-radius: 12px; padding: 14px; }

.img-preview { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
.preview-item { position: relative; width: 80px; height: 80px; border-radius: 8px; overflow: hidden; }
.preview-img { width: 100%; height: 100%; }
.preview-remove { position: absolute; top: 2px; right: 2px; width: 20px; height: 20px; background: rgba(0,0,0,0.5); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 12px; }

.publish-bottom { margin-top: 14px; }
.attach-row { display: flex; gap: 10px; margin-bottom: 14px; }
.attach-btn { background: #F8F9FB; padding: 8px 14px; border-radius: 12px; font-size: 13px; color: #667eea; }
.publish-row2 { display: flex; justify-content: space-between; align-items: center; }
.char-tip { font-size: 12px; color: #999; }
.publish-submit { background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; border: none; border-radius: 20px; padding: 8px 28px; font-size: 15px; font-weight: 600; }
.publish-submit.disabled { opacity: 0.5; }
</style>
