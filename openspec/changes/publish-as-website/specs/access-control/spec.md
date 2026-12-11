## ADDED Requirements

### Requirement: 账号密码登录
系统 SHALL 校验账号与密码，账号不存在或密码错误时提示且不进入系统。

#### Scenario: 登录成功
- **WHEN** 用户输入有效账号与正确密码并点击登录
- **THEN** 进入工作台，右上角显示用户姓名与角色

#### Scenario: 密码错误
- **WHEN** 用户输入错误密码
- **THEN** 提示“账号或密码错误”，停留在登录页

### Requirement: 未登录拦截
未登录访问业务页面 SHALL 跳转登录页，登录成功后回到原页面。

#### Scenario: 未登录打开分享链接
- **WHEN** 未登录用户打开 `/cockpit`
- **THEN** 跳转到 `/login?redirect=/cockpit`
- **AND** 登录成功后进入 ESG 驾驶舱

### Requirement: 退出登录
退出登录 SHALL 清除会话并回到登录页，浏览器后退不能回到业务页面。

#### Scenario: 退出
- **WHEN** 用户在右上角选择“退出登录”
- **THEN** 回到登录页，再访问业务页面需重新登录

### Requirement: 角色权限
菜单与页面访问 SHALL 按角色控制；无权限页面显示“无访问权限”。

#### Scenario: 鉴证账号访问填报
- **WHEN** 第三方鉴证账号打开 `/task/fill`
- **THEN** 显示无访问权限，页面上无新增、编辑、删除、审批按钮
