## ADDED Requirements

### Requirement: 真实路径路由
网站 SHALL 使用真实路径作为页面地址，且任意页面地址可直接打开或刷新。

#### Scenario: 直接打开深层地址
- **WHEN** 已登录用户在地址栏打开 `/data/ledger`
- **THEN** 显示数据报表页面，菜单定位到“数据分析 / 数据报表”

#### Scenario: 刷新当前页面
- **WHEN** 用户在 `/task/filling/T2025-12` 刷新浏览器
- **THEN** 仍显示该填报任务页面

### Requirement: 页面标题
每个页面 SHALL 在浏览器标签显示“页面名称 - 现代牧业ESG管理系统”。

#### Scenario: 切换页面
- **WHEN** 用户从工作台进入 ESG 驾驶舱
- **THEN** 浏览器标签显示“ESG驾驶舱 - 现代牧业ESG管理系统”

### Requirement: 未知地址
访问不存在的地址 SHALL 显示 404 页面，并提供返回工作台入口。

#### Scenario: 地址输错
- **WHEN** 已登录用户打开 `/abc`
- **THEN** 显示“页面不存在”，点击“返回工作台”进入工作台

### Requirement: 资源按页加载
网站 SHALL 按页面拆分脚本资源，首屏只加载登录页与公共框架所需资源。

#### Scenario: 首次打开登录页
- **WHEN** 用户首次打开网站
- **THEN** 不加载驾驶舱、报告编撰等业务页面脚本
