<template>
  <view class="profile-page">
    <!-- 个人头部 -->
    <view class="profile-header">
      <view class="header-bg"></view>
      <view class="header-content">
        <!-- 头像 - 点击可修改 -->
        <view class="avatar-lg" @click="changeAvatar">
          <image v-if="user.avatar" :src="user.avatar" class="avatar-img" mode="aspectFill" />
          <text v-else class="avatar-letter" :style="{ background: grad }">{{ userLetter }}</text>
        </view>
        <text class="edit-avatar-tip">点击更换头像</text>
        <text class="nick">{{ user.nickname || '未登录' }}</text>
        <view class="tags-row">
          <text class="tag tag-school">🏫 {{ user.school || '未设置' }}</text>
          <text v-if="user.mbti" class="tag tag-mbti">{{ user.mbti }}</text>
          <text v-if="user.verified" class="tag tag-verified">✓ 已认证</text>
          <text v-else class="tag tag-unverified">✗ 未认证</text>
        </view>
      </view>
    </view>

    <!-- 数据统计 -->
    <view class="stats-card">
      <view class="stat-item">
        <text class="stat-num">{{ stats.posts }}</text>
        <text class="stat-label">动态</text>
      </view>
      <view class="stat-divider"></view>
      <view class="stat-item">
        <text class="stat-num">{{ stats.followers }}</text>
        <text class="stat-label">粉丝</text>
      </view>
      <view class="stat-divider"></view>
      <view class="stat-item">
        <text class="stat-num">{{ stats.following }}</text>
        <text class="stat-label">关注</text>
      </view>
      <view class="stat-divider"></view>
      <view class="stat-item">
        <text class="stat-num">{{ stats.matches }}</text>
        <text class="stat-label">匹配</text>
      </view>
    </view>

    <!-- 菜单列表 -->
    <view class="menu-card">
      <view class="card-title">我的</view>
      <view class="menu-item" @click="showEditProfile">
        <view class="menu-icon-wrap" style="background:#F0F0FF">✏️</view>
        <text class="menu-text">编辑资料</text>
        <text class="menu-arrow">›</text>
      </view>
      <view class="menu-item" @click="showEditInterests">
        <view class="menu-icon-wrap" style="background:#FFF0F0">❤️</view>
        <text class="menu-text">兴趣标签</text>
        <view class="menu-value">{{ (user.interests || []).length }} 个</view>
        <text class="menu-arrow">›</text>
      </view>
      <view class="menu-item" @click="showVerify">
        <view class="menu-icon-wrap" style="background:#F0FFF4">🎓</view>
        <text class="menu-text">学生认证</text>
        <view class="menu-value">{{ user.verified ? '已认证' : '去认证' }}</view>
        <text class="menu-arrow">›</text>
      </view>
      <view class="menu-item" @click="toast('隐私设置')">
        <view class="menu-icon-wrap" style="background:#F0FFF4">🔒</view>
        <text class="menu-text">隐私设置</text>
        <text class="menu-arrow">›</text>
      </view>
    </view>

    <view class="menu-card">
      <view class="card-title">其他</view>
      <view class="menu-item" @click="toast('通知设置')">
        <view class="menu-icon-wrap" style="background:#FFFFF0">🔔</view>
        <text class="menu-text">通知设置</text>
        <text class="menu-arrow">›</text>
      </view>
      <view class="menu-item" @click="toast('意见反馈')">
        <view class="menu-icon-wrap" style="background:#F0FFFF">💬</view>
        <text class="menu-text">意见反馈</text>
        <text class="menu-arrow">›</text>
      </view>
      <view class="menu-item" @click="toast('关于')">
        <view class="menu-icon-wrap" style="background:#F5F5F5">ℹ️</view>
        <text class="menu-text">关于</text>
        <text class="menu-value">v1.0.0</text>
        <text class="menu-arrow">›</text>
      </view>
    </view>

    <view class="menu-card logout-card" @click="handleLogout">
      <text class="logout-text">退出登录</text>
    </view>

    <!-- 编辑资料弹窗 -->
    <view v-if="showEdit" class="modal-bg" @click.self="showEdit = false">
      <view class="edit-panel">
        <view class="panel-top">
          <text class="panel-title">编辑资料</text>
          <view class="panel-close" @click="showEdit = false">✕</view>
        </view>
        <view class="form-group">
          <text class="label">昵称</text>
          <input v-model="editForm.nickname" class="input" placeholder="输入昵称" maxlength="20" />
        </view>
        <view class="form-group">
          <text class="label">性别</text>
          <view class="gender-row">
            <view :class="['gender-chip', { active: editForm.gender === 1 }]" @click="editForm.gender = 1">♂ 男</view>
            <view :class="['gender-chip', { active: editForm.gender === 2 }]" @click="editForm.gender = 2">♀ 女</view>
          </view>
        </view>
        <view class="form-group">
          <text class="label">学校</text>
          <input v-model="editForm.school" class="input" placeholder="学校名称" />
        </view>
        <view class="form-group">
          <text class="label">年级</text>
          <picker :value="editGradeIndex" :range="gradeOptions" @change="editForm.grade = gradeOptions[$event.detail.value]; editGradeIndex = $event.detail.value">
            <view class="picker">{{ editForm.grade || '请选择年级' }}</view>
          </picker>
        </view>
        <view class="form-group">
          <text class="label">专业</text>
          <input v-model="editForm.major" class="input" placeholder="专业名称" />
        </view>
        <view class="form-group">
          <text class="label">城市</text>
          <input v-model="editForm.city" class="input" placeholder="学校所在城市" />
        </view>
        <view class="form-group">
          <text class="label">个性签名</text>
          <textarea v-model="editForm.bio" class="textarea" placeholder="写点什么介绍自己..." maxlength="100" />
        </view>
        <button class="save-btn" @click="saveProfile">保存</button>
      </view>
    </view>

    <!-- 兴趣选择弹窗 -->
    <view v-if="showInterestEdit" class="modal-bg" @click.self="showInterestEdit = false">
      <view class="interest-panel">
        <view class="panel-top">
          <text class="panel-title">选择兴趣标签</text>
          <view class="panel-close" @click="showInterestEdit = false">✕</view>
        </view>
        <text class="interest-tip">至少选择3个</text>
        <view class="tag-cloud">
          <view v-for="tag in interestTags" :key="tag"
            :class="['tag-chip', { active: tempInterests.includes(tag) }]"
            @click="toggleInterest(tag)">
            {{ tag }}
          </view>
        </view>
        <button class="save-btn" @click="saveInterests">保存（已选 {{ tempInterests.length }} 个）</button>
      </view>
    </view>

    <!-- 学生认证弹窗 -->
    <view v-if="showVerifyModal" class="modal-bg" @click.self="showVerifyModal = false">
      <view class="verify-panel">
        <view class="panel-top">
          <text class="panel-title">学生认证</text>
          <view class="panel-close" @click="showVerifyModal = false">✕</view>
        </view>
        <view class="verify-methods">
          <view class="verify-card" @click="uploadStudentCard">
            <text class="verify-emoji">📷</text>
            <text class="verify-name">上传学生证</text>
            <text class="verify-desc">拍照或上传学生证照片</text>
          </view>
          <view class="verify-card" @click="verifyByEduEmail">
            <text class="verify-emoji">📧</text>
            <text class="verify-name">edu邮箱认证</text>
            <text class="verify-desc">使用学校edu邮箱验证</text>
          </view>
        </view>
        <!-- 已上传的学生证预览 -->
        <view v-if="verifyImage" class="verify-preview">
          <image :src="verifyImage" mode="aspectFit" class="verify-img" />
          <text class="verify-status">✅ 已上传，等待审核</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { userApi, uploadImage } from '@/utils/api.js'

