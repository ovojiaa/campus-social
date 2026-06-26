// 点赞/取消点赞云函数
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { postId, action } = event

  if (!postId) return { success: false, message: '参数缺少 postId' }

  if (action === 'like') {
    await db.collection('posts').doc(postId).update({
      data: {
        likes: _.addToSet(OPENID),
        likeCount: _.inc(1),
      }
    })
  } else {
    await db.collection('posts').doc(postId).update({
      data: {
        likes: _.pull(OPENID),
        likeCount: _.inc(-1),
      }
    })
  }

  return { success: true }
}
