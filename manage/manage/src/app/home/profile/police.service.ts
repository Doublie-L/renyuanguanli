import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, map } from 'rxjs/operators';
import { Observable, of } from 'rxjs';
import { ApiPathsService } from '../../services/api-paths.service';

// 表彰奖励
export interface Reward {
  /** 奖励ID */
  id?: number;
  /** 奖励类型 */
  type?: string;
  /** 奖励详情 */
  details?: string;
  /** 获奖日期 */
  date?: string;
  /** 创建时间 */
  createTime?: string;
}

// 投诉举报
export interface Complaint {
  /** 投诉ID */
  id?: number;
  /** 投诉类型 */
  type?: string;
  /** 投诉内容 */
  content?: string;
  /** 投诉状态 */
  status?: string;
  /** 投诉日期 */
  date?: string;
}

// 涉警投诉（描述群众或内部对人员的投诉记录）
export interface PoliceComplaint {
  /** 案件编号，全局唯一，如"XF20240001" */
  caseNumber: string;
  /** 投诉日期，格式：yyyy-MM-dd */
  complaintDate: string;
  /** 投诉类型，如"执法不规范""态度恶劣" */
  complaintType: string;
  /** 投诉内容，简述事件经过 */
  description: string;
  /** 处理状态，如"已处理""处理中" */
  status: string;
  /** 处理结果描述 */
  result: string;
}

// 培训经历接口
export interface Training {
  /** 培训名称 */
  name: string;
  /** 培训类型 */
  type: string;
  /** 培训时间 */
  date: string;
  /** 培训地点 */
  location: string;
  /** 培训机构 */
  organization: string;
  /** 培训成绩 */
  score: string;
  /** 获得证书 */
  certificate: string;
}

// 定义下拉选项通用接口（供 select、nz-option 等组件使用）
export interface SelectOption {
  /** 展示文本 */
  label: string;
  /** 实际取值，通常对应后端字典值或 ID */
  value: string;
}

// 定义标签元数据接口（用于标签颜色、说明等）
export interface TagMetadata {
  /** 标签对应的颜色值，支持 hex、rgb 等 CSS 合法格式 */
  color: string;
  /** 标签的详细中文说明，鼠标悬浮时展示 */
  description: string;
  /** 标签所属分类，如"政治属性""业务特长" */
  category: string;
}

// 定义标签元数据映射接口（以标签名为 key 快速查找元数据）
export interface TagMetadataMap {
  [tagName: string]: TagMetadata;
}

// 奖惩记录
export interface DisciplineReward {
  /** 奖惩编号 */
  id: string;
  /** 奖惩类型，如"奖励""处分" */
  type: string;
  /** 奖惩等级 */
  level: string;
  /** 奖惩原因 */
  reason: string;
  /** 奖惩日期 */
  date: string;
  /** 类别（用于HTML模板） */
  category: string;
  /** 颁发机构（用于HTML模板） */
  issuingAuthority: string;
  /** 编号（用于HTML模板） */
  documentNumber: string;
}

// 自然属性（描述人员与生俱来的生理及基础信息）
export interface NaturalAttribute {
  /** 出生日期，格式：yyyy-MM-dd */
  birthDate: string;
  /** 身高，单位 cm，如"178" */
  height: string;
  /** 体重，单位 kg，如"70" */
  weight: string;
  /** 血型，如"A型""B型" */
  bloodType: string;
  /** 健康状况，如"健康""慢性病" */
  healthCondition: string;
  /** 婚姻状况，如"未婚""已婚""离异" */
  marriageStatus: string;
  /** 政治面貌，如"中共党员""群众" */
  politicalStatus: string;
  /** 国籍，如"中国" */
  nationality: string;
  /** 民族，如"汉族""回族" */
  ethnicity: string;
  /** 籍贯，如"湖南长沙" */
  nativePlace: string;
}

// 社会属性（描述人员在社会生活中的联系信息）
export interface SocialAttribute {
  /** 户口类型，如"城镇""农村" */
  householdType: string;
  /** 户籍地址，完整地址字符串 */
  householdAddress: string;
  /** 现居地址，完整地址字符串 */
  currentAddress: string;
  /** 联系电话，11 位手机号或座机 */
  contactPhone: string;
  /** 紧急联系人姓名，如"张三（父亲）" */
  emergencyContact: string;
  /** 紧急联系电话，11 位手机号或座机 */
  emergencyPhone: string;
  /** 电子邮箱，如"xxx@mail.com" */
  email: string;
  /** 兴趣爱好数组，如["篮球","摄影"] */
  hobbies: string[];
  /** 特长数组，如["散打","无人机驾驶"] */
  specialties: string[];
  /** 掌握语言数组，如["汉语","英语"] */
  languages: string[];
}

