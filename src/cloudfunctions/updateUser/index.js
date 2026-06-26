// 更新用户资料云函数
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()

  const data = {}
  // 允许更新的字段
  const allowed = ['nickname', 'avatar', 'gender', 'school', 'grade', 'major', 'city', 'mbti', 'interests', 'bio']
  for (const key of allowed) {
    if (event[key] !== undefined) {
      data[key] = event[key]
    }
  }
  data.updatedAt = new Date()

  const res = await db.collection('users').where({ _openid: OPENID }).update({ data })
  return { success: true, updated: res.stats.updated }
}
