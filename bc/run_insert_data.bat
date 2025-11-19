@echo off

:: 检查Node.js是否已安装
where node > nul 2> nul
if %errorlevel% neq 0 (
    echo 错误：未找到Node.js，请先安装Node.js环境
    pause
    exit /b 1
)

echo 检查项目依赖...
if not exist "node_modules" (
    echo 未找到node_modules目录，正在安装依赖...
    npm install
    if %errorlevel% neq 0 (
        echo 依赖安装失败
        pause
        exit /b 1
    )
)

echo 开始运行民警数据插入脚本...
echo 注意：此脚本将先清除现有的警员数据，然后重新插入500条数据
node insert_police_data.js

if %errorlevel% neq 0 (
    echo 脚本执行失败
    pause
    exit /b 1
)

echo 数据插入脚本执行完成
pause