const grad = 'linear-gradient(135deg, #667eea, #764ba2)'
const user = reactive({
  nickname: '',
  avatar: '',
  school: '',
  grade: '',
  major: '',
  city: '',
  mbti: '',
  interests: [],
  bio: '',
  verified: false,
  gender: 0,
})

const stats = reactive({ posts: 0, followers: 0, following: 0, matches: 0 })

const showEdit = ref(false)
const showInterestEdit = ref(false)
const showVerifyModal = ref(false)

const editForm = reactive({
  nickname: '', gender: 0, school: '', grade: '', major: '', city: '', bio: ''
})
const gradeOptions = ['大一', '大二', '大三', '大四', '研究生']
const editGradeIndex = ref(-1)

const interestTags = [
  '🏀 篮球', '⚽ 足球', '🏃 跑步', '🏊 游泳', '🎮 游戏',
  '📚 阅读', '🎵 音乐', '🎬 电影', '📷 摄影', '✈️ 旅行',
  '🎨 绘画', '💻 编程', '🎸 吉他', '🍳 美食', '🐱 宠物',
  '🎭 动漫', '📝 写作', '🧘 瑜伽', '💃 舞蹈', '☕ 咖啡',
]
const tempInterests = ref([])

const verifyImage = ref('')

// 计算头像字母
const userLetter = ref('我')

