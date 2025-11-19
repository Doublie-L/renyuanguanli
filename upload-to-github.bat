@echo off
echo 上传项目到GitHub脚本
echo =====================

:: 检查git是否已安装
where git >nul 2>nul
if %errorlevel% neq 0 (
    echo 错误：Git未安装，请先安装Git！
    pause
    exit /b 1
)

echo.
echo 步骤1: 配置Git用户信息
echo ------------------------
set /p username="请输入GitHub用户名: "
set /p email="请输入GitHub邮箱: "
set /p repo="请输入仓库名称(如: trae-projects): "

git config --global user.name "%username%"
git config --global user.email "%email%"

echo.
echo 步骤2: 初始化Git仓库
echo ------------------------
if exist ".git" (
    echo 警告：已存在.git目录，将使用现有仓库
) else (
    git init
)

echo.
echo 步骤3: 创建.gitignore文件
echo ------------------------
echo node_modules/ > .gitignore
echo .env >> .gitignore
echo .DS_Store >> .gitignore
echo Thumbs.db >> .gitignore
echo *.log >> .gitignore
echo uploads/ >> .gitignore
echo __MACOSX/ >> .gitignore

echo.
echo 步骤4: 添加所有文件
echo ------------------------
git add .

echo.
echo 步骤5: 提交代码
echo ------------------------
git commit -m "Initial commit: 公安单位人员管理系统"

echo.
echo 步骤6: 添加远程仓库
echo ------------------------
echo 请先在GitHub创建仓库，然后复制仓库地址
echo 例如: https://github.com/你的用户名/%repo%.git
echo.
set /p remote="请输入GitHub仓库地址: "
git remote add origin %remote%

echo.
echo 步骤7: 推送到GitHub
echo ------------------------
git branch -M main
git push -u origin main

echo.
echo 上传完成！
echo 访问GitHub查看你的项目
pause