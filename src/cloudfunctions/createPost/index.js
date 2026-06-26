// 发布动态云函数
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { content, images, tags, visibility } = event

  if (!content || !content.trim()) {
    return { success: false, message: '内容不能为空' }
  }

  const post = {
    userId: OPENID,
    content: content.trim(),
    images: images || [],
    tags: tags || [],
    likes: [],
    likeCount: 0,
    commentCount: 0,
    visibility: visibility || 'public',
    createdAt: new Date(),
  }

  const res = await db.collection('posts').add({ data: post })

  return { success: true, postId: res._id }
}
