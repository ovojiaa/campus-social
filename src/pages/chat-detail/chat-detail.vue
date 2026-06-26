<template>
  <view class="chat-page">
    <scroll-view class="msg-list" scroll-y :scroll-top="scrollTop" @scrolltoupper="loadMore">
      <view class="match-notice">
        <text class="notice-icon">🎉</text>
        <text class="notice-text">你们匹配成功，开始聊天吧</text>
      </view>

      <view v-if="icebreaks.length" class="icebreak-tip">
        <text class="tip-label">💡 破冰建议</text>
        <view v-for="opt in icebreaks" :key="opt" class="icebreak-opt" @click="quickSend(opt)">{{ opt }}</view>
      </view>

      <view v-if="loading" class="loading-tip">加载中...</view>

      <view v-for="msg in messages" :key="msg._id || msg.id"
        class="msg-row" :class="{ mine: msg.isMine }">
        <view v-if="!msg.isMine" class="msg-avatar" :style="{ background: otherColor }">
          {{ otherNickname[0] || '?' }}
        </view>
        <view v-if="msg.isMine" class="msg-avatar" :style="{ background: myColor }">
          {{ myNickname[0] || '?' }}
        </view>
        <view class="msg-bubble" :class="{ mine: msg.isMine }">
          <text class="msg-text">{{ msg.content }}</text>
          <text class="msg-time">{{ msg.timeStr }}</text>
        </view>
      </view>
    </scroll-view>

    <view class="input-bar">
      <view class="input-wrap">
        <input v-model="inputText" class="msg-input" placeholder="输入消息..." confirm-type="send" @confirm="send" />
      </view>
      <view class="send-btn" :class="{ disabled: !inputText.trim() }" @click="send">发送</view>
    </view>
  </view>
</template>

<script setup>
import { ref, nextTick, onUnmounted } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { messageApi, uploadImage } from '@/utils/api.js'

const otherId = ref('')
const otherNickname = ref('对方')
const otherColor = 'linear-gradient(135deg, #f093fb, #f5576c)'
const myNickname = ref('我')
const myColor = 'linear-gradient(135deg, #667eea, #764ba2)'

const messages = ref([])
const inputText = ref('')
const scrollTop = ref(0)
const loading = ref(false)
const sending = ref(false)

const icebreaks = ['你最感兴趣的爱好是什么？', '你们学校有什么好吃的？', '最近在追什么剧？']

// 实时监听数据库
let messageWatcher = null
let myOpenId = ''

onLoad(async (options) => {
  if (options.id) {
    otherId.value = options.id
    // 从 URL 参数获取昵称
    if (options.name) otherNickname.value = decodeURIComponent(options.name)
    if (options.myName) myNickname.value = decodeURIComponent(options.myName)

    await getMyOpenId()
    await loadHistory()
    startWatch()
  }
})

async function getMyOpenId() {
  try {
    const db = wx.cloud.database()
    const openid = await new Promise((resolve) => {
      wx.cloud.callFunction({ name: 'login' }).then(res => {
        resolve(res.result.user?._openid || '')
      })
    })
    myOpenId = openid
  } catch (e) {
    console.error('获取 openid 失败:', e)
  }
}

// 加载历史消息
async function loadHistory() {
  loading.value = true
  try {
    const res = await messageApi.getHistory(otherId.value)
    if (res.success && res.messages) {
      messages.value = res.messages.map(formatMessage)
      scrollToBottom()
    }
  } catch (e) {
    console.error('加载消息失败:', e)
  }
  loading.value = false
}

// 实时监听新消息
function startWatch() {
  try {
    const db = wx.cloud.database()
    const _ = db.command
    const collection = db.collection('messages')
    const query = collection.where(_.or([
      { fromId: myOpenId, toId: otherId.value },
      { fromId: otherId.value, toId: myOpenId },
    ])).orderBy('createdAt', 'asc')

    messageWatcher = query.watch({
      onChange(snapshot) {
        if (snapshot.docChanges) {
          snapshot.docChanges.forEach(change => {
            if (change.queueType === 'enqueue') {
              const msg = formatMessage(change.doc)
              const exists = messages.value.some(m => m._id === msg._id)
              if (!exists) {
                messages.value.push(msg)
                scrollToBottom()
              }
            }
          })
        }
      },
      onError(err) {
        console.error('消息监听出错:', err)
      }
    })
  } catch (e) {
    console.error('启动消息监听失败:', e)
  }
}