// 工作履历（描述人员公安内部的岗位变动历史）
export interface WorkExperience {
  /** 开始日期，格式：yyyy-MM-dd */
  startDate: string;
  /** 结束日期，格式：yyyy-MM-dd；空字符串表示"至今" */
  endDate: string;
  /** 所在单位/部门名称 */
  department: string;
  /** 担任职务，如"侦查员""科员" */
  position: string;
  /** 工作描述，简述职责与业绩 */
  description: string;
  /** 主要成绩数组，如["荣立三等功1次"] */
  achievements: string[];
}

// 社会关系（描述人员直系亲属及密切关系人）
export interface SocialRelationship {
  /** 关系人姓名 */
  name: string;
  /** 与本人关系，如"父亲""配偶" */
  relationship: string;
  /** 年龄，按周岁计算 */
  age: number;
  /** 职业，如"教师""个体" */
  occupation: string;
  /** 工作单位，如"XX中学""自营店铺" */
  workplace: string;
  /** 联系电话，11 位手机号或座机 */
  contactPhone: string;
  /** 备注，如"同住""已故"等补充信息 */
  remarks: string;
}

// 证件信息（描述人员持有的各类证件）
export interface DocumentInfo {
  /** 证件类型，如"身份证""警官证""护照" */
  documentType: string;
  /** 证件号码，完整号码字符串 */
  documentNumber: string;
  /** 签发日期，格式：yyyy-MM-dd */
  issueDate: string;
  /** 失效日期，格式：yyyy-MM-dd */
  expiryDate: string;
  /** 签发机关，如"XX市公安局" */
  issuingAuthority: string;
  /** 证件状态，如"有效""已挂失""已过期" */
  status: string;
}

// 风险预警（描述系统或人工对人员的风险提示）
export interface RiskWarning {
  /** 预警级别，如"高""中""低" */
  level: string;
  /** 预警类型，如"涉稳""涉毒""涉访" */
  type: string;
  /** 预警来源，如"情报平台""人工录入" */
  source: string;
  /** 预警描述，简述风险要点 */
  description: string;
  /** 预警日期，格式：yyyy-MM-dd */
  warningDate: string;
  /** 预警状态，如"有效""已解除""已失效" */
  status: string;
}

// 定义公安人员接口（列表展示用，字段精简）
export interface PolicePerson {
  /** 人员主键ID，全局唯一 */
  id: string;
  /** 姓名，公安系统登记的全名 */
  name: string;
  /** 性别，枚举值：男/女 */
  gender: '男' | '女';
  /** 年龄，按周岁计算 */
  age: number;
  /** 警号，公安内部编号，全局唯一 */
  policeId: string;
  /** 所属一级单位名称，如"XX市公安局" */
  department: string;
  /** 所属二级单位名称，如"刑侦支队" */
  unit: string;
  /** 完整部门路径，如"市局/刑侦支队/刑侦支队1大队" */
  levelPath?: string;
  /** 警衔，如"一级警司" */
  rank: string;
  /** 人员类型，如"正式警""辅警" */
  personnelType: string;
  /** 入警日期，格式：yyyy-MM-dd */
  entryDate: string;
  /** 最高学历，如"本科""硕士" */
  education: string;
  /** 标签数组，用于快速标识特殊属性，如["业务骨干","党员"] */
  tags: string[];
  /** 现任职务，如"中队长""科员" */
  position: string;
  /** 自然属性（可选） */
  naturalAttributes?: {
    /** 籍贯，如"湖南长沙" */
    nativePlace?: string;
  };
  /** 人像图片地址数组，支持多张人脸照片（可选） */
  portraits?: string[];
}

