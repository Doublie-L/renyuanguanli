@echo off

REM 测试修复后的SQL脚本
mysql -u root -p -e "source e:\manage\design\insert_1_police.sql"

REM 检查执行结果
if %ERRORLEVEL% EQU 0 (
    echo SQL脚本执行成功！
) else (
    echo SQL脚本执行失败，请检查错误信息。
)

pause