// 格式化消息
function formatMessage(doc) {
  const d = new Date(doc.createdAt)
  const timeStr = `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`
  return {
    ...doc,
    isMine: doc.fromId === myOpenId,
    timeStr,
  }
}

// 加载更多（上拉）
function loadMore() {
  // TODO: 分页加载
}

function scrollToBottom() {
  nextTick(() => { scrollTop.value = 99999 })
}

// 发送消息
async function send() {
  if (!inputText.value.trim() || sending.value) return
  const content = inputText.value.trim()
  inputText.value = ''
  sending.value = true

  try {
    // 先本地显示（乐观更新）
    const now = new Date()
    const t = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`
    const localMsg = {
      _id: 'local_' + Date.now(),
      content,
      timeStr: t,
      isMine: true,
      fromId: myOpenId,
      toId: otherId.value,
      type: 'text',
      createdAt: now,
    }
    messages.value.push(localMsg)
    scrollToBottom()

    // 发送到云端
    const res = await messageApi.send(otherId.value, content)
    if (!res.success) {
      uni.showToast({ title: '发送失败', icon: 'none' })
    }
  } catch (e) {
    console.error('发送消息失败:', e)
    uni.showToast({ title: '发送失败', icon: 'none' })
  }
  sending.value = false
}

function quickSend(text) { inputText.value = text; send() }

// 发送图片
async function sendImage() {
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: async (res) => {
      const tempPath = res.tempFilePaths[0]
      uni.showLoading({ title: '发送中...' })
      try {
        const uploadRes = await uploadImage(tempPath)
        if (uploadRes.success) {
          await messageApi.send(otherId.value, uploadRes.url, 'image')
          uni.showToast({ title: '发送成功', icon: 'success' })
        }
      } catch (e) {
        uni.showToast({ title: '发送失败', icon: 'none' })
      }
      uni.hideLoading()
    }
  })
}

// 页面卸载时关闭监听
onUnmounted(() => {
  if (messageWatcher) {
    messageWatcher.close()
  }
})
</script>

<style scoped>
.chat-page { height: 100vh; display: flex; flex-direction: column; background: #F5F7FB; }
.msg-list { flex: 1; padding: 12px 16px; }
.loading-tip { text-align: center; padding: 10px; color: #999; font-size: 13px; }

.match-notice { display: flex; flex-direction: column; align-items: center; padding: 20px; }
.notice-icon { font-size: 32px; margin-bottom: 8px; }
.notice-text { font-size: 14px; color: #5B8FF9; }

.icebreak-tip { background: #E8F0FE; border-radius: 12px; padding: 12px; margin-bottom: 16px; }
.tip-label { font-size: 13px; font-weight: bold; color: #5B8FF9; display: block; margin-bottom: 8px; }
.icebreak-opt { font-size: 13px; color: #5B8FF9; padding: 6px 10px; background: rgba(255,255,255,0.5); border-radius: 8px; margin-bottom: 4px; }

.msg-row { display: flex; margin-bottom: 16px; align-items: flex-end; }
.msg-row.mine { flex-direction: row-reverse; }
.msg-avatar { width: 32px; height: 32px; border-radius: 50%; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 14px; margin-right: 8px; flex-shrink: 0; overflow: hidden; }
.msg-row.mine .msg-avatar { margin-right: 0; margin-left: 8px; }

.msg-bubble { max-width: 70%; padding: 10px 14px; border-radius: 12px; }
.msg-bubble.mine { background: #5B8FF9; color: #fff; border-bottom-right-radius: 4px; }
.msg-bubble:not(.mine) { background: #fff; color: #333; border-bottom-left-radius: 4px; box-shadow: 0 1px 4px rgba(0,0,0,0.08); }

.msg-text { font-size: 15px; line-height: 1.4; display: block; word-break: break-all; }
.msg-time { font-size: 11px; display: block; margin-top: 4px; }
.msg-bubble.mine .msg-time { color: rgba(255,255,255,0.6); text-align: right; }
.msg-bubble:not(.mine) .msg-time { color: #bbb; }

.input-bar { background: #fff; padding: 8px 12px; display: flex; align-items: center; border-top: 1px solid #E8E8E8; padding-bottom: calc(8px + env(safe-area-inset-bottom)); }
.input-wrap { flex: 1; background: #F5F7FB; border-radius: 20px; padding: 8px 14px; }
.msg-input { font-size: 15px; }
.send-btn { background: #5B8FF9; color: #fff; border: none; border-radius: 16px; padding: 8px 16px; font-size: 14px; font-weight: 600; margin-left: 8px; }
.send-btn.disabled { opacity: 0.5; }
</style>