// 定义人员详情接口（详情页全量字段）
export interface PersonDetail {
  /** 人员主键ID，全局唯一 */
  id: string | number;
  /** 姓名，公安系统登记的全名 */
  name: string;
  /** 性别，枚举值：男/女 */
  gender: '男' | '女' | string;
  /** 年龄，按周岁计算 */
  age: number;
  /** 警号，公安内部编号，全局唯一 */
  policeId: string;
  /** 所属一级单位名称 */
  department: string;
  /** 所属二级单位名称 */
  unit: string;
  /** 警衔，如"一级警司" - 后端可能返回null */
  rank?: string;
  /** 人员类型，如"正式警""辅警" - 后端返回数字或字符串 */
  personnelType: string | number;
  /** 入警日期，格式：yyyy-MM-dd - 后端可能返回null */
  entryDate?: string | null;
  /** 最高学历，如"本科""硕士" - 后端可能返回null */
  education?: string | null;
  /** 标签数组，用于快速标识特殊属性 */
  tags: any[];
  /** 现任职务，如"中队长""科员" - 后端可能返回null */
  position?: string | null;
  /** 警察编号 - 后端返回的字段 */
  police_no?: string;
  /** 部门ID - 后端返回的字段 */
  departmentId?: string;
  /** 部门名称 - 后端返回的字段 */
  departmentName?: string;
  /** 部门层级路径 - 后端返回的字段 */
  levelPath?: string;
  /** 状态 - 后端返回的字段 */
  status?: string;
  /** 自然属性对象，包含出生日期、身高、体重等 - 后端可能不返回 */
  naturalAttributes?: NaturalAttribute;
  /** 社会属性对象，包含户籍地址、紧急联系人等 - 后端可能不返回 */
  socialAttributes?: SocialAttribute;
  /** 工作履历数组，按时间倒序 - 后端可能不返回 */
  workExperiences?: WorkExperience[];
  /** 社会关系数组，如父母、配偶、子女等 - 后端可能不返回 */
  socialRelationships?: SocialRelationship[];
  /** 证件信息数组，如身份证、警官证等 - 后端可能不返回 */
  documentInfos?: DocumentInfo[];
  /** 风险预警数组，含预警级别、类型、描述等 - 后端可能不返回 */
  riskWarnings?: RiskWarning[];
  /** 涉警投诉数组，记录被投诉情况 - 后端可能不返回 */
  policeComplaints?: PoliceComplaint[];
  /** 纪律奖惩数组，含奖励与处分记录 - 后端可能不返回 */
  disciplineRewards?: DisciplineReward[];
  /** 培训记录数组，结构由后端动态返回 - 后端可能不返回 */
  trainings?: Training[];
  /** 人像图片地址数组，支持多张人脸照片 - 后端可能不返回 */
  portraits?: string[];
  /** 表彰奖励数组 - 后端可能不返回 */
  rewards?: Reward[];
  /** 投诉举报数组 - 后端可能不返回 */
  complaints?: Complaint[];
}

@Injectable({
  providedIn: 'root'
})
export class PoliceService {
  // 数据缓存
  private departmentCache: Map<string, { id: string; name: string }[]> = new Map();

  constructor(private http: HttpClient, private apiPaths: ApiPathsService) {}

  // 从后端加载标签元数据
  loadTagMetadata() {
    return this.http.get<any>(this.apiPaths.tags.root)
      .pipe(
        catchError(error => {
          console.error('加载标签元数据失败:', error);
          // 直接返回失败响应
          return of({
            success: false,
            data: []
          });
        })
      );
  }

  // 获取人员详情
  getPersonDetail(personId: string) {
    return this.http.get<any>(this.apiPaths.policePersonnel.byId(personId))
      .pipe(
        catchError(error => {
          console.error('获取人员详情失败:', error);
          return of({ success: false, data: null });
        })
      );
  }

  // 加载二级单位列表（全部公安单位）
  loadSecondaryUnits() {
    console.log('开始加载二级单位列表');
    const cacheKey = 'secondary_units';
    
    // 检查缓存
    if (this.departmentCache.has(cacheKey)) {
      console.log('从缓存加载二级单位');
      const departments = this.departmentCache.get(cacheKey)!;
      const unitOptions = departments.map((dept: any) => ({
        label: dept.name, // 显示部门名称
        value: dept.id // 使用部门ID作为value
      }));
      return of([{ label: '全部', value: '全部' }, ...unitOptions]);
    }
    
    console.log('API路径:', this.apiPaths.policePersonnel.departmentHierarchy.root);
    return this.http.get<any>(this.apiPaths.policePersonnel.departmentHierarchy.root)
      .pipe(
        catchError(error => {
          console.error('加载一级单位列表失败:', error);
          return of({ success: false, data: [] });
        })
      );
  }

  // 获取二级单位的子单位（用于递归处理）
  getSecondaryUnitChildren(primaryUnitId: string) {
    const secondaryApiUrl = this.apiPaths.policePersonnel.departmentHierarchy.children(primaryUnitId);
    console.log('请求二级单位的API路径:', secondaryApiUrl);
    
    return this.http.get<any>(secondaryApiUrl)
      .pipe(
        catchError(error => {
          console.error('加载二级单位列表失败:', error);
          return of({ success: false, data: [] });
        })
      );
  }

