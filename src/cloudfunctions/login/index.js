// 登录云函数
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()

  // 查询用户是否存在
  const userRes = await db.collection('users').where({ _openid: OPENID }).get()

  if (userRes.data.length > 0) {
    // 老用户，直接返回信息
    const user = userRes.data[0]
    return { success: true, isNew: false, user }
  }

  // 新用户，创建记录
  const now = new Date()
  const newUser = {
    _openid: OPENID,
    nickname: '',
    avatar: '',
    gender: 0,
    school: '',
    grade: '',
    major: '',
    city: '',
    mbti: '',
    interests: [],
    bio: '',
    verified: false,
    createdAt: now,
    updatedAt: now,
  }

  await db.collection('users').add({ data: newUser })

  return { success: true, isNew: true, user: newUser }
}
