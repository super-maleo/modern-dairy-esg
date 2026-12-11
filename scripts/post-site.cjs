// 静态托管回退：未知路径返回首页
const fs = require('fs'), path = require('path')
const d = path.join(__dirname, '..', 'dist-site')
fs.copyFileSync(path.join(d, 'index.html'), path.join(d, '404.html'))
console.log('404.html ready')
