const XLSX = require('xlsx');
const path = require('path');

console.log('🚀 单位编码与组织表生成器');

// 文件路径配置
const config = {
    sourceExcel: path.join(__dirname, '警员名单_utf8_new.xlsx'),
    codingResults: path.join(__dirname, 'unit_coding_results.xlsx'),
    organizationTable: path.join(__dirname, 'organization_table.xlsx')
};

// 单位编码与组织表生成器
class UnitCodingAndOrganizationGenerator {
    constructor() {
        this.level1Units = new Map(); // 一级单位（区县）
        this.level2Units = new Map(); // 二级单位（分局/支队）
        this.level3Units = new Map(); // 三级单位（单位）
        this.level1Counter = 1; // 一级单位编码计数器
        this.codingResults = []; // 编码结果
    }
    
    // ==================== 单位编码生成功能 ====================
    
    // 分析Excel数据，提取单位层级关系
    analyzeUnitHierarchy(workbook) {
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, {header: 1});
        
        // 跳过标题行，遍历数据行
        for (let i = 1; i < jsonData.length; i++) {
            const row = jsonData[i];
            const level1 = row[1]; // 区县（一级单位）
            const level2 = row[2]; // 分局/支队（二级单位）
            const level3 = row[3]; // 单位（三级单位）
            
            // 处理一级单位
            if (level1 && !this.level1Units.has(level1)) {
                this.level1Units.set(level1, {
                    name: level1,
                    code: this.level1Counter.toString().padStart(2, '0'),
                    level2Units: new Map()
                });
                this.level1Counter++;
            }
            
            // 处理二级单位
            if (level1 && level2) {
                const level1Unit = this.level1Units.get(level1);
                if (!level1Unit.level2Units.has(level2)) {
                    const level2Counter = level1Unit.level2Units.size + 1;
                    level1Unit.level2Units.set(level2, {
                        name: level2,
                        code: level2Counter.toString().padStart(2, '0'),
                        level3Units: new Map()
                    });
                }
                
                // 处理三级单位
                if (level3) {
                    const level2Unit = level1Unit.level2Units.get(level2);
                    if (!level2Unit.level3Units.has(level3)) {
                        const level3Counter = level2Unit.level3Units.size + 1;
                        level2Unit.level3Units.set(level3, {
                            name: level3,
                            code: level3Counter.toString().padStart(2, '0')
                        });
                    }
                }
            }
        }
    }
    
    // 生成完整的8位编码（包含所有层级单位）
    generateFullCodes() {
        console.log('\n📊 === 单位层级结构分析 ===');
        
        this.level1Units.forEach((level1Unit, level1Name) => {
            console.log(`\n🏢 一级单位: ${level1Name} (编码: ${level1Unit.code}000000)`);
            
            // 添加一级单位编码记录
            this.codingResults.push({
                level1: level1Name,
                level2: '',
                level3: '',
                level1Code: level1Unit.code,
                level2Code: '',
                level3Code: '',
                fullCode: level1Unit.code + '000000',
                level: '一级单位'
            });
            
            level1Unit.level2Units.forEach((level2Unit, level2Name) => {
                const level2Code = level1Unit.code + level2Unit.code + '0000';
                console.log(`  ├── 二级单位: ${level2Name} (编码: ${level2Code})`);
                
                // 添加二级单位编码记录
                this.codingResults.push({
                    level1: level1Name,
                    level2: level2Name,
                    level3: '',
                    level1Code: level1Unit.code,
                    level2Code: level2Unit.code,
                    level3Code: '',
                    fullCode: level2Code,
                    level: '二级单位'
                });
                
                level2Unit.level3Units.forEach((level3Unit, level3Name) => {
                    const level3Code = level1Unit.code + level2Unit.code + level3Unit.code + '00';
                    console.log(`  │   └── 三级单位: ${level3Name} (编码: ${level3Code})`);
                    
                    // 保存三级单位编码结果
                    this.codingResults.push({
                        level1: level1Name,
                        level2: level2Name,
                        level3: level3Name,
                        level1Code: level1Unit.code,
                        level2Code: level2Unit.code,
                        level3Code: level3Unit.code,
                        fullCode: level3Code,
                        level: '三级单位'
                    });
                });
                
                if (level2Unit.level3Units.size === 0) {
                    console.log(`  │   └── (无三级单位)`);
                }
            });
            
            if (level1Unit.level2Units.size === 0) {
                console.log(`  └── (无二级单位)`);
            }
        });
    }
    
    // 验证编码的唯一性和层级性
    validateCodes() {
        console.log('\n✅ === 编码验证结果 ===');
        
        const codeSet = new Set();
        let hasDuplicates = false;
        
        this.codingResults.forEach(result => {
            if (codeSet.has(result.fullCode)) {
                console.log(`❌ 发现重复编码: ${result.fullCode} (${result.level1} - ${result.level2} - ${result.level3})`);
                hasDuplicates = true;
            } else {
                codeSet.add(result.fullCode);
            }
        });
        
        if (!hasDuplicates) {
            console.log('✅ 所有编码唯一性验证通过');
        }
        
        // 验证层级关系
        console.log('\n📋 层级结构统计:');
        
        // 从编码结果统计各层级数量
        const level1Count = this.codingResults.filter(r => r.level === '一级单位').length;
        const level2Count = this.codingResults.filter(r => r.level === '二级单位').length;
        const level3Count = this.codingResults.filter(r => r.level === '三级单位').length;
        
        console.log(`  一级单位数量: ${level1Count}`);
        console.log(`  二级单位数量: ${level2Count}`);
        console.log(`  三级单位数量: ${level3Count}`);
        console.log(`  总编码数量: ${this.codingResults.length}`);
    }
    
    // 导出编码结果到XLSX文件
    exportCodingResults() {
        console.log('\n📊 准备生成单位编码结果文件...');
        
        // 创建工作簿
        const wb = XLSX.utils.book_new();
        
        // 准备工作表数据（单位层级列在最后）
        const wsData = [
            ['一级单位', '二级单位', '三级单位', '一级编码', '二级编码', '三级编码', '完整编码', '单位层级']
        ];
        
        this.codingResults.forEach(result => {
            wsData.push([
                result.level1,
                result.level2,
                result.level3,
                result.level1Code,
                result.level2Code,
                result.level3Code,
                result.fullCode,
                result.level
            ]);
        });
        
        // 创建工作表
        const ws = XLSX.utils.aoa_to_sheet(wsData);
        
        // 设置列宽
        const colWidths = [
            {wch: 15}, // 一级单位
            {wch: 20}, // 二级单位
            {wch: 20}, // 三级单位
            {wch: 10}, // 一级编码
            {wch: 10}, // 二级编码
            {wch: 10}, // 三级编码
            {wch: 12}, // 完整编码
            {wch: 10}  // 单位层级
        ];
        ws['!cols'] = colWidths;
        
        // 将工作表添加到工作簿
        XLSX.utils.book_append_sheet(wb, ws, '单位编码表');
        
        // 创建层级结构工作表
        this.createHierarchySheet(wb);
        
        // 写入文件（使用新文件名避免冲突）
        const fixedCodingResults = path.join(__dirname, 'unit_coding_results_fixed.xlsx');
        XLSX.writeFile(wb, fixedCodingResults);
        
        console.log(`💾 单位编码结果已导出到: ${fixedCodingResults}`);
    }
    
    // 创建层级结构工作表
    createHierarchySheet(wb) {
        console.log('📋 生成层级结构工作表...');
        
        const hierarchyData = [
            ['层级', '单位名称', '单位编码', '父级编码', '备注']
        ];
        
        // 添加一级单位
        this.level1Units.forEach((unit, name) => {
            hierarchyData.push([
                '一级单位',
                name,
                unit.code + '000000',
                '0',
                '根节点'
            ]);
        });
        
        // 添加二级单位
        this.level1Units.forEach((level1Unit, level1Name) => {
            level1Unit.level2Units.forEach((level2Unit, level2Name) => {
                hierarchyData.push([
                    '二级单位',
                    level2Name,
                    level1Unit.code + level2Unit.code + '0000',
                    level1Unit.code + '000000',
                    `隶属于: ${level1Name}`
                ]);
            });
        });
        
        // 添加三级单位
        this.codingResults.forEach(result => {
            hierarchyData.push([
                '三级单位',
                result.level3,
                result.fullCode,
                result.level1Code + result.level2Code + '0000',
                `隶属于: ${result.level1} > ${result.level2}`
            ]);
        });
        
        const ws = XLSX.utils.aoa_to_sheet(hierarchyData);
        
        // 设置列宽
        const colWidths = [
            {wch: 10}, // 层级
            {wch: 20}, // 单位名称
            {wch: 12}, // 单位编码
            {wch: 12}, // 父级编码
            {wch: 30}  // 备注
        ];
        ws['!cols'] = colWidths;
        
        XLSX.utils.book_append_sheet(wb, ws, '层级结构');
    }
    
    // ==================== 组织表生成功能 ====================
    
    // 从编码结果文件生成组织表
    generateOrganizationTable() {
        console.log('\n🚀 开始生成组织表...');
        
        try {
            // 读取编码结果文件
            const workbook = XLSX.readFile(config.codingResults);
            console.log('✅ 编码结果文件读取成功');
            
            // 获取层级结构工作表
            const hierarchySheet = workbook.Sheets['层级结构'];
            if (!hierarchySheet) {
                throw new Error('未找到"层级结构"工作表');
            }
            
            // 转换为JSON数据
            const hierarchyData = XLSX.utils.sheet_to_json(hierarchySheet);
            console.log(`📊 读取到 ${hierarchyData.length} 条层级数据`);
            
            // 生成组织表数据
            const organizationData = [
                ['单位名', '单位id', '父节点']
            ];
            
            // 处理每条层级数据
            hierarchyData.forEach(item => {
                const unitName = item['单位名称'];
                const unitId = item['单位编码'];
                const parentId = item['父级编码'];
                
                if (unitName && unitId) {
                    organizationData.push([unitName, unitId, parentId || '']);
                }
            });
            
            console.log(`📈 生成组织表数据: ${organizationData.length - 1} 条记录`);
            
            // 创建工作簿
            const newWorkbook = XLSX.utils.book_new();
            
            // 创建工作表
            const worksheet = XLSX.utils.aoa_to_sheet(organizationData);
            
            // 设置列宽
            const colWidths = [
                { wch: 20 }, // 单位名
                { wch: 12 }, // 单位id
                { wch: 12 }  // 父节点
            ];
            worksheet['!cols'] = colWidths;
            
            // 添加工作表到工作簿
            XLSX.utils.book_append_sheet(newWorkbook, worksheet, '组织表');
            
            // 写入文件
            XLSX.writeFile(newWorkbook, config.organizationTable);
            
            console.log(`✅ 组织表生成成功: ${config.organizationTable}`);
            
            // 显示统计信息
            this.displayOrganizationStats(organizationData, hierarchyData);
            
        } catch (error) {
            console.error('❌ 生成组织表失败:', error.message);
        }
    }
    
    // 显示组织表统计信息
    displayOrganizationStats(organizationData, hierarchyData) {
        console.log('\n📊 === 组织表统计信息 ===');
        console.log(`   总单位数: ${organizationData.length - 1}`);
        
        // 按层级统计
        const levelStats = {};
        hierarchyData.forEach(item => {
            const level = item['层级'];
            if (level) {
                levelStats[level] = (levelStats[level] || 0) + 1;
            }
        });
        
        Object.entries(levelStats).forEach(([level, count]) => {
            console.log(`   ${level}: ${count} 个`);
        });
        
        // 显示前10行预览
        console.log('\n👀 === 组织表前10行预览 ===');
        for (let i = 0; i < Math.min(10, organizationData.length); i++) {
            console.log(`   ${i + 1}: ${organizationData[i].join(' | ')}`);
        }
        
        // 验证层级关系
        console.log('\n🔍 === 层级关系验证 ===');
        const rootNodes = organizationData.filter(row => row[2] === '' || row[2] === '0');
        console.log(`   根节点数量: ${rootNodes.length - 1}`);
        
        const childNodes = organizationData.filter(row => row[2] && row[2] !== '0');
        console.log(`   子节点数量: ${childNodes.length}`);
    }
    
    // ==================== 主执行函数 ====================
    
    // 生成单位编码
    generateUnitCoding() {
        console.log('📂 读取Excel文件...');
        const workbook = XLSX.readFile(config.sourceExcel);
        
        console.log('🔍 分析单位层级关系...');
        this.analyzeUnitHierarchy(workbook);
        
        console.log('🔢 生成单位编码...');
        this.generateFullCodes();
        
        console.log('✅ 验证编码体系...');
        this.validateCodes();
        
        console.log('💾 导出结果文件...');
        this.exportCodingResults();
        
        console.log('\n🎉 单位编码生成完成！');
    }
    
    // 生成组织表
    generateOrgTable() {
        this.generateOrganizationTable();
        console.log('\n🎉 组织表生成完成！');
    }
    
    // 完整流程：生成单位编码和组织表
    executeFullProcess() {
        console.log('🚀 开始完整流程：单位编码 + 组织表生成');
        
        // 第一步：生成单位编码
        this.generateUnitCoding();
        
        // 第二步：生成组织表
        this.generateOrgTable();
        
        console.log('\n🎉 完整流程执行完成！');
        console.log('\n📁 生成的文件:');
        console.log(`   - 单位编码结果: ${config.codingResults}`);
        console.log(`   - 组织表: ${config.organizationTable}`);
    }
}

