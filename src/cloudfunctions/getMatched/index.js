// 获取已匹配用户云函数
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()

  // 查找 status 为 accepted 的匹配记录
  const res = await db.collection('matches')
    .where({
      $or: [
        { fromId: OPENID, status: 'accepted' },
        { toId: OPENID, status: 'accepted' },
      ]
    })
    .orderBy('createdAt', 'desc')
    .limit(100)
    .get()

  // 获取所有匹配用户的 openid
  const otherIds = []
  res.data.forEach(m => {
    otherIds.push(m.fromId === OPENID ? m.toId : m.fromId)
  })

  if (otherIds.length === 0) {
    return { success: true, matches: [] }
  }

  // 获取这些用户的信息
  const users = await db.collection('users')
    .where({ _openid: db.command.in(otherIds) })
    .get()

  return { success: true, matches: users.data }
}
