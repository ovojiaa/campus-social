// 获取聊天历史云函数
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { otherId } = event

  if (!otherId) {
    return { success: false, message: '参数不完整' }
  }

  const res = await db.collection('messages')
    .where(_.or([
      { fromId: OPENID, toId: otherId },
      { fromId: otherId, toId: OPENID },
    ]))
    .orderBy('createdAt', 'asc')
    .limit(100)
    .get()

  return { success: true, messages: res.data }
}
