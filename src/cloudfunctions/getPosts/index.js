// 获取动态列表云函数
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

exports.main = async (event) => {
  const { type = 'recommend', school = '', city = '', page = 0, size = 10 } = event

  let query = { visibility: _.or(['public', _.exists(false)]) }
  if (type === 'school' && school) {
    query.school = school
  } else if (type === 'nearby' && city) {
    query.city = city
  }

  const res = await db.collection('posts')
    .where(query)
    .orderBy('createdAt', 'desc')
    .skip(page * size)
    .limit(size)
    .get()

  // 关联用户信息
  const posts = res.data
  for (const post of posts) {
    const userRes = await db.collection('users').where({ _openid: post.userId }).get()
    const user = userRes.data[0]
    post._user = user || {}
    post._user = {
      nickname: post._user.nickname || '匿名用户',
      school: post._user.school || '未知学校',
      avatar: post._user.avatar || '',
      mbti: post._user.mbti || '',
    }
  }

  return { success: true, posts, hasMore: posts.length === size }
}
