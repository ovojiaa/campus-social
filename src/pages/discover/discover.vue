<template>
  <view class="discover-page">
    <!-- 顶部标题 -->
    <view class="discover-header">
      <view class="header-left">
        <text class="header-title">发现</text>
        <text class="header-subtitle">{{ matches.length > 0 ? `今日匹配 · ${matches.length}人` : '今日匹配 · 0人' }}</text>
      </view>
      <view class="filter-btn">⚙️</view>
    </view>

    <!-- 匹配卡片 -->
    <swiper
      class="match-swiper"
      :current="currentIndex"
      @change="onSwipe"
      circular
    >
      <swiper-item v-for="(user, idx) in matches" :key="user._id || user.id">
        <view class="match-card" :class="{ active: idx === currentIndex }">
          <!-- 头像区 -->
          <view class="avatar-wrap">
            <image v-if="user.avatar" :src="user.avatar" class="avatar-lg-img" mode="aspectFill" />
            <view v-else class="avatar-lg" :style="{ background: user.color }">
              {{ user.nickname?.[0] || '?' }}
            </view>
            <view class="score-circle">
              <text class="score-num">{{ user.score }}</text>
              <text class="score-label">匹配</text>
            </view>
          </view>

          <!-- 基本信息 -->
          <view class="info-section">
            <view class="name-line">
              <text class="name-text">{{ user.nickname }}</text>
              <text v-if="user.grade" class="grade-badge">{{ user.grade }}</text>
              <text v-if="user.mbti" class="mbti-badge">{{ user.mbti }}</text>
            </view>
            <view class="info-row">
              <text class="info-item">🏫 {{ user.school }}</text>
              <text v-if="user.city" class="info-item">📍 {{ user.city }}</text>
            </view>
            <text v-if="user.bio" class="bio-text">"{{ user.bio }}"</text>
          </view>

          <!-- 兴趣标签 -->
          <view v-if="user.interests && user.interests.length" class="interest-section">
            <text class="interest-title">兴趣</text>
            <view class="interest-tags">
              <text v-for="t in user.interests" :key="t" class="interest-tag">{{ t }}</text>
            </view>
          </view>

          <!-- 操作按钮 -->
          <view class="action-bar">
            <view class="act-btn act-pass" @click="skipUser(idx)">
              <view class="act-circle act-circle-pass">
                <text class="act-letter">✕</text>
              </view>
              <text class="act-label">跳过</text>
            </view>
            <view class="act-btn act-star" @click="starUser(idx)">
              <view class="act-circle act-circle-star">
                <text class="act-letter">⭐</text>
              </view>
              <text class="act-label">超喜欢</text>
            </view>
            <view class="act-btn act-accept" @click="acceptUser(idx)">
              <view class="act-circle act-circle-accept">
                <text class="act-letter">💬</text>
              </view>
              <text class="act-label">打招呼</text>
            </view>
          </view>
        </view>
      </swiper-item>
    </swiper>

    <!-- 空状态 -->
    <view v-if="!loading && matches.length === 0" class="empty-state">
      <view class="empty-emoji">🔍</view>
      <text class="empty-title">{{ hasLoaded ? '今日匹配已用完' : '正在为你匹配...' }}</text>
      <text class="empty-desc">{{ hasLoaded ? '明天再来发现新朋友吧' : '请稍等片刻' }}</text>
      <view v-if="hasLoaded" class="refresh-btn" @click="loadMatches">刷新匹配</view>
    </view>

    <view v-if="loading" class="loading-tip">正在为你推荐匹配...</view>

    <!-- 匹配成功列表 -->
    <view v-if="matchedUsers.length" class="matched-section">
      <view class="section-title">
        <text class="title-emoji">🎉</text>
        <text class="title-text">匹配成功</text>
        <text class="title-count">{{ matchedUsers.length }}人</text>
      </view>
      <view v-for="u in matchedUsers" :key="u._id || u.id" class="matched-card" @click="startChat(u)">
        <image v-if="u.avatar" :src="u.avatar" class="matched-avatar-img" mode="aspectFill" />
        <view v-else class="matched-avatar" :style="{ background: u.color }">{{ u.nickname?.[0] || '?' }}</view>
        <view class="matched-info">
          <text class="matched-name">{{ u.nickname }}</text>
          <text class="matched-detail">{{ u.school }} · {{ u.grade || '' }}</text>
        </view>
        <view class="matched-action">
          <view class="chat-pill">发消息 ›</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, onUnmounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { matchApi, messageApi, userApi } from '@/utils/api.js'