  // 加载三级单位列表（警种部门）
  loadTertiaryUnits(secondaryUnitId: string) {
    console.log('开始加载三级单位列表，二级单位ID:', secondaryUnitId);
    
    if (secondaryUnitId === '全部') {
      console.log('选择了"全部"二级单位，不加载三级单位');
      return of([{ label: '全部', value: '全部' }]);
    }
    
    const cacheKey = `children_${secondaryUnitId}`;
    
    // 检查缓存
    if (this.departmentCache.has(cacheKey)) {
      console.log('从缓存加载三级单位');
      const departments = this.departmentCache.get(cacheKey)!;
      const deptOptions = departments.map((dept: any) => ({
        label: dept.name, // 显示部门名称
        value: dept.id // 使用部门ID作为value
      }));
      return of([{ label: '全部', value: '全部' }, ...deptOptions]);
    }
    
    const apiUrl = this.apiPaths.policePersonnel.departmentHierarchy.children(secondaryUnitId);
    console.log('三级单位API路径:', apiUrl);
    
    return this.http.get<any>(apiUrl)
      .pipe(
        catchError(error => {
          console.error('加载三级单位列表失败:', error);
          return of({ success: false, data: [] });
        })
      );
  }

  // 加载民辅警人员列表 - 完善多条件搜索逻辑
  loadPolicePersonnel(params: Record<string, string>): Observable<any> {
  
    
    // 发送请求到后端API
    return this.http.get<any>(this.apiPaths.policePersonnel.root, { params })
      .pipe(
        // 确保响应包含success属性并标准化人员字段映射
        map(response => {
          console.log('原始API响应:', response);
          // 检查响应是否已包含success属性
          if (response && typeof response === 'object' && 'success' in response) {
            return response;
          }
          
          // 处理原始数据，确保字段映射正确
          let originalData = Array.isArray(response) ? response : (response?.items || response?.data || []);
          
          // 标准化人员字段，确保前端所需字段都存在
          const standardizedData = originalData.map((person: any) => {
            // 计算年龄函数
            const calculateAge = (birthDateStr: string): number => {
              if (!birthDateStr) return 0;
              const birthDate = new Date(birthDateStr);
              const today = new Date();
              let age = today.getFullYear() - birthDate.getFullYear();
              const monthDiff = today.getMonth() - birthDate.getMonth();
              if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
                age--;
              }
              return age;
            };
            
            // 标准化字段映射 - 使用实际数据，不再使用mock数据
            const safeId = person.id !== undefined && person.id !== null && person.id !== '' ? person.id : '';
            const safeName = person.name !== undefined && person.name !== null && person.name !== '' ? person.name : '';
            const safeGender = person.gender !== undefined && person.gender !== null && person.gender !== '' 
              ? person.gender 
              : (person.sex !== undefined && person.sex !== null && person.sex !== '' ? person.sex : '');
            const safeAge = person.age !== undefined && person.age !== null && person.age !== '' 
              ? Number(person.age) 
              : (calculateAge(person.birth_date || person.birthday || '') || 0);
            const safePoliceId = person.policeId !== undefined && person.policeId !== null && person.policeId !== '' 
              ? person.policeId 
              : (person.police_no !== undefined && person.police_no !== null && person.police_no !== '' ? person.police_no : '');
            const safeDepartment = person.department !== undefined && person.department !== null && person.department !== '' ? person.department : '';
            const safeUnit = person.unit !== undefined && person.unit !== null && person.unit !== '' ? person.unit : '';
            const safeLevelPath = person.levelPath !== undefined && person.levelPath !== null && person.levelPath !== '' ? person.levelPath : '';
            const safeRank = person.rank !== undefined && person.rank !== null && person.rank !== '' 
              ? person.rank 
              : (person.police_rank !== undefined && person.police_rank !== null && person.police_rank !== '' ? person.police_rank : '');
            const safePersonnelType = person.personnelType !== undefined && person.personnelType !== null && person.personnelType !== '' 
              ? person.personnelType 
              : (person.personnel_type === 1 ? '正式警' : person.personnel_type === 2 ? '辅警' : '');
            const safeEntryDate = person.entryDate !== undefined && person.entryDate !== null && person.entryDate !== '' 
              ? person.entryDate 
              : (person.entry_date !== undefined && person.entry_date !== null && person.entry_date !== '' ? person.entry_date : '');
            const safeEducation = person.education !== undefined && person.education !== null && person.education !== '' ? person.education : '';
            const safeTags = Array.isArray(person.tags) && person.tags.length > 0 ? person.tags : [];
            const safePosition = person.position !== undefined && person.position !== null && person.position !== '' ? person.position : '';
            const safePortraits = Array.isArray(person.portraits) && person.portraits.length > 0 ? person.portraits : [];
            const safeDepartmentId = person.departmentId !== undefined && person.departmentId !== null && person.departmentId !== '' 
              ? person.departmentId 
              : (person.department_id !== undefined && person.department_id !== null && person.department_id !== '' ? person.department_id : '');
            
            // 构建自然属性对象
            const naturalAttributes = person.naturalAttributes || {};
            const safeNativePlace = naturalAttributes?.nativePlace || '';
            
            return {
              ...person,
              // 核心字段映射 - 使用实际数据
              id: safeId,
              name: safeName,
              gender: safeGender,
              age: safeAge,
              policeId: safePoliceId,
              department: safeDepartment,
              unit: safeUnit,
              levelPath: safeLevelPath,
              rank: safeRank,
              personnelType: safePersonnelType,
              entryDate: safeEntryDate,
              education: safeEducation,
              tags: safeTags,
              position: safePosition,
              portraits: safePortraits,
              departmentId: safeDepartmentId
            };
          });
          
          // 如果没有success属性，则包装成符合前端期望的格式
          const formattedResponse = {
            success: true,
            data: standardizedData,
            total: response?.total || (originalData.length || 0),
            pageNum: response?.pageNum || 1,
            pageSize: response?.pageSize || (originalData.length || 15)
          };
          console.log('格式化API响应:', formattedResponse);
          return formattedResponse;
        }),
        catchError(error => {
          console.error('加载人员列表失败:', error);
          return of({
            success: false,
            data: [],
            total: 0,
            pageNum: 1,
            pageSize: 15
          });
        })
      );
  }

  // 构建查询参数
  buildQueryParams(
    selectedTertiaryUnit: string,
    selectedSecondaryUnitId: string,
    searchName: string,
    searchPoliceId: string,
    selectedStatus: string[],
    currentPage: number,
    pageSize: number
  ): Record<string, string> {
    const params: Record<string, string> = {};
    
    // 优先使用三级单位ID (使用新的参数名)
    if (selectedTertiaryUnit && selectedTertiaryUnit !== '全部') {
      params['tertiaryUnitId'] = selectedTertiaryUnit;
      console.log('添加三级单位筛选(tertiaryUnitId):', selectedTertiaryUnit);
    } 
    // 如果没有选择三级单位，则使用二级单位ID (使用新的参数名)
    else if (selectedSecondaryUnitId && selectedSecondaryUnitId !== '全部') {
      params['secondaryUnitId'] = selectedSecondaryUnitId;
      console.log('添加二级单位筛选(secondaryUnitId):', selectedSecondaryUnitId);
    }
    
    // 姓名搜索条件
    if (searchName.trim()) {
      params['name'] = searchName.trim();
      console.log('添加姓名筛选:', searchName.trim());
    }
    
    // 警号搜索条件 - 支持精确查询
    if (searchPoliceId.trim()) {
      params['policeId'] = searchPoliceId.trim();
      console.log('添加警号筛选:', searchPoliceId.trim());
    }
    
    // 人员类型搜索条件 - 支持多选
    if (selectedStatus && selectedStatus.length > 0 && 
        // 只有当不是同时选择全部类型时才添加筛选条件
        !(selectedStatus.length === 2 && selectedStatus.includes('正式警') && selectedStatus.includes('辅警'))) {
      // 转换为数字类型：正式警=1，辅警=0
      const personnelTypes = selectedStatus.map(status => 
        status === '正式警' ? 1 : status === '辅警' ? 0 : null
      ).filter(type => type !== null);
      
      if (personnelTypes.length > 0) {
        params['personnelType'] = personnelTypes.join(',');
        console.log('添加人员类型筛选:', selectedStatus.join(','));
      }
    }
    
    // 添加分页参数
    params['pageNum'] = currentPage.toString();
    params['pageSize'] = pageSize.toString();
    
    return params;
  }

  // 根据年龄计算出生日期
  calculateBirthDate(age: number): string {
    const currentYear = new Date().getFullYear();
    const birthYear = currentYear - age;
    return `${birthYear}-01-01`;
  }

  // 缓存部门数据
  cacheDepartmentData(key: string, data: { id: string; name: string }[]): void {
    this.departmentCache.set(key, data);
  }

  // 获取缓存的部门数据
  getCachedDepartmentData(key: string): { id: string; name: string }[] | undefined {
    return this.departmentCache.get(key);
  }
}