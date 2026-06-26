<template>
  <view class="login-page">
    <!-- 步骤 1: 微信授权登录 -->
    <view v-if="step === 'login'" class="login-section">
      <view class="logo-section">
        <view class="logo-icon">🎓</view>
        <text class="app-name">Campus Social</text>
        <text class="app-desc">全国大学生互动社交平台</text>
      </view>

      <!-- 头像选择 -->
      <view v-if="!isLoggedIn" class="avatar-pick">
        <view class="avatar-ring">
          <button class="avatar-btn" open-type="chooseAvatar" @chooseavatar="onChooseAvatar">
            <image v-if="tempAvatar" :src="tempAvatar" class="avatar-img" mode="aspectFill" />
            <text v-else class="avatar-placeholder">📷</text>
          </button>
        </view>
        <text class="avatar-tip">点击选择头像</text>
      </view>

      <!-- 昵称输入 -->
      <view v-if="isLoggedIn && !tempNickname" class="nickname-pick">
        <text class="nickname-label">设置你的昵称</text>
        <input type="nickname" v-model="tempNickname" class="nickname-input" placeholder="输入昵称" maxlength="20" />
        <button class="next-btn" @click="afterLogin" :class="{ disabled: !tempAvatar || !tempNickname.trim() }">
          下一步
        </button>
      </view>

      <!-- 已登录 -->
      <view v-if="isLoggedIn && tempNickname" class="quick-login">
        <text class="welcome-text">欢迎回来，{{ tempNickname }} ✨</text>
        <button class="next-btn" @click="afterLogin">进入</button>
      </view>

      <!-- 一键登录按钮（备用） -->
      <view v-if="!isLoggedIn" class="phone-login">
        <button class="login-btn" @click="phoneLogin">
          微信手机号一键登录
        </button>
      </view>

      <text class="login-tip">登录后需完成学生认证才能使用全部功能</text>
    </view>

    <!-- 步骤 2: 学生认证 -->
    <view v-else-if="step === 'verify'" class="card-section">
      <view class="glass-card">
        <view class="card-icon">🎫</view>
        <text class="card-title">完成学生认证</text>
        <text class="card-desc">认证后才能匹配、聊天、发动态</text>
        <view class="method-row">
          <view class="method-card" @click="uploadStudentCard">
            <text class="method-emoji">📷</text>
            <text class="method-name">上传学生证</text>
          </view>
          <view class="method-card" @click="verifyByEduEmail">
            <text class="method-emoji">📧</text>
            <text class="method-name">edu邮箱认证</text>
          </view>
        </view>
      </view>
      <button class="ghost-btn" @click="skipVerify">稍后认证，先逛逛</button>
      <text class="ghost-tip">跳过认证后仅可浏览动态</text>
    </view>

    <!-- 步骤 3: 完善资料 -->
    <view v-else-if="step === 'profile'" class="card-section">
      <view class="glass-card">
        <text class="card-title">完善你的资料</text>
        <text class="card-desc">更好的匹配推荐需要这些信息</text>

        <view class="form-group">
          <text class="label">性别</text>
          <view class="gender-row">
            <view :class="['gender-chip', { active: form.gender === 1 }]" @click="form.gender = 1">♂ 男</view>
            <view :class="['gender-chip', { active: form.gender === 2 }]" @click="form.gender = 2">♀ 女</view>
          </view>
        </view>

        <view class="form-group">
          <text class="label">学校</text>
          <input v-model="form.school" class="input" placeholder="输入学校名称" />
        </view>

        <view class="form-group">
          <text class="label">年级</text>
          <picker :value="gradeIndex" :range="gradeOptions" @change="form.grade = gradeOptions[$event.detail.value]; gradeIndex = $event.detail.value">
            <view class="picker">{{ form.grade || '请选择年级' }}</view>
          </picker>
        </view>

        <view class="form-group">
          <text class="label">专业</text>
          <input v-model="form.major" class="input" placeholder="输入专业名称" />
        </view>

        <view class="form-group">
          <text class="label">城市</text>
          <input v-model="form.city" class="input" placeholder="学校所在城市" />
        </view>

        <button class="primary-btn" @click="saveProfile">保存并继续</button>
      </view>
    </view>

    <!-- 步骤 4: 性格测试 -->
    <view v-else-if="step === 'mbti'" class="card-section">
      <view class="glass-card">
        <text class="card-title">测测你的性格类型</text>
        <view v-for="(q, idx) in questions" :key="idx" class="question-block">
          <text class="q-text">{{ idx + 1 }}. {{ q.text }}</text>
          <view class="q-options">
            <view v-for="(opt, oi) in q.options" :key="oi"
              :class="['q-opt', { active: answers[idx] === opt.value }]"
              @click="answers[idx] = opt.value">
              {{ opt.label }}
            </view>
          </view>
        </view>
        <button class="primary-btn" @click="submitMbti">提交，获取性格标签</button>
      </view>
    </view>

    <!-- 步骤 5: 兴趣选择 -->
    <view v-else-if="step === 'interests'" class="card-section">
      <view class="glass-card">
        <text class="card-title">选择你的兴趣爱好</text>
        <text class="card-desc">至少选择3个</text>
        <view class="tag-cloud">
          <view v-for="tag in interestTags" :key="tag"
            :class="['tag-chip', { active: selected.includes(tag) }]"
            @click="toggle(tag)">
            {{ tag }}
          </view>
        </view>
        <button class="primary-btn" @click="submitInterests">
          完成设置（已选 {{ selected.length }} 个）
        </button>
      </view>
    </view>

    <!-- 完成 -->
    <view v-else class="done-section">
      <text class="done-emoji">🎉</text>
      <text class="done-text">设置完成！</text>
      <button class="primary-btn" @click="goHome">进入校园</button>
    </view>
  </view>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { userApi, uploadImage } from '@/utils/api.js'