function toast(msg) { uni.showToast({ title: msg, icon: 'none' }) }

// 加载用户信息
async function loadUser() {
  try {
    const res = await userApi.getSelf()
    if (res.success && res.user) {
      Object.assign(user, res.user)
      userLetter.value = res.user.nickname?.[0] || '我'
      // 统计数据（简化）
      stats.posts = 0
      stats.followers = 0
      stats.following = 0
      stats.matches = 0
    }
  } catch (e) {
    console.error('加载用户信息失败:', e)
  }
}

// 更换头像
async function changeAvatar() {
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: async (res) => {
      const tempPath = res.tempFilePaths[0]
      uni.showLoading({ title: '上传中...' })
      try {
        const uploadRes = await uploadImage(tempPath)
        if (uploadRes.success) {
          // 更新用户头像到数据库
          const updateRes = await userApi.updateProfile({ avatar: uploadRes.url })
          if (updateRes.success) {
            user.avatar = uploadRes.url
            uni.showToast({ title: '头像更新成功 ✨', icon: 'success' })
          } else {
            uni.showToast({ title: '更新失败', icon: 'none' })
          }
        } else {
          uni.showToast({ title: '上传失败', icon: 'none' })
        }
      } catch (e) {
        console.error('上传头像失败:', e)
        uni.showToast({ title: '上传失败', icon: 'none' })
      }
      uni.hideLoading()
    }
  })
}

// 编辑资料
function showEditProfile() {
  Object.assign(editForm, {
    nickname: user.nickname,
    gender: user.gender,
    school: user.school,
    grade: user.grade,
    major: user.major,
    city: user.city,
    bio: user.bio,
  })
  // 找到年级对应的 index
  editGradeIndex.value = gradeOptions.indexOf(user.grade)
  showEdit.value = true
}

// 保存资料
async function saveProfile() {
  if (!editForm.nickname.trim()) { uni.showToast({ title: '请输入昵称', icon: 'none' }); return }
  uni.showLoading({ title: '保存中...' })
  try {
    const res = await userApi.updateProfile({ ...editForm })
    if (res.success) {
      Object.assign(user, editForm)
      userLetter.value = editForm.nickname[0]
      showEdit.value = false
      uni.showToast({ title: '保存成功 ✨', icon: 'success' })
    } else {
      uni.showToast({ title: '保存失败', icon: 'none' })
    }
  } catch (e) {
    uni.showToast({ title: '保存失败', icon: 'none' })
  }
  uni.hideLoading()
}

// 编辑兴趣
function showEditInterests() {
  tempInterests.value = [...(user.interests || [])]
  showInterestEdit.value = true
}

function toggleInterest(tag) {
  const i = tempInterests.value.indexOf(tag)
  if (i > -1) tempInterests.value.splice(i, 1)
  else tempInterests.value.push(tag)
}

