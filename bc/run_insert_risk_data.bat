@echo off

REM 风险预警模拟数据插入脚本

cd /d "%~dp0"

echo 正在运行风险预警模拟数据插入脚本...
echo ==================================================

REM 检查Node.js是否安装
node -v >nul 2>&1
if %errorlevel% neq 0 (
    echo 错误: 未找到Node.js环境，请先安装Node.js
    echo 下载地址: https://nodejs.org/
    pause
    exit /b 1
)

REM 检查mysql2是否已安装
npm list mysql2 >nul 2>&1
if %errorlevel% neq 0 (
    echo 正在安装mysql2依赖...
    npm install mysql2 --save
    if %errorlevel% neq 0 (
        echo 错误: 安装mysql2失败
        pause
        exit /b 1
    )
)

REM 运行数据插入脚本
echo 正在执行数据插入...
node insert_risk_warnings.js

if %errorlevel% equ 0 (
    echo ==================================================
    echo 风险预警模拟数据插入完成！
) else (
    echo ==================================================
    echo 数据插入过程中出现错误！
)

pause