// 命令行参数处理
function parseArguments() {
    const args = process.argv.slice(2);
    const options = {
        mode: 'full', // full, coding, orgtable
        help: false
    };
    
    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (arg === '--coding' || arg === '-c') {
            options.mode = 'coding';
        } else if (arg === '--orgtable' || arg === '-o') {
            options.mode = 'orgtable';
        } else if (arg === '--full' || arg === '-f') {
            options.mode = 'full';
        } else if (arg === '--help' || arg === '-h') {
            options.help = true;
        }
    }
    
    return options;
}

// 显示帮助信息
function showHelp() {
    console.log(`
📖 单位编码与组织表生成器 - 使用说明

使用方法:
  node unit_coding_and_organization_generator.js [选项]

选项:
  --coding, -c     仅生成单位编码
  --orgtable, -o  仅生成组织表（需要先有编码结果文件）
  --full, -f      完整流程：生成单位编码和组织表（默认）
  --help, -h      显示此帮助信息

示例:
  node unit_coding_and_organization_generator.js --coding
  node unit_coding_and_organization_generator.js --orgtable
  node unit_coding_and_organization_generator.js --full
`);
}

// 主执行函数
function main() {
    const options = parseArguments();
    
    if (options.help) {
        showHelp();
        return;
    }
    
    const generator = new UnitCodingAndOrganizationGenerator();
    
    switch (options.mode) {
        case 'coding':
            generator.generateUnitCoding();
            break;
        case 'orgtable':
            generator.generateOrgTable();
            break;
        case 'full':
        default:
            generator.executeFullProcess();
            break;
    }
}

// 执行主函数
if (require.main === module) {
    main();
}

module.exports = UnitCodingAndOrganizationGenerator;