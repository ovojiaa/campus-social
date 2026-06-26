// 发送消息云函数
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { toId, content, type = 'text' } = event

  if (!toId || !content) {
    return { success: false, message: '参数不完整' }
  }

  const msg = {
    fromId: OPENID,
    toId,
    content,
    type,
    read: false,
    createdAt: db.serverDate(),
  }

  const res = await db.collection('messages').add({ data: msg })
  return { success: true, msgId: res._id }
}