const isLoggedIn = ref(false)
const step = ref('login')

const tempAvatar = ref('')
const tempNickname = ref('')

const form = reactive({ nickname: '', gender: 0, school: '', grade: '', major: '', city: '' })
const gradeOptions = ['大一', '大二', '大三', '大四', '研究生']
const gradeIndex = ref(-1)
const answers = reactive({})
const selected = ref([])

const questions = [
  { text: '在社交聚会上，你通常会？', options: [{ label: '主动和很多人聊天', value: 'E' }, { label: '和几个认识的人深聊', value: 'I' }] },
  { text: '你更倾向于？', options: [{ label: '关注细节和现实', value: 'S' }, { label: '关注想法和可能性', value: 'N' }] },
  { text: '做决定时，你更看重？', options: [{ label: '逻辑和客观分析', value: 'T' }, { label: '感受和他人需求', value: 'F' }] },
  { text: '你的生活方式更接近？', options: [{ label: '有计划有条理', value: 'J' }, { label: '灵活随性', value: 'P' }] },
]

const interest_tags = [
  '🏀 篮球', '⚽ 足球', '🏃 跑步', '🏊 游泳', '🎮 游戏',
  '📚 阅读', '🎵 音乐', '🎬 电影', '📷 摄影', '✈️ 旅行',
  '🎨 绘画', '💻 编程', '🎸 吉他', '🍳 美食', '🐱 宠物',
  '🎭 动漫', '📝 写作', '🧘 瑜伽', '💃 舞蹈', '☕ 咖啡',
]

// 选择头像
function onChooseAvatar(e) {
  tempAvatar.value = e.detail.avatarUrl
}

// 微信一键登录（获取手机号，备用方案）
async function phoneLogin() {
  uni.showLoading({ title: '登录中...' })
  try {
    const res = await userApi.login()
    if (res.success) {
      isLoggedIn.value = true
      routeUser(res.user)
    }
  } catch (e) {
    uni.showToast({ title: '登录失败', icon: 'none' })
  }
  uni.hideLoading()
}