async function saveInterests() {
  if (tempInterests.value.length < 3) { uni.showToast({ title: '至少选3个', icon: 'none' }); return }
  uni.showLoading({ title: '保存中...' })
  try {
    const res = await userApi.updateProfile({ interests: [...tempInterests.value] })
    if (res.success) {
      user.interests = [...tempInterests.value]
      showInterestEdit.value = false
      uni.showToast({ title: '保存成功 ✨', icon: 'success' })
    }
  } catch (e) {
    uni.showToast({ title: '保存失败', icon: 'none' })
  }
  uni.hideLoading()
}

// 学生认证
function showVerify() {
  showVerifyModal.value = true
}

async function uploadStudentCard() {
  uni.chooseImage({
    count: 1,
    sourceType: ['album', 'camera'],
    success: async (res) => {
      const tempPath = res.tempFilePaths[0]
      uni.showLoading({ title: '上传中...' })
      try {
        const uploadRes = await uploadImage(tempPath)
        if (uploadRes.success) {
          verifyImage.value = uploadRes.url
          // 写入 verifications 表
          const db = wx.cloud.database()
          await db.collection('verifications').add({
            data: {
              image: uploadRes.url,
              type: 'student_card',
              status: 'pending',
              createdAt: new Date(),
            }
          })
          uni.showToast({ title: '已提交，等待审核 ⏳', icon: 'success' })
        } else {
          uni.showToast({ title: '上传失败', icon: 'none' })
        }
      } catch (e) {
        uni.showToast({ title: '上传失败', icon: 'none' })
      }
      uni.hideLoading()
    }
  })
}

function verifyByEduEmail() {
  uni.showModal({
    title: 'edu邮箱认证',
    editable: true,
    placeholderText: '请输入你的edu邮箱',
    success: async (res) => {
      if (res.confirm && res.content) {
        if (!res.content.includes('.edu')) {
          uni.showToast({ title: '请输入有效的edu邮箱', icon: 'none' })
          return
        }
        uni.showLoading({ title: '发送中...' })
        try {
          const db = wx.cloud.database()
          await db.collection('verifications').add({
            data: {
              email: res.content,
              type: 'edu_email',
              status: 'pending',
              createdAt: new Date(),
            }
          })
          uni.showToast({ title: '验证邮件已发送 📧', icon: 'success' })
        } catch (e) {
          uni.showToast({ title: '发送失败', icon: 'none' })
        }
        uni.hideLoading()
      }
    }
  })
}

function handleLogout() {
  uni.showModal({
    title: '确认退出',
    content: '退出后需要重新登录',
    success: (res) => { if (res.confirm) uni.reLaunch({ url: '/pages/login/login' }) }
  })
}

// 页面加载
onShow(() => {
  loadUser()
})
</script>

<style scoped>
.profile-page { min-height: 100vh; background: #F2F4F8; }
.profile-header { position: relative; padding-top: 44px; }
.header-bg { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); height: 180px; border-radius: 0 0 30px 30px; }
.header-content { position: relative; margin-top: -50px; padding: 0 20px 20px; display: flex; flex-direction: column; align-items: center; }

