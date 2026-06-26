<template>
  <view class="detail-page">
    <view class="post-card">
      <view class="post-header">
        <view class="avatar">{{ post.nickname[0] }}</view>
        <view class="info">
          <text class="name">{{ post.nickname }}</text>
          <text class="school">{{ post.school }} · {{ post.time }}</text>
        </view>
      </view>
      <text class="content">{{ post.content }}</text>
      <view class="tags" v-if="post.tags">
        <text v-for="t in post.tags" :key="t" class="tag">#{{ t }} </text>
      </view>
      <view class="actions">
        <view class="act" :class="{ active: post.liked }" @click="post.liked = !post.liked; post.likes += post.liked ? 1 : -1">
          <text class="act-icon">{{ post.liked ? '❤️' : '🤍' }}</text>
          <text class="act-text">{{ post.likes }}</text>
        </view>
        <view class="act"><text class="act-icon">💬</text><text class="act-text">{{ post.comments }}</text></view>
      </view>
    </view>

    <view class="comment-section">
      <view class="section-title">评论 ({{ comments.length }})</view>
      <view v-for="c in comments" :key="c.id" class="comment-item">
        <view class="comment-avatar">{{ c.nickname[0] }}</view>
        <view class="comment-body">
          <text class="comment-name">{{ c.nickname }}</text>
          <text class="comment-text">{{ c.content }}</text>
        </view>
      </view>
    </view>

    <view class="comment-bar">
      <input v-model="commentText" class="comment-input" placeholder="写评论..." confirm-type="send" @confirm="submitComment" />
      <view class="send-btn" @click="submitComment">发送</view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'

const post = ref({ nickname: '小明同学', school: '北京大学', content: '今天的校园跑完成了！3.5km 🏃', tags: ['校园跑', '运动'], likes: 2, comments: 1, liked: false, time: '10分钟前' })
const comments = ref([{ id: '1', nickname: '晴天女孩', content: '加油！💪' }])
const commentText = ref('')

function submitComment() {
  if (!commentText.value.trim()) return
  comments.value.push({ id: Date.now().toString(), nickname: '我', content: commentText.value.trim() })
  post.value.comments += 1
  commentText.value = ''
  uni.showToast({ title: '评论成功', icon: 'success' })
}
</script>

<style scoped>
.detail-page { min-height: 100vh; background: #F5F7FB; padding-bottom: 60px; }
.post-card { background: #fff; margin: 12px 16px; border-radius: 12px; padding: 16px; }
.post-header { display: flex; align-items: center; margin-bottom: 12px; }
.avatar { width: 40px; height: 40px; border-radius: 50%; background: #5B8FF9; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: bold; margin-right: 10px; }
.info { flex: 1; }
.name { font-size: 15px; font-weight: 500; display: block; }
.school { font-size: 12px; color: #999; display: block; margin-top: 2px; }
.content { font-size: 15px; line-height: 1.6; display: block; margin-bottom: 12px; }
.tags { margin-bottom: 12px; }
.tag { font-size: 13px; color: #5B8FF9; }
.actions { display: flex; gap: 20px; padding-top: 12px; border-top: 1px solid #F0F0F0; }
.act { display: flex; align-items: center; }
.act-icon { font-size: 18px; margin-right: 4px; }
.act-text { font-size: 13px; color: #999; }
.act.active .act-text { color: #FF4D4F; }
.comment-section { background: #fff; margin: 12px 16px; border-radius: 12px; padding: 16px; }
.section-title { font-size: 16px; font-weight: bold; margin-bottom: 12px; }
.comment-item { display: flex; padding: 10px 0; border-bottom: 1px solid #F0F0F0; }
.comment-avatar { width: 32px; height: 32px; border-radius: 50%; background: #5B8FF9; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 13px; margin-right: 10px; flex-shrink: 0; }
.comment-body { flex: 1; }
.comment-name { font-size: 13px; color: #666; display: block; }
.comment-text { font-size: 14px; display: block; margin-top: 4px; }
.comment-bar { position: fixed; bottom: 0; left: 0; right: 0; background: #fff; padding: 8px 12px; display: flex; align-items: center; border-top: 1px solid #E8E8E8; }
.comment-input { flex: 1; background: #F5F7FB; border-radius: 20px; padding: 8px 14px; font-size: 14px; }
.send-btn { background: #5B8FF9; color: #fff; padding: 6px 14px; border-radius: 16px; font-size: 14px; margin-left: 8px; }
</style>
