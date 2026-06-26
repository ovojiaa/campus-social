// 标记消息已读云函数
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { fromId } = event

  if (!fromId) return { success: false, message: '参数不完整' }

  await db.collection('messages')
    .where({ fromId, toId: OPENID, read: false })
    .update({
      data: { read: true }
    })

  return { success: true }
}