/* 头像 */
.avatar-lg {
  width: 80px; height: 80px; border-radius: 50%; overflow: hidden;
  border: 3px solid #fff; box-shadow: 0 4px 16px rgba(0,0,0,0.15);
  display: flex; align-items: center; justify-content: center; position: relative;
}
.avatar-img { width: 100%; height: 100%; }
.avatar-letter { width: 100%; height: 100%; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 32px; font-weight: 700; color: #fff; }
.edit-avatar-tip { font-size: 11px; color: #999; margin-top: 4px; }

.nick { font-size: 22px; font-weight: 700; color: #1D2129; margin-bottom: 10px; margin-top: 6px; }
.tags-row { display: flex; gap: 6px; flex-wrap: wrap; justify-content: center; }
.tag { font-size: 12px; padding: 4px 10px; border-radius: 12px; }
.tag-school { background: #F0F0FF; color: #667eea; }
.tag-mbti { background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; font-weight: 600; }
.tag-verified { background: #E6FFEE; color: #52C41A; }
.tag-unverified { background: #FFF0F0; color: #FF4D4F; }

/* 统计卡片 */
.stats-card { display: flex; background: #fff; margin: 12px 16px; border-radius: 16px; padding: 18px 10px; box-shadow: 0 2px 12px rgba(0,0,0,0.04); }
.stat-item { flex: 1; display: flex; flex-direction: column; align-items: center; }
.stat-num { font-size: 22px; font-weight: 700; color: #1D2129; }
.stat-label { font-size: 12px; color: #999; margin-top: 4px; }
.stat-divider { width: 1px; background: #F0F2F5; }

/* 菜单卡片 */
.menu-card { background: #fff; margin: 0 16px 12px; border-radius: 16px; padding: 8px 0; box-shadow: 0 2px 12px rgba(0,0,0,0.04); overflow: hidden; }
.card-title { font-size: 14px; font-weight: 600; color: #999; padding: 10px 16px 6px; }
.menu-item { display: flex; align-items: center; padding: 12px 16px; border-bottom: 1px solid #F5F5F5; }
.menu-item:active { background: #F8F9FB; }
.menu-icon-wrap { width: 32px; height: 32px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 16px; margin-right: 12px; }
.menu-text { flex: 1; font-size: 15px; color: #333; }
.menu-value { font-size: 12px; color: #999; margin-right: 6px; }
.menu-arrow { font-size: 16px; color: #ccc; }

.logout-card { display: flex; justify-content: center; padding: 14px 0; }
.logout-text { font-size: 15px; color: #FF4D4F; font-weight: 500; }

/* 弹窗 */
.modal-bg { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); z-index: 100; display: flex; align-items: flex-end; }
.edit-panel, .interest-panel, .verify-panel { background: #fff; border-radius: 20px 20px 0 0; padding: 20px; width: 100%; max-height: 80vh; overflow-y: auto; }
.panel-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.panel-title { font-size: 18px; font-weight: 700; color: #1D2129; }
.panel-close { width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; font-size: 20px; color: #999; }

/* 表单 */
.form-group { margin-bottom: 16px; }
.label { font-size: 13px; color: #999; display: block; margin-bottom: 6px; font-weight: 500; }
.input, .picker { background: #F8F9FB; border-radius: 12px; padding: 12px 14px; font-size: 15px; }
.textarea { background: #F8F9FB; border-radius: 12px; padding: 12px 14px; font-size: 15px; width: 100%; min-height: 80px; }

.gender-row { display: flex; gap: 10px; }
.gender-chip { flex: 1; text-align: center; padding: 12px; background: #F8F9FB; border-radius: 12px; font-size: 15px; color: #999; }
.gender-chip.active { background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; font-weight: 600; }

/* 兴趣标签 */
.interest-tip { font-size: 13px; color: #999; display: block; margin-bottom: 12px; }
.tag-cloud { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 20px; }
.tag-chip { padding: 8px 14px; background: #F8F9FB; border-radius: 20px; font-size: 13px; color: #666; }
.tag-chip.active { background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; }

/* 认证 */
.verify-methods { display: flex; gap: 12px; }
.verify-card { flex: 1; background: #F8F9FB; border-radius: 14px; padding: 20px 12px; display: flex; flex-direction: column; align-items: center; }
.verify-emoji { font-size: 32px; margin-bottom: 8px; }
.verify-name { font-size: 14px; color: #333; font-weight: 500; }
.verify-desc { font-size: 11px; color: #999; margin-top: 4px; }
.verify-preview { margin-top: 16px; text-align: center; }
.verify-img { width: 100%; height: 200px; border-radius: 12px; }
.verify-status { font-size: 13px; color: #52C41A; display: block; margin-top: 8px; }

.save-btn { background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; border: none; border-radius: 30px; padding: 14px; font-size: 16px; font-weight: 600; margin-top: 10px; }
</style>
