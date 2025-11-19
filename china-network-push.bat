@echo off
echo 🌐 国内网络GitHub推送解决方案
echo.
echo 📍 当前项目：人员单位管理系统
echo 📂 仓库地址：https://github.com/Doublie-L/renyuanguanli.git
echo.

:: 设置Git配置
echo ⚙️  配置Git网络参数...
git config --global http.sslVerify false
git config --global http.postBuffer 524288000
git config --global http.version HTTP/1.1
git config --global core.compression 0
git config --global http.lowSpeedLimit 0
git config --global http.lowSpeedTime 999999

:: 尝试多种国内镜像
echo 🔗 尝试国内镜像源...

:: 方法1：FastGit镜像
echo 方法1：FastGit镜像
git remote set-url origin https://hub.fastgit.org/Doublie-L/renyuanguanli.git
git push -u origin main
if %errorlevel% equ 0 goto success

:: 方法2：GitHub镜像站
echo 方法2：GitHub镜像站
git remote set-url origin https://github.com.cnpmjs.org/Doublie-L/renyuanguanli.git
git push -u origin main
if %errorlevel% equ 0 goto success

:: 方法3：jsDelivr镜像
echo 方法3：jsDelivr镜像
git remote set-url origin https://cdn.jsdelivr.net/gh/Doublie-L/renyuanguanli@main
git push -u origin main
if %errorlevel% equ 0 goto success

:: 方法4：恢复原始地址，使用HTTPS
echo 方法4：原始地址+HTTPS
git remote set-url origin https://github.com/Doublie-L/renyuanguanli.git
git push -u origin main
if %errorlevel% equ 0 goto success

:: 方法5：SSH方式
echo 方法5：SSH方式
git remote set-url origin git@github.com:Doublie-L/renyuanguanli.git
git push -u origin main
if %errorlevel% equ 0 goto success

:: 如果都失败
echo.
echo ❌ 所有自动方法都失败了
echo.
echo 📋 手动解决方案：
echo 1. 配置VPN或代理后执行：git push -u origin main
echo 2. 使用GitHub Desktop客户端
echo 3. 使用Gitee作为中转（先推送到Gitee，再同步到GitHub）
echo 4. 等待网络状况改善后重试
echo.
echo 💡 当前Git状态：
git status
git log --oneline -5
echo.
goto end

:success
echo.
echo ✅ 推送成功！
echo 🎉 代码已成功上传到GitHub！
echo 📍 仓库地址：https://github.com/Doublie-L/renyuanguanli
echo.

:end
echo 按任意键退出...
pause >nul