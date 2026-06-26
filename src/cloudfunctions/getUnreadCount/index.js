// 获取未读消息数量云函数
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()

  const res = await db.collection('messages')
    .where({ toId: OPENID, read: false })
    .count()

  return { success: true, count: res.total }
}
