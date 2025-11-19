@echo off
echo 上传项目到GitHub（使用账户信息）
echo =================================

:: 检查git是否已安装
where git >nul 2>nul
if %errorlevel% neq 0 (
    echo 错误：Git未安装，请先安装Git！
    pause
    exit /b 1
)

echo.
echo GitHub账户信息：
echo 邮箱：1017525286@qq.com
echo 用户名：需要确认
echo.

:: 配置Git用户信息
git config --global user.name "1017525286"
git config --global user.email "1017525286@qq.com"

echo.
echo 步骤1: 初始化Git仓库
echo ------------------------
if exist ".git" (
    echo 警告：已存在.git目录，将使用现有仓库
) else (
    git init
)

echo.
echo 步骤2: 创建优化的.gitignore文件
echo ------------------------
(
echo # Dependencies
echo node_modules/
echo package-lock.json
echo npm-debug.log*
echo yarn-debug.log*
echo yarn-error.log*
echo.
echo # Environment
echo .env
echo .env.local
echo .env.development.local
echo .env.test.local
echo .env.production.local
echo.
echo # IDE
echo .vscode/
echo .idea/
echo *.swp
echo *.swo
echo *~
echo.
echo # OS
echo .DS_Store
echo Thumbs.db
echo desktop.ini
echo.
echo # Logs
echo logs/
echo *.log
echo.
echo # Runtime data
echo pids/
echo *.pid
echo *.seed
echo *.pid.lock
echo.
echo # Optional npm cache directory
echo .npm
echo.
echo # Optional REPL history
echo .node_repl_history
echo.
echo # Build outputs
echo dist/
echo build/
echo *.tgz
echo.
echo # Temporary folders
echo tmp/
echo temp/
echo.
echo # Uploads
echo uploads/
echo testdata/
echo.
echo # Database
echo *.db
echo *.sqlite3
echo.
echo # MACOSX
echo __MACOSX/
echo._*
echo.
echo # Token files
echo token.txt
echo *_token.txt
echo.
echo # Screenshots
echo *.png
echo *.jpg!*.jpg
echo 屏幕截图*
) > .gitignore

echo.
echo 步骤3: 添加文件到Git
echo ------------------------
git add .

echo.
echo 步骤4: 提交代码
echo ------------------------
git commit -m "Initial commit: 人员管理系统"

项目特点：
- 后端：Node.js + Express + MySQL
- 前端：Angular
- 功能：人员管理、标签系统、风险评估
- 包含完整的API文档和数据库迁移脚本"

echo.
echo 步骤5: 创建GitHub仓库并推送
echo ------------------------
echo 请先在GitHub创建仓库，仓库地址格式：
echo https://github.com/你的用户名/仓库名.git
echo.
set /p repo_name="请输入仓库名称(如: police-management-system): "
set /p github_username="请输入GitHub用户名: "

echo.
echo 正在配置远程仓库...
git remote add origin https://github.com/%github_username%/%repo_name%.git

echo.
echo 步骤6: 推送到GitHub
echo ------------------------
git branch -M main
echo 正在推送，可能需要输入GitHub密码...
git push -u origin main

echo.
echo 上传完成！
echo 访问：https://github.com/%github_username%/%repo_name%
echo 查看你的项目
pause