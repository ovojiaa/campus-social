// 获取当前用户信息云函数
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()

  const res = await db.collection('users').where({ _openid: OPENID }).get()
  if (res.data.length > 0) {
    return { success: true, user: res.data[0] }
  }
  return { success: false, message: '用户不存在' }
}
