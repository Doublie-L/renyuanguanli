# 全自动GitHub上传脚本
# 用户名：1017525286@qq.com
# 项目：公安单位人员管理系统

# 配置Git用户信息
echo 正在配置Git用户信息...
$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
git config --global user.name "1017525286"
git config --global user.email "1017525286@qq.com"

# 创建GitHub仓库（使用GitHub CLI）
echo 正在创建GitHub仓库...
$repoName = "police-management-system"
$description = "公安单位人员管理系统 - Node.js后端 + Angular前端"

# 使用GitHub CLI创建仓库（如果已安装）
if (Get-Command gh -ErrorAction SilentlyContinue) {
    echo "使用GitHub CLI创建仓库..."
    gh auth login --with-token 2>$null
    gh repo create $repoName --public --description $description --confirm
} else {
    echo "请手动创建仓库： https://github.com/new"
    echo "仓库名：$repoName"
    echo "描述：$description"
    echo "创建完成后按任意键继续..."
    pause
}

# 初始化本地Git仓库
echo 正在初始化本地Git仓库...
git init
git branch -M main

# 创建.gitignore文件
echo "node_modules/" > .gitignore
echo "*.log" >> .gitignore
echo ".env" >> .gitignore
echo "uploads/*.jpg" >> .gitignore
echo "uploads/*.png" >> .gitignore
echo "uploads/*.pdf" >> .gitignore

# 添加所有文件
echo 正在添加文件到Git仓库...
git add .

# 提交代码
echo 正在提交代码...
git commit -m "Initial commit: 公安单位人员管理系统"

# 添加远程仓库
echo 正在配置远程仓库...
git remote add origin https://github.com/1017525286/$repoName.git

# 推送到GitHub
echo 正在推送到GitHub...
git push -u origin main

echo 上传完成！
echo 仓库地址：https://github.com/1017525286/$repoName
echo 按任意键退出..."
pause