@echo off
echo 🌐 正在解决网络问题并推送代码到GitHub...
echo.

:: 刷新环境变量
call refreshenv >nul 2>&1

:: 配置Git网络设置
echo 📡 配置Git网络设置...
git config --global http.sslVerify false
git config --global http.postBuffer 524288000
git config --global http.version HTTP/1.1
git config --global core.compression 0
git config --global http.lowSpeedLimit 0
git config --global http.lowSpeedTime 999999

:: 尝试使用GitHub镜像
echo 🔗 配置GitHub镜像源...
git config --global url."https://hub.fastgit.org/".insteadOf "https://github.com/"

:: 推送代码
echo 🚀 开始推送代码...
git push -u origin main

:: 检查结果
if %errorlevel% equ 0 (
    echo ✅ 推送成功！
) else (
    echo ❌ 推送失败，尝试其他方法...
    
    :: 清除镜像配置
    git config --global --unset url."https://hub.fastgit.org/".insteadOf
    
    :: 尝试使用SSH方式
    echo 🔑 尝试SSH方式推送...
    git remote remove origin
    git remote add origin git@github.com:Doublie-L/renyuanguanli.git
    git push -u origin main
    
    if %errorlevel% equ 0 (
        echo ✅ SSH推送成功！
    ) else (
        echo ❌ SSH推送也失败
        echo 📋 请手动执行以下步骤：
        echo 1. 检查网络连接
        echo 2. 配置代理设置
        echo 3. 使用VPN
        echo 4. 稍后手动推送：git push -u origin main
    )
)

echo.
pause