-- 插入100条中文投诉数据
INSERT INTO complaints (accused_police_id, accused_police_no, accused_department_id, complaint_type, complaint_content, complaint_status)
SELECT 
    po.police_id,
    po.police_no,
    po.department_id,
    '服务态度',
    '市民反映民警服务态度有待改进',
    '待处理'
FROM 
    police_officers po
LIMIT 100;

-- 验证插入结果
SELECT '插入成功' AS status, COUNT(*) AS count FROM complaints;