@echo off
echo 正在配置Git国内镜像...

:: 检查git是否已安装
where git >nul 2>nul
if %errorlevel% neq 0 (
    echo 错误：Git未安装，请先安装Git！
    pause
    exit /b 1
)

echo.
echo 1. 配置GitHub镜像源...
git config --global url."https://hub.fastgit.org/".insteadOf "https://github.com/"
git config --global url."https://gitclone.com/github.com/".insteadOf "https://github.com/"

echo.
echo 2. 配置清华大学镜像...
git config --global url."https://mirrors.tuna.tsinghua.edu.cn/git/".insteadOf "https://"

echo.
echo 3. 配置码云镜像...
git config --global url."https://gitee.com/mirrors/".insteadOf "https://github.com/"

echo.
echo 4. 配置加速参数...
git config --global http.postBuffer 524288000
git config --global http.version HTTP/1.1
git config --global core.compression 9
git config --global core.preloadindex true
git config --global core.fscache true
git config --global gc.auto 256

echo.
echo 5. 配置完成后信息...
echo.
echo 当前Git配置：
git config --list | findstr "url"

echo.
echo Git国内镜像配置完成！
echo 现在你可以使用git clone等命令，会自动使用国内镜像加速下载。
pause