// 每日匹配推荐云函数
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command

// MBTI 兼容性矩阵
const MBTI_COMPAT = {
  ENFP: { INTJ: 95, INFJ: 90, INTP: 85, ENTJ: 80 },
  ENFJ: { INFP: 95, INTP: 85, ISFP: 80, INTJ: 80 },
  INFP: { ENFJ: 95, ENTJ: 90, ENFJ: 85, ESTJ: 80 },
  INFJ: { ENFP: 90, ENTP: 85, ENTJ: 85, ENFJ: 80 },
  INTJ: { ENFP: 95, ENTP: 90, ENTJ: 80, ENFJ: 80 },
  INTP: { ENFJ: 85, ENTJ: 85, ENFP: 85, ESTP: 80 },
  ENTJ: { INFP: 90, INTJ: 85, ENTP: 85, INTP: 85 },
  ENTP: { INFJ: 85, INTJ: 90, ENTJ: 85, INFP: 80 },
  ESFJ: { ISTP: 90, ISFP: 85, INTP: 80, ESTP: 80 },
  ESTJ: { INFP: 85, ISFP: 85, ISTJ: 80, ISTP: 80 },
  ISFJ: { ENFJ: 85, ESFJ: 80, ESTJ: 80, ENTJ: 75 },
  ISTJ: { ESFP: 85, ENFP: 80, ESTP: 80, ESFJ: 75 },
  ESFP: { ISTJ: 85, INTJ: 80, ISFJ: 80, INTP: 75 },
  ESTP: { ESFJ: 85, ISFJ: 85, INTP: 80, ISTJ: 80 },
  ISFP: { ESFJ: 85, ENFJ: 85, ESTJ: 80, ESTP: 75 },
  ISTP: { ESFJ: 90, ENTP: 85, ESTJ: 80, ENFP: 75 },
}

function calcScore(a, b) {
  // MBTI 30%
  let mbtiScore = 50
  if (a.mbti && b.mbti) {
    const compat = MBTI_COMPAT[a.mbti]
    if (compat && compat[b.mbti] !== undefined) mbtiScore = compat[b.mbti]
    else if (a.mbti === b.mbti) mbtiScore = 60
  }

  // 兴趣 Jaccard 40%
  let interestScore = 20
  if (a.interests?.length && b.interests?.length) {
    const s1 = new Set(a.interests)
    const s2 = new Set(b.interests)
    let inter = 0
    s1.forEach(i => { if (s2.has(i)) inter++ })
    const union = s1.size + s2.size - inter
    interestScore = Math.round((inter / union) * 100)
  }

  // 地理 30%
  let geoScore = 30
  if (a.school && b.school && a.school === b.school) geoScore = 95
  else if (a.city && b.city && a.city === b.city) geoScore = 80

  return Math.min(100, Math.round(mbtiScore * 0.3 + interestScore * 0.4 + geoScore * 0.3))
}

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // 当前用户
  const me = await db.collection('users').where({ _openid: OPENID }).get()
  if (!me.data.length) return { success: false, message: '用户不存在' }

  // 获取所有已认证用户
  const others = await db.collection('users').where({
    _openid: _.neq(OPENID),
    verified: true,
    mbti: _.neq(''),
  }).get()

  // 计算分数排序
  const ranked = others.data
    .map(u => ({ ...u, score: calcScore(me.data[0], u) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)

  // 检查今天是否已经推荐过
  const existing = await db.collection('matches').where({
    userId: OPENID,
    createdAt: _.gte(today),
  }).get()

  if (existing.data.length > 0) {
    // 返回已有推荐
    return { success: true, matches: existing.data.map(m => m.recommend) }
  }

  // 保存推荐记录
  const records = ranked.map(u => ({
    userId: OPENID,
    recommend: {
      id: u._openid,
      nickname: u.nickname,
      school: u.school,
      city: u.city,
      grade: u.grade,
      mbti: u.mbti,
      interests: u.interests,
      bio: u.bio,
      score: u.score,
    },
    createdAt: new Date(),
  }))

  if (records.length) {
    const tasks = records.map(r => db.collection('matches').add({ data: r }))
    await Promise.all(tasks)
  }

  return { success: true, matches: ranked.map(u => ({
    id: u._openid,
    nickname: u.nickname,
    school: u.school,
    city: u.city,
    grade: u.grade,
    mbti: u.mbti,
    interests: u.interests,
    bio: u.bio,
    score: u.score,
  }))}
}
