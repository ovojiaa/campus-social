<template>
  <view class="chat-page">
    <!-- 顶部 -->
    <view class="chat-header">
      <text class="header-title">消息</text>
      <view class="header-action">
        <text class="header-btn">✏️</text>
      </view>
    </view>

    <!-- 消息列表 -->
    <scroll-view class="chat-scroll" scroll-y>
      <view v-for="chat in chats" :key="chat.openid" class="chat-item" @click="openChat(chat)">
        <view class="chat-avatar-wrap">
          <image v-if="chat.avatar" :src="chat.avatar" class="chat-avatar-img" mode="aspectFill" />
          <view v-else class="chat-avatar" :style="{ background: chat.color }">
            <text class="avatar-letter">{{ chat.nickname[0] || '?' }}</text>
          </view>
          <view v-if="chat.unread" class="unread-dot">
            <text class="unread-num">{{ chat.unread }}</text>
          </view>
        </view>

        <view class="chat-body">
          <view class="chat-top">
            <text class="chat-name">{{ chat.nickname }}</text>
            <text class="chat-time">{{ chat.timeStr }}</text>
          </view>
          <view class="chat-bottom">
            <text class="chat-last-msg" :class="{ bold: chat.unread }">{{ chat.lastMsg }}</text>
          </view>
        </view>
      </view>

      <view v-if="!loading && chats.length === 0" class="empty-state">
        <text class="empty-emoji">💬</text>
        <text class="empty-title">暂无消息</text>
        <text class="empty-desc">去发现页认识新朋友吧</text>
        <navigator url="/pages/discover/discover" open-type="switchTab" class="go-btn">去发现</navigator>
      </view>

      <view v-if="loading" class="loading-tip">加载中...</view>
    </scroll-view>

    <!-- 系统通知 -->
    <view class="notice-card">
      <view class="notice-row">
        <view class="notice-icon-wrap">
          <text class="notice-emoji">📢</text>
        </view>
        <view class="notice-body">
          <text class="notice-title">系统通知</text>
          <text class="notice-desc">查看匹配结果和系统消息</text>
        </view>
        <text class="notice-arrow">›</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, onUnmounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { messageApi } from '@/utils/api.js'

const chats = ref([])
const loading = ref(false)
let myOpenId = ''

const COLORS = [
  'linear-gradient(135deg, #667eea, #764ba2)',
  'linear-gradient(135deg, #f093fb, #f5576c)',
  'linear-gradient(135deg, #4facfe, #00f2fe)',
  'linear-gradient(135deg, #43e97b, #38f9d7)',
  'linear-gradient(135deg, #fa709a, #fee140)',
]

// 加载聊天列表
async function loadChats() {
  loading.value = true
  try {
    // 获取自己的 openid
    const loginRes = await wx.cloud.callFunction({ name: 'login' })
    myOpenId = loginRes.result.user?._openid || ''

    const db = wx.cloud.database()
    const _ = db.command

    // 获取所有与我有关的消息
    const res = await db.collection('messages')
      .where(_.or([
        { fromId: myOpenId },
        { toId: myOpenId },
      ]))
      .orderBy('createdAt', 'desc')
      .limit(100)
      .get()

    if (res.data.length > 0) {
      // 按对话分组
      const chatMap = {}
      res.data.forEach(msg => {
        const otherId = msg.fromId === myOpenId ? msg.toId : msg.fromId
        if (!chatMap[otherId]) {
          chatMap[otherId] = {
            openid: otherId,
            nickname: '',
            avatar: '',
            color: COLORS[Math.floor(Math.random() * COLORS.length)],
            unread: 0,
            lastMsg: '',
            timeStr: '',
            score: null,
          }
        }
        const chat = chatMap[otherId]
        // 最新一条消息
        if (!chat.lastMsg) {
          chat.lastMsg = msg.type === 'image' ? '[图片]' : msg.content
          const d = new Date(msg.createdAt)
          chat.timeStr = formatTime(d)
        }
        // 未读计数
        if (!msg.read && msg.toId === myOpenId) {
          chat.unread++
        }
      })

      // 获取对方昵称
      const otherIds = Object.keys(chatMap)
      if (otherIds.length > 0) {
        const usersRes = await db.collection('users')
          .where({ _openid: _.in(otherIds) })
          .get()
        usersRes.data.forEach(u => {
          if (chatMap[u._openid]) {
            chatMap[u._openid].nickname = u.nickname || '用户'
            chatMap[u._openid].avatar = u.avatar || ''
          }
        })
      }

      chats.value = Object.values(chatMap).sort((a, b) => {
        // 有未读的排前面
        return (b.unread || 0) - (a.unread || 0)
      })
    }
  } catch (e) {
    console.error('加载聊天列表失败:', e)
  }
  loading.value = false
}