const currentIndex = ref(0)
const matchedUsers = ref([])
const matches = ref([])
const loading = ref(false)
const hasLoaded = ref(false)

const COLORS = [
  'linear-gradient(135deg, #667eea, #764ba2)',
  'linear-gradient(135deg, #f093fb, #f5576c)',
  'linear-gradient(135deg, #4facfe, #00f2fe)',
  'linear-gradient(135deg, #43e97b, #38f9d7)',
  'linear-gradient(135deg, #fa709a, #fee140)',
]

const icebreaks = [
  '你最感兴趣的爱好是什么？',
  '你们学校有什么好吃的？',
  '最近在追什么剧？',
  '你最喜欢的校园角落？',
  '周末一般喜欢做什么？',
]

// 加载匹配列表
async function loadMatches() {
  loading.value = true
  hasLoaded.value = false
  try {
    const res = await matchApi.getDailyMatches()
    if (res.success && res.matches && res.matches.length > 0) {
      matches.value = res.matches.map((m, i) => ({
        ...m,
        color: COLORS[i % COLORS.length],
        score: m.score || Math.floor(Math.random() * 30 + 60),
      }))
    }
  } catch (e) {
    console.error('加载匹配失败:', e)
  }
  loading.value = false
  hasLoaded.value = true
}

// 加载已匹配用户
async function loadMatched() {
  try {
    const res = await matchApi.getMatched()
    if (res.success && res.matches) {
      matchedUsers.value = res.matches.map((m, i) => ({
        ...m,
        color: COLORS[i % COLORS.length],
      }))
    }
  } catch (e) {
    console.error('加载已匹配失败:', e)
  }
}

function onSwipe(e) { currentIndex.value = e.detail.current }

async function skipUser(idx) {
  matches.value.splice(idx, 1)
  if (currentIndex.value >= matches.value.length) currentIndex.value = Math.max(0, matches.value.length - 1)
  uni.showToast({ title: '已跳过', icon: 'none' })
}

async function starUser(idx) {
  const user = matches.value[idx]
  // 记录到 matches 表
  await saveMatch(user, 'starred')
  matchedUsers.value.push(user)
  matches.value.splice(idx, 1)
  if (currentIndex.value >= matches.value.length) currentIndex.value = Math.max(0, matches.value.length - 1)
  uni.showToast({ title: '⭐ 超喜欢！', icon: 'success' })
}

async function acceptUser(idx) {
  const user = matches.value[idx]
  // 创建匹配记录
  await saveMatch(user, 'accepted')
  matchedUsers.value.push(user)
  matches.value.splice(idx, 1)
  if (currentIndex.value >= matches.value.length) currentIndex.value = Math.max(0, matches.value.length - 1)
  uni.showToast({ title: '匹配成功！🎉', icon: 'success' })
}

// 保存匹配记录到数据库
async function saveMatch(user, status) {
  try {
    const db = wx.cloud.database()
    const loginRes = await wx.cloud.callFunction({ name: 'login' })
    const myOpenId = loginRes.result.user?._openid

    await db.collection('matches').add({
      data: {
        fromId: myOpenId,
        toId: user._openid || user.id,
        score: user.score,
        status,
        createdAt: new Date(),
      }
    })
  } catch (e) {
    console.error('保存匹配记录失败:', e)
  }
}

function startChat(user) {
  uni.navigateTo({
    url: `/pages/chat-detail/chat-detail?id=${user._openid || user.id}&name=${encodeURIComponent(user.nickname || '用户')}`
  })
}

onShow(() => {
  loadMatches()
  loadMatched()
})
</script>

