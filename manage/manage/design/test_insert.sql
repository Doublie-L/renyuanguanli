USE dwgl;

-- 插入一条测试数据
INSERT IGNORE INTO police_officers (police_no, name, gender, birthday, id_card, department, position, police_rank, entry_date, political_status, education, status, create_time, update_time)
VALUES ('J000001', '测试民警', '男', '1985-01-01', '1101018501010001', (SELECT department_id FROM departments LIMIT 1), '科员', '二级警司', '2010-07-01', '党员', '本科', 'active', NOW(), NOW());

-- 检查结果
SELECT '测试数据插入完成' AS result;
SELECT * FROM police_officers WHERE police_no = 'J000001';