/**
 * 云开发 API 封装
 */

const db = wx.cloud.database()
const _ = db.command

/**
 * 调用云函数
 */
async function callFunction(name, data = {}) {
  try {
    const res = await wx.cloud.callFunction({ name, data })
    return res.result
  } catch (err) {
    console.error(`[云函数 ${name}] 调用失败:`, err)
    return { success: false, error: err.message }
  }
}

// ========== 用户相关 ==========

const userApi = {
  // 登录
  async login() {
    return callFunction('login')
  },

  // 更新资料（通过云函数，避免数据库权限问题）
  async updateProfile(data) {
    return callFunction('updateUser', data)
  },

  // 获取当前用户信息
  async getSelf() {
    return callFunction('getUser')
  },
}

// ========== 动态相关 ==========

const postApi = {
  // 获取动态列表
  async getList(type = 'recommend', page = 0, size = 10) {
    // 先获取自己的的信息用于 school/city 过滤
    let school = ''
    let city = ''
    try {
      const userRes = await userApi.getSelf()
      if (userRes.success && userRes.user) {
        school = userRes.user.school || ''
        city = userRes.user.city || ''
      }
    } catch (e) {}
    return callFunction('getPosts', { type, school, city, page, size })
  },

  // 发布动态
  async create(data) {
    return callFunction('createPost', data)
  },

  // 点赞
  async likePost(postId) {
    return callFunction('likePost', { postId, action: 'like' })
  },

  // 取消点赞
  async unlikePost(postId) {
    return callFunction('likePost', { postId, action: 'unlike' })
  },
}

// ========== 匹配相关 ==========

const matchApi = {
  async getDailyMatches() {
    return callFunction('matchDaily')
  },

  // 获取已匹配用户
  async getMatched() {
    return callFunction('getMatched')
  },
}

// ========== 消息相关 ==========

const messageApi = {
  async send(toId, content, type = 'text') {
    return callFunction('sendMsg', { toId, content, type })
  },

  async getHistory(otherId) {
    return callFunction('getMsgHistory', { otherId })
  },

  async markRead(fromId) {
    return callFunction('markMsgRead', { fromId })
  },

  async getUnreadCount() {
    return callFunction('getUnreadCount')
  },
}

// ========== 图片上传 ==========

async function uploadImage(filePath) {
  try {
    console.log('开始上传图片:', filePath)
    const ext = filePath.match(/\.\w+$/)?.[0] || '.jpg'
    const cloudPath = `posts/${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`
    const res = await wx.cloud.uploadFile({ cloudPath, filePath })
    console.log('上传成功, fileID:', res.fileID)
    return { success: true, url: res.fileID }
  } catch (e) {
    console.error('图片上传失败:', e)
    return { success: false, error: e.message }
  }
}

// ========== 工具函数 ==========

let cachedOpenId = null

async function getOpenId() {
  if (cachedOpenId) return cachedOpenId
  try {
    const res = await wx.cloud.callFunction({ name: 'login' })
    cachedOpenId = res.result.user?._openid || ''
    return cachedOpenId
  } catch (e) {
    return ''
  }
}

export { db, _, userApi, postApi, matchApi, messageApi, uploadImage, callFunction }