<style scoped>
.discover-page { min-height: 100vh; background: #F2F4F8; }
.discover-header { background: #fff; padding: 16px 20px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #EAECEF; }
.header-left { display: flex; flex-direction: column; }
.header-title { font-size: 22px; font-weight: 700; color: #1D2129; }
.header-subtitle { font-size: 12px; color: #999; margin-top: 2px; }
.filter-btn { font-size: 22px; }
.loading-tip { text-align: center; padding: 40px; color: #999; font-size: 14px; }

.match-swiper { height: 520px; margin: 16px; }
.match-card { height: 100%; background: #fff; border-radius: 20px; padding: 22px; display: flex; flex-direction: column; box-shadow: 0 8px 32px rgba(0,0,0,0.08); opacity: 0.6; transition: opacity 0.3s; }
.match-card.active { opacity: 1; }
.avatar-wrap { display: flex; align-items: center; justify-content: space-between; margin-bottom: 18px; }
.avatar-lg { width: 72px; height: 72px; border-radius: 50%; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 28px; font-weight: 700; }
.avatar-lg-img { width: 72px; height: 72px; border-radius: 50%; }

.score-circle { width: 56px; height: 56px; border-radius: 50%; background: linear-gradient(135deg, #667eea, #764ba2); display: flex; flex-direction: column; align-items: center; justify-content: center; box-shadow: 0 4px 16px rgba(102,126,234,0.4); }
.score-num { font-size: 20px; font-weight: 800; color: #fff; line-height: 1; }
.score-label { font-size: 9px; color: rgba(255,255,255,0.8); }

.info-section { margin-bottom: 14px; }
.name-line { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
.name-text { font-size: 20px; font-weight: 700; color: #1D2129; }
.grade-badge { font-size: 11px; color: #667eea; background: #F0F0FF; padding: 3px 8px; border-radius: 8px; }
.mbti-badge { font-size: 11px; color: #fff; background: linear-gradient(135deg, #667eea, #764ba2); padding: 3px 10px; border-radius: 8px; font-weight: 600; }
.info-row { display: flex; gap: 12px; margin-bottom: 6px; }
.info-item { font-size: 13px; color: #666; }
.bio-text { font-size: 14px; color: #888; line-height: 1.6; font-style: italic; }

.interest-section { margin-bottom: 14px; }
.interest-title { font-size: 13px; font-weight: 600; color: #999; margin-bottom: 8px; display: block; }
.interest-tags { display: flex; flex-wrap: wrap; gap: 6px; }
.interest-tag { background: #F8F9FB; color: #555; padding: 5px 12px; border-radius: 14px; font-size: 12px; }

.action-bar { display: flex; justify-content: center; gap: 24px; margin-top: auto; padding-top: 14px; border-top: 1px solid #F0F2F5; }
.act-btn { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.act-label { font-size: 11px; color: #999; }
.act-circle { width: 52px; height: 52px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
.act-letter { font-size: 22px; }
.act-circle-pass { background: #fff; border: 2px solid #E8E8E8; }
.act-circle-pass .act-letter { color: #ccc; }
.act-circle-star { background: #fff; border: 2px solid #F5576C; }
.act-circle-star .act-letter { color: #F5576C; }
.act-circle-accept { background: linear-gradient(135deg, #667eea, #764ba2); }
.act-circle-accept .act-letter { color: #fff; }

.empty-state { display: flex; flex-direction: column; align-items: center; padding: 80px 20px; }
.empty-emoji { font-size: 64px; margin-bottom: 16px; }
.empty-title { font-size: 18px; font-weight: 600; color: #333; }
.empty-desc { font-size: 14px; color: #999; margin-top: 4px; }
.refresh-btn { background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; padding: 10px 30px; border-radius: 20px; font-size: 15px; font-weight: 500; margin-top: 20px; }

.matched-section { margin: 0 16px; }
.section-title { display: flex; align-items: center; gap: 6px; padding: 12px 0 14px; }
.title-emoji { font-size: 18px; }
.title-text { font-size: 17px; font-weight: 700; color: #1D2129; }
.title-count { font-size: 12px; color: #999; margin-left: 4px; }
.matched-card { display: flex; align-items: center; padding: 14px; background: #fff; border-radius: 14px; margin-bottom: 10px; box-shadow: 0 2px 8px rgba(0,0,0,0.04); }
.matched-avatar { width: 48px; height: 48px; border-radius: 50%; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 600; margin-right: 12px; }
.matched-avatar-img { width: 48px; height: 48px; border-radius: 50%; margin-right: 12px; }
.matched-info { flex: 1; min-width: 0; }
.matched-name { font-size: 15px; font-weight: 600; display: block; }
.matched-detail { font-size: 12px; color: #999; display: block; margin-top: 2px; }
.matched-action { flex-shrink: 0; }
.chat-pill { background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; padding: 6px 14px; border-radius: 16px; font-size: 13px; font-weight: 500; }
</style>