// 完成微信授权后的处理
async function afterLogin() {
  if (!tempAvatar.value || !tempNickname.value.trim()) return
  uni.showLoading({ title: '登录中...' })
  try {
    // 先调用登录云函数
    const loginRes = await userApi.login()
    if (!loginRes.success) {
      uni.showToast({ title: '登录失败', icon: 'none' })
      uni.hideLoading()
      return
    }

    // 如果头像不是临时路径，上传到云存储
    let avatarUrl = tempAvatar.value
    if (avatarUrl.startsWith('wxfile://') || avatarUrl.startsWith('http://tmp')) {
      const uploadRes = await uploadImage(avatarUrl)
      if (uploadRes.success) {
        avatarUrl = uploadRes.url
      }
    }

    // 保存头像和昵称
    await userApi.updateProfile({
      nickname: tempNickname.value.trim(),
      avatar: avatarUrl,
    })

    isLoggedIn.value = true
    routeUser(loginRes.user)
  } catch (e) {
    console.error('登录失败:', e)
    uni.showToast({ title: '登录失败', icon: 'none' })
  }
  uni.hideLoading()
}

// 判断用户该走哪一步
function routeUser(user) {
  if (!user) {
    step.value = 'verify'
    return
  }
  if (!user.verified && !user.school) {
    step.value = 'verify'
  } else if (!user.school || !user.nickname) {
    form.nickname = user.nickname || ''
    form.school = user.school || ''
    step.value = 'profile'
  } else if (!user.mbti) {
    step.value = 'mbti'
  } else if (!user.interests || user.interests.length < 3) {
    step.value = 'interests'
    if (user.interests) selected.value = [...user.interests]
  } else {
    step.value = 'done'
  }
}

async function saveProfile() {
  if (!form.school.trim()) { uni.showToast({ title: '请输入学校', icon: 'none' }); return }
  uni.showLoading({ title: '保存中...' })
  const res = await userApi.updateProfile({ ...form })
  uni.hideLoading()
  if (res.success) {
    step.value = 'mbti'
    uni.showToast({ title: '保存成功', icon: 'success' })
  }
}

function submitMbti() {
  const count = Object.keys(answers).length
  if (count < questions.length) { uni.showToast({ title: '请回答所有问题', icon: 'none' }); return }
  const mbti = Object.values(answers).join('')
  userApi.updateProfile({ mbti })
  step.value = 'interests'
  uni.showToast({ title: `性格标签: ${mbti}`, icon: 'success' })
}

function toggle(tag) {
  const i = selected.value.indexOf(tag)
  if (i > -1) selected.value.splice(i, 1)
  else selected.value.push(tag)
}

function submitInterests() {
  if (selected.value.length < 3) { uni.showToast({ title: '至少选3个', icon: 'none' }); return }
  userApi.updateProfile({ interests: [...selected.value] })
  step.value = 'done'
}

function skipVerify() { uni.switchTab({ url: '/pages/index/index' }) }
function goHome() { uni.switchTab({ url: '/pages/index/index' }) }

