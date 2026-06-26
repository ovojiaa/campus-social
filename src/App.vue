<script setup>
import { onLaunch } from '@dcloudio/uni-app'

onLaunch(() => {
  console.log('App Launch')

  // TODO: 填入你的云开发环境ID
  if (typeof wx !== 'undefined' && wx.cloud) {
    wx.cloud.init({
      env: 'cloud1-d5grlp8e42a30625b',
      traceUser: true,
    })
    console.log('云开发初始化成功')
  }
})
</script>

<style>
page {
  background: linear-gradient(180deg, #F8FAFF 0%, #F0F4FF 100%);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC',
    'Hiragino Sans GB', 'Microsoft YaHei', 'Helvetica Neue', Helvetica, Arial, sans-serif;
  font-size: 14px;
  color: #1D2129;
  line-height: 1.5;
}

/* 隐藏滚动条 */
::-webkit-scrollbar { display: none; }

/* 通用动画 */
@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes scaleIn {
  from { opacity: 0; transform: scale(0.9); }
  to { opacity: 1; transform: scale(1); }
}
</style>