function formatTime(d) {
  const now = new Date()
  const diff = now - d
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前'
  if (diff < 86400000) return Math.floor(diff / 3600000) + '小时前'
  return `${d.getMonth() + 1}/${d.getDate()}`
}

function openChat(chat) {
  // 标记已读
  uni.navigateTo({
    url: `/pages/chat-detail/chat-detail?id=${chat.openid}&name=${encodeURIComponent(chat.nickname || '用户')}`
  })
}

onShow(() => {
  loadChats()
})
</script>

<style scoped>
.chat-page { min-height: 100vh; background: #F2F4F8; }
.chat-header { background: #fff; padding: 16px 20px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #EAECEF; }
.header-title { font-size: 22px; font-weight: 700; color: #1D2129; }
.header-btn { font-size: 20px; }
.chat-scroll { height: calc(100vh - 150px); }
.loading-tip { text-align: center; padding: 20px; color: #999; font-size: 14px; }

.chat-item { display: flex; align-items: center; padding: 14px 20px; background: #fff; margin-bottom: 1px; }
.chat-item:active { background: #F8F9FB; }
.chat-avatar-wrap { position: relative; margin-right: 14px; flex-shrink: 0; }
.chat-avatar { width: 50px; height: 50px; border-radius: 50%; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 600; }
.chat-avatar-img { width: 50px; height: 50px; border-radius: 50%; }
.avatar-letter { font-size: 20px; font-weight: 600; }

.unread-dot { position: absolute; top: -2px; right: -2px; background: #FF4D4F; color: #fff; min-width: 18px; height: 18px; border-radius: 9px; display: flex; align-items: center; justify-content: center; border: 2px solid #fff; }
.unread-num { font-size: 10px; font-weight: 600; padding: 0 4px; }

.chat-body { flex: 1; min-width: 0; }
.chat-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
.chat-name { font-size: 16px; font-weight: 600; color: #1D2129; }
.chat-time { font-size: 11px; color: #999; flex-shrink: 0; }
.chat-bottom { display: flex; justify-content: space-between; align-items: center; }
.chat-last-msg { flex: 1; font-size: 13px; color: #999; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.chat-last-msg.bold { color: #555; font-weight: 500; }

/* 空状态 */
.empty-state { display: flex; flex-direction: column; align-items: center; padding: 80px 20px; }
.empty-emoji { font-size: 64px; margin-bottom: 16px; }
.empty-title { font-size: 18px; font-weight: 600; color: #333; }
.empty-desc { font-size: 14px; color: #999; margin-top: 4px; margin-bottom: 20px; }
.go-btn { background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; padding: 10px 30px; border-radius: 20px; font-size: 15px; font-weight: 500; border: none; }

/* 系统通知 */
.notice-card { margin: 16px; background: #fff; border-radius: 14px; padding: 14px 16px; box-shadow: 0 2px 8px rgba(0,0,0,0.04); }
.notice-row { display: flex; align-items: center; }
.notice-icon-wrap { width: 40px; height: 40px; border-radius: 12px; background: #F0F0FF; display: flex; align-items: center; justify-content: center; margin-right: 12px; }
.notice-emoji { font-size: 20px; }
.notice-body { flex: 1; }
.notice-title { font-size: 15px; font-weight: 600; display: block; }
.notice-desc { font-size: 12px; color: #999; display: block; margin-top: 2px; }
.notice-arrow { font-size: 18px; color: #ccc; }
</style>
