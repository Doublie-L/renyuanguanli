# GitHub上传项目指南

## 账户信息
- 邮箱：1017525286@qq.com
- 密码：Li@12345652

## 上传步骤

### 方法1：网页上传（立即开始）
1. 访问 https://github.com/login
2. 登录账户
3. 创建新仓库
4. 直接上传文件

### 方法2：Git命令（等安装完成后）
```bash
# 运行上传脚本
cd g:\trae_projects
upload-with-account.bat
```

### 方法3：GitHub CLI
```bash
# 安装GitHub CLI后执行
gh auth login
gh repo create police-management-system --public
git remote add origin https://github.com/1017525286/police-management-system.git
```

## 仓库建议配置
- 仓库名：police-management-system
- 描述：公安单位人员管理系统 - Node.js后端 + Angular前端
- 类型：Public（公开）
- 包含：完整的API文档、数据库脚本、前后端代码

## 项目结构
```
trae_projects/
├── bc/                    # 后端Node.js项目
├── manage/               # 前端Angular项目
├── *.sql                 # 数据库脚本
├── git-config-cn.bat     # Git国内镜像配置
├── upload-to-github.bat  # GitHub上传脚本
└── upload-with-account.bat # 带账户信息的上传脚本
```

## 注意事项
1. 大文件建议先压缩
2. node_modules目录不需要上传
3. 敏感信息（如密码）已排除
4. 上传前确认网络连接正常