async function uploadStudentCard() {
  uni.chooseImage({
    count: 1,
    success: async (res) => {
      uni.showLoading({ title: '上传中...' })
      try {
        const uploadRes = await uploadImage(res.tempFilePaths[0])
        if (uploadRes.success) {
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
          uni.showToast({ title: '已提交，等待审核', icon: 'success' })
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
    placeholderText: '请输入edu邮箱',
    success: (res) => {
      if (res.confirm && res.content) {
        if (!res.content.includes('.edu')) {
          uni.showToast({ title: '请输入有效的edu邮箱', icon: 'none' })
          return
        }
        uni.showToast({ title: '验证邮件已发送', icon: 'success' })
      }
    }
  })
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}
.logo-section {
  display: flex; flex-direction: column; align-items: center;
  padding-top: 80px; margin-bottom: 40px;
}
.logo-icon { font-size: 72px; margin-bottom: 16px; }
.app-name { font-size: 28px; font-weight: 700; color: #fff; margin-bottom: 8px; }
.app-desc { font-size: 14px; color: rgba(255,255,255,0.7); }

/* 头像选择 */
.avatar-pick { text-align: center; margin-top: 40px; }
.avatar-ring {
  width: 100px; height: 100px; border-radius: 50%;
  border: 3px dashed rgba(255,255,255,0.6);
  display: flex; align-items: center; justify-content: center;
  margin: 0 auto;
}
.avatar-btn {
  width: 100%; height: 100%; border-radius: 50%;
  background: rgba(255,255,255,0.2); border: none;
  display: flex; align-items: center; justify-content: center;
  padding: 0;
}
.avatar-img { width: 100%; height: 100%; border-radius: 50%; }
.avatar-placeholder { font-size: 36px; }
.avatar-tip { display: block; color: rgba(255,255,255,0.7); font-size: 13px; margin-top: 10px; }

/* 昵称输入 */
.nickname-pick { margin-top: 30px; text-align: center; }
.nickname-label { display: block; font-size: 16px; color: #fff; font-weight: 600; margin-bottom: 12px; }
.nickname-input {
  background: rgba(255,255,255,0.2); border-radius: 30px;
  padding: 14px 20px; font-size: 18px; color: #fff;
  text-align: center; border: 2px solid rgba(255,255,255,0.3);
}
.quick-login { margin-top: 40px; text-align: center; }
.welcome-text { display: block; font-size: 22px; color: #fff; font-weight: 700; margin-bottom: 30px; }

.next-btn {
  background: #fff; color: #667eea; font-size: 16px; font-weight: 600;
  border-radius: 30px; padding: 14px; border: none; margin-top: 20px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.1);
}
.next-btn.disabled { opacity: 0.5; }

.login-section { margin-top: 20px; text-align: center; }
.login-btn {
  background: #fff; color: #667eea; font-size: 18px; font-weight: 600;
  border-radius: 30px; padding: 16px; border: none;
  box-shadow: 0 4px 20px rgba(0,0,0,0.1);
}
.login-tip { display: block; text-align: center; color: rgba(255,255,255,0.6); font-size: 12px; margin-top: 16px; }

.card-section { margin-top: 40px; }
.glass-card {
  background: #fff;
  border-radius: 20px;
  padding: 24px 20px;
  box-shadow: 0 8px 32px rgba(0,0,0,0.1);
}
.card-icon { font-size: 48px; text-align: center; margin-bottom: 12px; }
.card-title { font-size: 20px; font-weight: 700; display: block; text-align: center; margin-bottom: 6px; }
.card-desc { font-size: 14px; color: #999; display: block; text-align: center; margin-bottom: 20px; }

.method-row { display: flex; gap: 12px; }
.method-card {
  flex: 1; background: #F8F9FB; border-radius: 14px; padding: 20px 12px;
  display: flex; flex-direction: column; align-items: center;
}
.method-emoji { font-size: 32px; margin-bottom: 8px; }
.method-name { font-size: 14px; color: #333; }

.ghost-btn { background: transparent; color: rgba(255,255,255,0.9); border: 1px solid rgba(255,255,255,0.4); border-radius: 30px; margin-top: 16px; padding: 14px; font-size: 16px; }
.ghost-tip { display: block; text-align: center; color: rgba(255,255,255,0.5); font-size: 12px; margin-top: 8px; }

.form-group { margin-bottom: 16px; }
.label { font-size: 13px; color: #999; display: block; margin-bottom: 6px; font-weight: 500; }
.input, .picker { background: #F8F9FB; border-radius: 12px; padding: 12px 14px; font-size: 15px; }
.gender-row { display: flex; gap: 10px; }
.gender-chip {
  flex: 1; text-align: center; padding: 12px; background: #F8F9FB;
  border-radius: 12px; font-size: 15px; color: #999;
}
.gender-chip.active { background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; font-weight: 600; }

.question-block { margin-bottom: 22px; }
.q-text { font-size: 15px; font-weight: 500; display: block; margin-bottom: 10px; }
.q-options { display: flex; gap: 8px; }
.q-opt {
  flex: 1; text-align: center; padding: 12px 8px; background: #F8F9FB;
  border-radius: 12px; font-size: 13px; color: #666;
}
.q-opt.active { background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; }

.tag-cloud { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 20px; }
.tag-chip { padding: 8px 14px; background: #F8F9FB; border-radius: 20px; font-size: 13px; color: #666; }
.tag-chip.active { background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; }

.primary-btn {
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff; border: none; border-radius: 30px;
  padding: 14px; font-size: 16px; font-weight: 600; margin-top: 10px;
}

.done-section { margin-top: 80px; text-align: center; }
.done-emoji { font-size: 64px; display: block; margin-bottom: 16px; }
.done-text { font-size: 24px; color: #fff; font-weight: 700; display: block; margin-bottom: 30px; }
</style>
