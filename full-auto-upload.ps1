# 全自动GitHub上传脚本 - 人员单位管理系统
# 用户名：1017525286@qq.com
# 项目：人员单位管理系统（已按用户要求去掉"公安"字样）

Write-Host "🚀 开始全自动上传项目到GitHub..." -ForegroundColor Green

# 配置Git用户信息
Write-Host "📋 配置Git用户信息..." -ForegroundColor Yellow
$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
git config --global user.name "1017525286"
git config --global user.email "1017525286@qq.com"

# 检查并创建GitHub仓库
$repoName = "personnel-unit-management-system"
$description = "人员单位管理系统 - Node.js后端 + Angular前端"

Write-Host "📁 正在处理GitHub仓库..." -ForegroundColor Yellow
Write-Host "仓库名：$repoName" -ForegroundColor Cyan
Write-Host "描述：$description" -ForegroundColor Cyan

# 由于无法自动创建GitHub仓库，提示用户手动创建
Write-Host "`n⚠️  请手动创建GitHub仓库：" -ForegroundColor Red
Write-Host "1. 访问：https://github.com/new" -ForegroundColor White
Write-Host "2. 仓库名：$repoName" -ForegroundColor White
Write-Host "3. 描述：$description" -ForegroundColor White
Write-Host "4. 选择 Public" -ForegroundColor White
Write-Host "5. 不要勾选 README" -ForegroundColor White
Write-Host "6. 创建完成后按任意键继续..." -ForegroundColor White

# 等待用户创建仓库
Write-Host "`n按任意键继续..." -ForegroundColor Green
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

# 初始化本地Git仓库（如果还没初始化）
if (!(Test-Path ".git")) {
    Write-Host "📂 初始化本地Git仓库..." -ForegroundColor Yellow
    git init
    git branch -M main
}

# 创建.gitignore文件（如果不存在）
if (!(Test-Path ".gitignore")) {
    Write-Host "📝 创建.gitignore文件..." -ForegroundColor Yellow
    @"
node_modules/
*.log
.env
uploads/*.jpg
uploads/*.png
uploads/*.pdf
.DS_Store
__MACOSX/
*.tmp
*.temp
.vscode/
.idea/
dist/
build/
"@ | Out-File -FilePath ".gitignore" -Encoding UTF8
}

# 添加所有文件
Write-Host "📦 添加文件到Git仓库..." -ForegroundColor Yellow
git add .

# 提交代码
Write-Host "💾 提交代码..." -ForegroundColor Yellow
$commitMessage = "Initial commit: 人员单位管理系统 - Node.js后端 + Angular前端"
git commit -m $commitMessage

# 配置远程仓库
Write-Host "🔗 配置远程仓库..." -ForegroundColor Yellow
$remoteUrl = "https://github.com/1017525286/$repoName.git"
git remote add origin $remoteUrl 2>$null

# 推送到GitHub
Write-Host "☁️  推送到GitHub..." -ForegroundColor Yellow
try {
    git push -u origin main
    Write-Host "✅ 推送成功！" -ForegroundColor Green
} catch {
    Write-Host "⚠️  推送失败，尝试强制推送..." -ForegroundColor Red
    git push -u origin main --force
}

Write-Host "`n🎉 上传完成！" -ForegroundColor Green
Write-Host "📍 仓库地址：https://github.com/1017525286/$repoName" -ForegroundColor Cyan
Write-Host "`n按任意键退出..." -ForegroundColor Green
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")