import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzModalRef } from 'ng-zorro-antd/modal';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzTimelineModule } from 'ng-zorro-antd/timeline';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzUploadModule } from 'ng-zorro-antd/upload';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTabsModule } from 'ng-zorro-antd/tabs';
import { CommonModule, DatePipe } from '@angular/common';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzStepsModule } from 'ng-zorro-antd/steps';
import { NzMessageService } from 'ng-zorro-antd/message';
import { AlertCenterService } from '../alert-center.service';
import { UserManagementService } from '../../user-management/user-management.service';
import { AttachmentService, Attachment } from '../attachment.service';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

// 扩展原始AlertItem接口
interface AlertItem {
  id: string;
  workOrderStatus?: string;
  assigneeId?: string;
  status?: string;
  description?: string;
  department?: string;
  unit?: string;
  personName?: string;
  source?: string;
  level?: string;
  time?: Date | string;
  code?: string;
}

interface WorkOrderForm {
    handleMethod: string;
    handleContent: string;
    assignedTo: string;
    attachments: Attachment[];
  }

interface WorkOrderStatus {
  code: string;
  text: string;
  color: string;
  description: string;
}

// 任务历史记录接口
interface User {
  id: string;
  name: string;
  role: string;
}

interface TaskHistory {
    id: string;
    warningId: string;
    oldStatus?: string;
    newStatus: string;
    operatorId: string;
    operatorName: string;
    operateTime: Date;
    operation: string;
    remark?: string;
    attachments?: Attachment[];
  }

@Component({
  selector: 'app-alert-handle-modal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NzFormModule,
    NzInputModule,
    NzSelectModule,
    NzDatePickerModule,
    NzUploadModule,
    NzButtonModule,
    NzIconModule,
    NzSpinModule,
    NzTabsModule,
    NzTagModule,
    NzStepsModule,
    NzEmptyModule,
    NzTimelineModule
  ],
  providers: [DatePipe],
  templateUrl: './alert-handle-modal.component.html',
  styleUrls: ['./alert-handle-modal.component.scss']
})
export class AlertHandleModalComponent implements OnInit {
  alert!: AlertItem;
  currentUser?: User;
  activeTabIndex = 0; // 默认选中第一个选项卡（风险预警）
  userRole: 'SA' | 'IA' = 'IA'; // 默认为处理人员
  
  // 定义IA角色用户列表
  iaUsers: User[] = [];
  
  // 工单状态映射
  workOrderStatuses: Record<string, WorkOrderStatus> = {
    'W1': { code: 'W1', text: '待分配', color: 'orange', description: '工单已创建，等待管理员分配' },
    'W2': { code: 'W2', text: '待签收', color: 'blue', description: '工单已分配，等待处理人员签收' },
    'W3': { code: 'W3', text: '处置中', color: 'processing', description: '工单正在处理中' },
    'W4': { code: 'W4', text: '待审核', color: 'cyan', description: '工单处置完成，等待审核' },
    'W5': { code: 'W5', text: '已完成', color: 'success', description: '工单审核通过，已完成' },
    'W6': { code: 'W6', text: '待重新处置', color: 'error', description: '工单审核不通过，需要重新处置' }
  };
  
  // 工单状态步骤定义
  statusSteps = [
    { title: '待分配', description: '工单创建' },
    { title: '待签收', description: '工单分配' },
    { title: '处置中', description: '工单签收' },
    { title: '待审核', description: '处置完成' },
    { title: '已完成', description: '审核通过' },
    { title: '待重新处置', description: '审核不通过' }
  ];
  
  form: WorkOrderForm = {
    handleMethod: '',
    handleContent: '',
    assignedTo: '',
    attachments: []
  };
  
  // 任务历史记录列表
  taskHistories: TaskHistory[] = [];
  
  // 选中的历史记录，用于查看详情
  selectedHistory: TaskHistory | null = null;
  
  // 本地工单状态变量
  private _workOrderStatus: string = 'W1';
  // 用于调试的API响应数据
  apiResponseData: any = null;
  
  // 缓存是否是从W6退回重办的W3状态
  private _isReopenedW3Status: boolean = false;
  
  // 缓存当前用户是否为被分配人
  private _isAssignedUser: boolean | null = null;
  
  // 缓存当前状态和角色的组合，用于优化权限检查
  private _lastCachedStatus: string = '';
  private _lastCachedRole: string = '';
  
  // 缓存表单是否可见的结果
  private _isFormVisible: boolean = false;
  
  // 获取当前工单状态
  get workOrderStatus(): string {
    return this._workOrderStatus;
  }
  
  // 设置工单状态
  set workOrderStatus(status: string) {
    this._workOrderStatus = status;
    // 状态改变时重新计算是否是重开的W3状态
    this._updateReopenedStatusCache();
  }
  
  loading = false;
  
  // 获取处理方式选项（根据状态动态显示）
  getHandleMethods(): Array<{value: string, label: string}> {
    const status = this.workOrderStatus;
    
    // 不同状态下的处理方式选项
    if (status === 'W4') {
      // W4状态（待审核）：审核通过或不通过
      return [
        { value: 'approve', label: '审核通过' },
        { value: 'reject', label: '审核不通过' }
      ];
    } else if (status === 'W1') {
      // W1状态（待分配）：分配处理
      return [
        { value: 'assign', label: '分配处理' }
      ];
    } else {
      // 其他状态：标准处理方式
      return [
        { value: 'direct', label: '直接处理' },
        { value: 'assign', label: '分配处理' }
      ];
    }
  }
  
  // 处理方式选项（兼容旧代码）
  handleMethods = [
    { value: 'direct', label: '直接处理' },
    { value: 'assign', label: '分配处理' },
    { value: 'approve', label: '审核通过' },
    { value: 'reject', label: '审核不通过' }
  ];
  
  constructor(
    private modalRef: NzModalRef,
    private alertCenterService: AlertCenterService,
    private userManagementService: UserManagementService,
    private message: NzMessageService,
    private attachmentService: AttachmentService,
    private http: HttpClient
  ) {
    const data = this.modalRef.getConfig().nzData;
    if (data) {
      this.alert = data.alert;
      this.currentUser = data.currentUser || {};
      // 优先使用传入的userRole
      this.userRole = data.userRole || 'IA';
      // 初始化用户数据
      this.initializeUserData();
      // 统一设置工单状态
      this._workOrderStatus = this.alert.workOrderStatus || this.alert.status || 'W1';
    }
  }
  
  // 获取当前工单状态对象
  getCurrentStatus(): WorkOrderStatus {
    const statusCode = this._workOrderStatus;
    const baseStatus = this.workOrderStatuses[statusCode] || this.workOrderStatuses['W1'];
    
    // 如果是从W6退回重办的W3状态，返回修改后的状态对象
    if (statusCode === 'W3' && this._isReopenedW3Status) {
      return {
        ...baseStatus,
        text: '重新处置中',
        description: '退回重办'
      };
    }
    
    return baseStatus;
  }
  
  // 获取状态步骤索引
  getStatusStepIndex(): number {
    const status = this.workOrderStatus;
    // 根据状态代码映射到对应的步骤索引
    const statusIndexMap: Record<string, number> = {
      'W1': 0,
      'W2': 1,
      'W3': 2,
      'W4': 3,
      'W5': 4,
      'W6': 5
    };
    return statusIndexMap[status] !== undefined ? statusIndexMap[status] : 0;
  }
  
  // 更新重开状态缓存
  private _updateReopenedStatusCache(): void {
    // 当前状态必须是W3
    if (this._workOrderStatus !== 'W3' || !this.taskHistories || this.taskHistories.length === 0) {
      this._isReopenedW3Status = false;
      return;
    }
    
    // 查找最新的状态变更记录，看是否是从W6变更到W3
    for (let i = this.taskHistories.length - 1; i >= 0; i--) {
      const history = this.taskHistories[i];
      if (history.newStatus === 'W3' && history.oldStatus === 'W6') {
        this._isReopenedW3Status = true;
        return;
      }
      // 如果找到其他状态变更到W3的记录，且不是从W6来的，则返回false
      if (history.newStatus === 'W3') {
        this._isReopenedW3Status = false;
        return;
      }
    }
    
    this._isReopenedW3Status = false;
  }
  
  // 检查是否是从W6退回重办的W3状态
  isReopenedW3Status(): boolean {
    return this._isReopenedW3Status;
  }
  
  // 获取当前步骤的标题
  getStepTitle(stepIndex: number): string {
    if (stepIndex === 2 && this._workOrderStatus === 'W3' && this._isReopenedW3Status) {
      return '重新处置中';
    }
    return this.statusSteps[stepIndex].title;
  }
  
  // 获取当前步骤的描述
  getStepDescription(stepIndex: number): string {
    if (stepIndex === 2 && this._workOrderStatus === 'W3' && this._isReopenedW3Status) {
      return '退回重办';
    }
    return this.statusSteps[stepIndex].description;
  }
  
  // 检查当前用户是否是被分配的处理人员（带缓存优化）
  isAssignedUser(): boolean {
    // 如果缓存有效，直接返回缓存结果
    if (this._isAssignedUser !== null) {
      return this._isAssignedUser;
    }
    
    // 修复：当alert.assigneeId为undefined时的处理
    if (!this.alert.assigneeId) {
      this._isAssignedUser = false;
      return false;
    }
    
    const result = this.alert.assigneeId === this.currentUser?.id;
    // 缓存结果
    this._isAssignedUser = result;
    return result;
  }

  // 根据角色和状态判断是否显示表单（带缓存优化）
  shouldShowForm(): boolean {
    const status = this.workOrderStatus;
    const role = this.userRole;
    
    // 检查缓存是否有效
    if (this._lastCachedStatus === status && this._lastCachedRole === role) {
      // 如果缓存已存在，可以使用缓存的结果
      return this._isFormVisible;
    }
    
    // W2和W6状态特殊处理：只有被分配的IA用户才能操作
    let result: boolean;
    if ((status === 'W2' || status === 'W6') && role === 'IA') {
      result = this.isAssignedUser();
    } else {
      // 其他状态的权限控制
      const showFormPermissions: Record<string, Record<string, boolean>> = {
        'W1': {'SA': true, 'IA': false}, // W1-待分配：只有SA可以操作
        'W2': {'SA': false, 'IA': false}, // W2-待签收：IA的权限由isAssignedUser控制
        'W3': {'SA': false, 'IA': true},  // W3-处置中：只有IA可以操作
        'W4': {'SA': true, 'IA': false},  // W4-待审核：只有SA可以操作
        'W6': {'SA': false, 'IA': false}   // W6-重新处置：IA的权限由isAssignedUser控制
      };
      
      result = showFormPermissions[status]?.[role] || false;
    }
    
    // 更新缓存
    this._lastCachedStatus = status;
    this._lastCachedRole = role;
    this._isFormVisible = result;
    
    return result;
  }
  
  // 权限检查方法：根据用户角色和工单状态返回可用操作
  hasPermission(action: string): boolean {
    const status = this.workOrderStatus;
    const role = this.userRole;
    
    // 定义各角色在不同状态下的权限
    const permissions: Record<string, Record<string, string[]>> = {
      'SA': {
        'W1': ['分配', '查看'], // SA在待分配状态可以分配工单
        'W2': ['查看'],         // SA在待签收状态只能查看
        'W3': ['查看'],         // SA在处置中状态只能查看
        'W4': ['审核', '查看'], // SA在待审核状态可以审核
        'W5': ['查看'],         // SA在已完成状态只能查看
        'W6': ['查看']          // 修改：W6状态SA只能查看
      },
      'IA': {
        'W1': ['查看'],         // IA在待分配状态只能查看
        'W2': ['签收', '查看'], // IA在待签收状态可以签收
        'W3': ['处置', '查看'], // IA在处置中状态可以处置
        'W4': ['查看'],         // IA在待审核状态只能查看
        'W5': ['查看'],         // IA在已完成状态只能查看
        // 修改：W6状态IA的操作权限与W2保持一致，使用签收而不是重新处置
        'W6': ['签收', '查看']  // IA在重新处置状态可以签收
      }
    };
    
    const availableActions = permissions[role]?.[status] || [];
    return availableActions.includes(action);
  }
  
  // 获取当前用户可执行的操作列表
  getAvailableActions(): string[] {
    const permissions: string[] = [];
    if (this.hasPermission('分配')) permissions.push('分配');
    if (this.hasPermission('签收')) permissions.push('签收');
    if (this.hasPermission('处置')) permissions.push('处置');
    if (this.hasPermission('审核')) permissions.push('审核');
    // 移除'重新处置'操作，与W2保持一致使用'签收'
    // if (this.hasPermission('重新处置')) permissions.push('重新处置');
    if (this.hasPermission('监督')) permissions.push('监督');
    
    return permissions;
  }
  
  // 判断是否显示某个UI元素（使用缓存避免重复调用shouldShowForm）
  shouldShowElement(elementType: string): boolean {
    const status = this.workOrderStatus;
    const role = this.userRole;
    
    // 控制特定UI元素的显示逻辑
    const elementPermissions: Record<string, Record<string, boolean>> = {
      // 分配区域（只有SA在W1状态可以看到）
      'assignSection': {'SA': status === 'W1', 'IA': false},
      
      // 处理方式选择（根据角色和状态判断）
      'handleMethodSelect': {
        'SA': status === 'W4',
        // 修改：W6状态不显示处理方式选择
        'IA': this.shouldShowForm() && role === 'IA' && status === 'W3'
      },
      
      // 处理内容输入框
      'handleContentInput': {
        'SA': this.shouldShowForm() && role === 'SA', 
        // 修改：W6状态不显示处理内容输入框
        'IA': this.shouldShowForm() && role === 'IA' && status === 'W3'
      },
      

      
      // 处理人选择（只有SA在W1状态需要选择处理人）
      'assignedToSelect': {'SA': status === 'W1', 'IA': false}
    };
    
    const result = elementPermissions[elementType]?.[role] || false;
    return result;
  }
  
  // 获取提交按钮文本
  getSubmitButtonText(): string {
    const status = this.workOrderStatus;
    const role = this.userRole;
    
    const buttonTexts: Record<string, Record<string, string>> = {
      'W1': {'SA': '分配工单', 'IA': '查看'},
      'W2': {'SA': '查看', 'IA': '签收工单'},
      'W3': {'SA': '查看', 'IA': '提交处置'},
      'W4': {'SA': '审核工单', 'IA': '查看'},
      // 修改：W6状态按钮文本与W2保持一致
      'W6': {'SA': '查看', 'IA': '签收工单'}
    };
    
    const result = buttonTexts[status]?.[role] || '确定';
    return result;
  }
  
  // 获取被分配用户的姓名
  getAssignedUserName(): string {
    // 优先使用alert对象中可能存在的assigneeName字段
    const alertObj = this.alert as any;
    if (alertObj.assigneeName) {
      return alertObj.assigneeName;
    }
    
    // 从API响应数据中查找处理人员名称
    if (this.apiResponseData) {
      if (this.apiResponseData.assignee_name) {
        return this.apiResponseData.assignee_name;
      }
      if (this.apiResponseData.user_name) {
        return this.apiResponseData.user_name;
      }
    }
    
    if (this.alert.assigneeId) {
      const assigneeIdStr = String(this.alert.assigneeId);
      // 尝试精确匹配ID
      const assignedUser = this.iaUsers.find(user => user.id === assigneeIdStr);
      
      if (assignedUser) {
        return assignedUser.name;
      }
      
      // 如果找不到，尝试更宽松的匹配（处理可能的类型转换问题）
      const looseMatchUser = this.iaUsers.find(user => 
        String(user.id) === assigneeIdStr
      );
      
      if (looseMatchUser) {
        return looseMatchUser.name;
      }
      
      // 如果仍然找不到，检查是否有其他用户来源
      // 例如，检查当前用户是否就是被分配人
      if (this.currentUser && String(this.currentUser.id) === assigneeIdStr) {
        return this.currentUser.name;
      }
      
      // 最后才返回未知用户
      return '未知用户';
    }
    return '未分配';
  }

  // 加载IA用户列表 - 已弃用，使用initializeIAUsers替代
  private loadIaUsers(): void {
    // 现在直接调用initializeIAUsers获取真实数据
    this.initializeIAUsers();
  }

  // 获取用户权限提示信息
  getUserPermissionHint(): string {
    const status = this.workOrderStatus;
    const role = this.userRole;
    
    // W2状态特殊处理：根据是否是被分配用户显示不同提示
    if (status === 'W2' && role === 'IA') {
      if (this.isAssignedUser()) {
        return '请签收并处理工单';
      } else {
        // 找到被分配的用户信息
        const assignedUser = this.iaUsers.find(user => user.id === this.alert.assigneeId);
        const assignedUserName = assignedUser ? assignedUser.name : '指定处理人员';
        return `此工单已分配给${assignedUserName}处理`;
      }
    }
    
    const permissionHints: Record<string, Record<string, string>> = {
      'W1': {'SA': '您是安全管理员，可以分配工单', 'IA': '请等待安全管理员分配工单'},
      'W2': {'SA': '调查分析员需要签收此工单', 'IA': ''}, // IA的提示已在上面特殊处理
      'W3': {'SA': '请等待调查分析员完成处置', 'IA': '请尽快完成工单处置'},
      'W4': {'SA': '请审核工单处理结果', 'IA': '请等待安全管理员审核'},
      'W5': {'SA': '工单已完成，可查看完整记录', 'IA': '工单已完成，感谢您的处理'},
      'W6': {'SA': '请监督处理人员重新处置', 'IA': '请根据审核意见重新处置'}
    };
    
    return permissionHints[status]?.[role] || '请根据您的角色执行相应操作';
  }
  
  // 根据状态获取操作提示
  getActionHint(): string {
    const status = this.workOrderStatus;
    const role = this.userRole;
    
    const hints: Record<string, Record<string, string>> = {
      'W1': {
        'SA': '请分配工单给相关处理人员',
        'IA': '此工单尚未分配，请等待管理员操作'
      },
      'W2': {
        'SA': '处理人员需要签收此工单',
        'IA': '请及时签收并处理此工单'
      },
      'W3': {
        'SA': '工单正在处理中，请等待处理结果',
        'IA': '请尽快完成工单处理'
      },
      'W4': {
        'SA': '请审核工单处理结果',
        'IA': '请等待管理员审核处理结果'
      },
      'W5': {
        'SA': '工单已完成，可查看完整处理记录',
        'IA': '工单已完成，感谢您的处理'
      },
      'W6': {
        'SA': '请监督处理人员重新处置工单',
        // 修改：将提示文本改为与签收功能一致的文本
        'IA': '请签收工单并重新处理'
      }
    };
    
    return hints[status]?.[role] || '请根据工单状态进行相应操作';
  }
  
  // 创建一个方法来获取用户信息，避免重复代码
  private initializeUserData(): void {
    // 尝试从localStorage获取用户信息
    const userInfoStr = localStorage.getItem('userInfo');
    if (userInfoStr) {
      try {
        const userInfo = JSON.parse(userInfoStr);
        this.currentUser = {
          id: userInfo.id || '',
          name: userInfo.full_name || userInfo.username || '用户',
          role: userInfo.role || this.userRole
        };
        // 更新用户角色
        this.userRole = userInfo.role || this.userRole || 'IA';
        // 重置缓存
        this._isAssignedUser = null;
      } catch (error) {
        // 解析失败时显示错误提示
        this.message.error('解析用户信息失败，请重新登录');
        // 清除可能损坏的用户数据
        localStorage.removeItem('userInfo');
        this.currentUser = undefined;
        this._isAssignedUser = null;
      }
    } else {
      // 未找到用户信息时显示错误提示
      this.message.error('未找到用户信息，请重新登录');
      this.currentUser = undefined;
      this._isAssignedUser = null;
    }
  }
  
  ngOnInit(): void {
    // 优先使用workOrderStatus，如果不存在则使用status
    this._workOrderStatus = this.alert.workOrderStatus || this.alert.status || 'W1';
    
    // 初始化用户数据，确保使用最新的登录信息
    this.initializeUserData();
    
    // 初始化IA角色用户列表
    this.initializeIAUsers();
    
    // 使用新的API方法获取最新的预警详情
    if (this.alert && this.alert.id) {
      this.alertCenterService.getAlertById(this.alert.id).subscribe(
        (response: any) => {
          if (response.success && response.data) {
            // 保存原始API数据用于调试
            this.apiResponseData = response.data;
            
            // 字段映射：将API返回的字段映射到组件使用的字段名
            const apiData = response.data;
            this.alert = {
              // 基础信息映射
              id: apiData.id,
              code: apiData.warning_no || apiData.id,
              level: apiData.riskLevelName || apiData.risk_level || '未知级别',
              time: apiData.create_time || apiData.assign_time,
              source: apiData.source || '系统自动检测',
              description: apiData.description || '暂无详细描述',
              
              // 人员信息映射
              personName: apiData.police_name || '未知人员',
              department: apiData.departmentName || apiData.police_department || '未知部门',
              unit: '', // 可能需要从其他字段获取或设置为空
              
              // 工单状态映射
            assigneeId: apiData.assignee_id || apiData.assigneeId || apiData.assign_id,
            assigneeName: apiData.assignee_name || apiData.assigneeName,
            workOrderStatus: apiData.status || 'W1',
            status: apiData.status || 'W1',
              
              // 保留原始数据中的其他字段
              ...apiData
            };
            
            console.log('映射后的alert对象:', this.alert);
            // 重置缓存
            this._isAssignedUser = null;
            // 获取任务历史数据
            this.fetchTaskHistories();
            // 加载附件列表
            this.loadAttachments();
          }
        },
        (error: any) => {
          console.error('获取预警详情失败:', error);
          // 即使获取详情失败，仍尝试加载历史记录
          this.fetchTaskHistories();
        }
      );
    } else {
      // 如果没有有效的alert ID，直接加载历史记录
      this.fetchTaskHistories();
    }
    // 初始化时计算重开状态
    this._updateReopenedStatusCache();
  }
  
  // 获取用于上传组件的文件列表
  get uploadFileList(): any[] {
    if (!this.form.attachments || !Array.isArray(this.form.attachments)) {
      return [];
    }
    
    return this.form.attachments.map((attachment: Attachment, index: number) => ({
      uid: attachment.id || `temp_${index}_${Date.now()}`,
      name: attachment.fileName || 'unknown_file',
      status: 'done',
      url: attachment.downloadUrl || attachment.fileUrl,
      thumbUrl: attachment.previewUrl,
      originFileObj: null,
      response: attachment
    }));
  }

  // 加载附件
  loadAttachments(): void {
    if (!this.alert?.id) return;
    
    this.loading = true;
    this.attachmentService.getAttachments(this.alert.id).subscribe(
        (attachments: Attachment[]) => {
          this.loading = false;
          // 将获取到的附件数据赋值给表单附件列表
          if (!this.form) {
            this.form = { handleMethod: '', handleContent: '', assignedTo: '', attachments: [] };
          }
          this.form.attachments = attachments;
          
          // 同时更新选中的历史记录附件
          if (this.selectedHistory) {
            this.selectedHistory.attachments = attachments;
          }
        },
        (error: any) => {
          this.loading = false;
          console.error('加载附件失败:', error);
          this.message.error('加载附件失败，请稍后重试');
        }
      );
  }
  
  // 初始化IA角色用户列表
  private initializeIAUsers(): void {
    // 如果当前用户是IA角色，不调用users接口，只使用当前登录用户
    if (this.userRole === 'IA' && this.currentUser) {
      this.iaUsers = [{
        id: this.currentUser.id.toString(),
        name: this.currentUser.name,
        role: this.currentUser.role
      }];
      return;
    }
    
    // 非IA角色用户（如SA管理员）仍调用users接口获取完整的IA用户列表
    this.userManagementService.getUsers().subscribe(
      (response: any) => {
        // 保存API响应用于调试
        this.apiResponseData = response;
        // 处理不同格式的API响应
        let users: any[] = [];
        
        console.log('原始API响应:', response);
        
        if (Array.isArray(response)) {
          // 如果响应直接是用户数组
          users = response;
        } else if (response && response.success && response.data) {
          // 如果响应是包含success和data字段的对象
          // 处理data是数组或包含list的对象
          if (Array.isArray(response.data)) {
            users = response.data;
          } else if (response.data.list && Array.isArray(response.data.list)) {
            // 关键修复：处理data.list格式
            users = response.data.list;
            console.log('从data.list中提取用户数据，数量:', users.length);
          } else {
            users = [];
          }
        } else if (response && response.data && Array.isArray(response.data)) {
          // 如果响应只包含data字段
          users = response.data;
        } else if (response && response.list && Array.isArray(response.list)) {
          // 处理包含list和pagination字段的响应格式
          users = response.list;
        } else {
          // 如果API调用返回格式不符合预期，显示错误提示
          this.message.error('获取用户数据失败：返回格式不符合预期');
          users = [];
        }
        
        console.log('最终提取的用户数据数量:', users.length);
        
        // 记录原始数据用于调试
        console.log('获取到的用户数据:', users);
        
        // 检查第一个用户的字段结构，以便了解API返回的实际格式
        if (users.length > 0) {
          console.log('第一个用户的字段:', Object.keys(users[0]));
        }
        
        // 尝试使用不同的字段名查找IA角色的用户
        // 检查user.role、user.userRole、user.roles等可能的字段名
        const iaUsersRaw = users.filter(user => {
          // 尝试多种可能的角色字段名
          const roleField = user.role || user.userRole || user.roles;
          // 角色值可能是字符串或数组，需要灵活处理
          if (typeof roleField === 'string') {
            return roleField.toUpperCase() === 'IA';
          } else if (Array.isArray(roleField)) {
            return roleField.some(r => String(r).toUpperCase() === 'IA');
          }
          return false;
        });
        
        console.log('过滤出的IA用户数量:', iaUsersRaw.length);
        console.log('IA用户详细信息:', iaUsersRaw);
        
        // 映射用户数据，尝试不同的字段名
        this.iaUsers = iaUsersRaw
          .map(user => ({
            id: String(user.userId || user.id || user.user_id),
            name: user.realName || user.username || user.name || user.fullName || user.userName,
            role: user.role || 'IA'
          }));
          
        console.log('最终IA用户列表:', this.iaUsers);
          
        // 如果没有找到IA角色的用户，显示更详细的警告提示
        if (this.iaUsers.length === 0) {
          // 创建包含更多调试信息的提示
          const userCount = users.length;
          // 直接在组件中存储调试信息，以便在界面上显示
          const debugInfo = {
            totalUsers: userCount,
            responseKeys: Object.keys(response || {}),
            firstUserSample: users.length > 0 ? users[0] : null
          };
          // 将调试信息转换为字符串存储
          sessionStorage.setItem('iaUserDebugInfo', JSON.stringify(debugInfo));
          
          // 提供更详细的错误提示，指导用户如何查看调试信息
          this.message.warning(`未找到可用的调查分析员用户。获取到的总用户数: ${userCount}。调试信息已保存，请查看浏览器开发者工具中的Session Storage获取详细数据结构。`);
          
          // 直接尝试使用任何可能的用户，不管角色
          if (users.length > 0) {
            console.log('尝试使用所有用户而不考虑角色');
            this.iaUsers = users
              .map(user => ({
                id: String(user.userId || user.id || user.user_id || Math.random().toString(36).substr(2, 9)),
                name: user.realName || user.username || user.name || user.fullName || user.userName || `用户${Math.random().toString(36).substr(2, 4)}`,
                role: 'IA' // 强制设置为IA角色以便在界面上显示
              }));
            console.log('强制使用所有用户后的列表:', this.iaUsers);
          }
        }
      },
      (error: any) => {
        // 错误处理：显示错误提示而不是使用模拟数据
        this.message.error('获取用户数据失败：' + (error.message || '网络错误'));
        this.iaUsers = [];
      }
    );
  }
  
  // 从后端API获取任务历史数据
  private fetchTaskHistories(): void {
    this.alertCenterService.getRiskStatusHistory(this.alert.id).subscribe(
      (response: any) => {
        if (response.success && response.data && Array.isArray(response.data)) {
          // 转换后端数据格式为前端需要的TaskHistory格式
          this.taskHistories = response.data.map((item: any) => ({
            id: item.id.toString(),
            warningId: item.warning_id,
            oldStatus: item.old_status,
            newStatus: item.new_status,
            operatorId: item.operator_id.toString(),
            operatorName: item.operator_name,
            operateTime: new Date(item.operate_time),
            operation: this.getOperationText(item.old_status || '', item.new_status),
            remark: item.remark,
            // 添加附件信息，如果后端提供的话
            attachments: item.attachments || []
          }));
          
          // 按操作时间对历史记录进行排序，确保最新的记录在最后
          this.taskHistories.sort((a, b) => {
            return new Date(a.operateTime).getTime() - new Date(b.operateTime).getTime();
          });
          
          // 默认选中最后一次办理记录（最新的）
          if (this.taskHistories.length > 0) {
            this.selectedHistory = this.taskHistories[this.taskHistories.length - 1];
          }
          
          // 历史记录加载完成后更新重开状态缓存
          this._updateReopenedStatusCache();
        } else {
          // 如果后端没有数据或数据格式不正确，显示提示信息
          this.taskHistories = [];
          this.selectedHistory = null;
          // 更新缓存
          this._updateReopenedStatusCache();
        }
      },
      (error: any) => {
        // 错误处理，显示错误提示
        this.taskHistories = [];
        this.selectedHistory = null;
        // 更新缓存
        this._updateReopenedStatusCache();
      }
    );
  }
  
  // 获取任务历史记录的方法
  getTaskHistories(): void {
    this.fetchTaskHistories();
  }
  
  // 获取状态变更显示文本
  getStatusChangeText(history: TaskHistory): string {
    if (history.oldStatus && history.newStatus) {
      const oldStatusText = this.workOrderStatuses[history.oldStatus]?.text || history.oldStatus;
      const newStatusText = this.workOrderStatuses[history.newStatus]?.text || history.newStatus;
      return `从 ${oldStatusText} 变更为 ${newStatusText}`;
    } else {
      const statusText = this.workOrderStatuses[history.newStatus]?.text || history.newStatus;
      return `${statusText}`;
    }
  }
  
  // 获取历史记录的状态颜色
  getHistoryStatusColor(status: string): string {
    if (!status) return 'default';
    const statusConfig = this.workOrderStatuses[status];
    return statusConfig?.color || 'default';
  }
  
  // 获取历史记录的状态文本，根据流转路径显示不同的文本
  getHistoryStatusText(status: string): string {
    if (!status) return '';
    const statusConfig = this.workOrderStatuses[status];
    return statusConfig?.text || '';
  }
  
  // 获取增强的状态文本，用于在历史记录中显示
  getEnhancedStatusText(status: string, oldStatus?: string): string {
    // 对于W3状态，如果是从W6流转而来，则显示不同的文本
    if (status === 'W3' && oldStatus === 'W6') {
      return '待重新处理';
    }
    
    // 其他情况使用默认文本
    return this.getHistoryStatusText(status);
  }
  
  // 添加新的任务历史记录
  addTaskHistory(oldStatus: string, newStatus: string, remark?: string): void {
    const historyData = {
      warning_id: this.alert?.id || '',
      old_status: oldStatus,
      new_status: newStatus,
      operator_id: this.currentUser?.id,
      remark: remark || this.getOperationText(oldStatus, newStatus)
    };
    
    // 调用后端API添加状态历史记录
    this.alertCenterService.addRiskStatusHistory(historyData).subscribe(
      (response: any) => {
        if (response.success) {
          // 添加成功后，重新获取最新的历史记录列表
          this.fetchTaskHistories();
        }
      },
      (error: any) => {
        // 错误处理：即使添加历史记录失败，也不应该影响主要流程
      }
    );
  }
  
  // 根据当前状态和处理方式确定新状态
  getNewStatus(currentStatus: string, userRole: 'SA' | 'IA', handleMethod: string): string {
    // 状态流转逻辑：W1→W2→W3→W4→W5/W6→W3（修改：退回重办直接到W3处理阶段）
    switch (currentStatus) {
      case 'W1':
        // W1状态：SA分配处理人员
        return userRole === 'SA' ? 'W2' : 'W1';
        
      case 'W2':
        // W2状态：IA签收确认
        if (userRole === 'IA') {
          return 'W3';
        }
        // SA在W2状态可以进行特定操作，但不改变状态
        return 'W2';
        
      case 'W3':
        // W3状态：IA填写处置内容
        return userRole === 'IA' ? 'W4' : 'W3';
        
      case 'W4':
        // W4状态：SA审核通过/不通过
        if (userRole === 'SA') {
          // 根据处理方式判断是审核通过还是不通过
          return handleMethod === 'reject' ? 'W6' : 'W5';
        }
        return 'W4';
        
      case 'W6':
        // W6状态：IA重新处理
        // 修改：退回重办后直接到W3处理阶段，而不是W2
        return userRole === 'IA' ? 'W3' : 'W6';
        
      default:
        return currentStatus;
    }
  }
  
  // 获取操作文本描述
  getOperationText(oldStatus: string, newStatus: string): string {
    const operationMap: Record<string, Record<string, string>> = {
      '': {
        'W1': '创建风险预警工单'
      },
      'W1': {
        'W2': '分配工单给调查分析员'
      },
      'W2': {
        'W3': '调查分析员签收工单'
      },
      'W3': {
        'W4': '提交处置结果'
      },
      'W4': {
        'W5': '审核通过，工单完成',
        'W6': '审核不通过，退回重办'
      },
      'W6': {
        // 修改：操作描述改为直接到W3处理阶段
        'W3': '重新开始处置工单，直接到处理阶段'
      }
    };
    
    return operationMap[oldStatus]?.[newStatus] || '工单状态变更';
  }
  
  // 表单验证方法
  validateForm(): boolean {
    // 确保form对象已初始化
    if (!this.form) {
      this.form = { handleMethod: '', handleContent: '', assignedTo: '', attachments: [] };
    }
    
    const currentStatus = this.workOrderStatus;
    const role = this.userRole;
    
    // 不同状态下的表单验证规则
    switch (currentStatus) {
      case 'W1':
        // W1状态：SA分配处理人员，必须选择处理人
        if (role === 'SA' && !this.form.assignedTo) {
          alert('请选择处理人员');
          return false;
        }
        break;
        
      case 'W2':
      case 'W6':
        // W2和W6状态：IA签收确认，无需其他验证
        break;
        
      case 'W3':
        // W3状态：IA填写处置内容，必须填写处理方式、处理内容和预计完成时间
        if (role === 'IA') {
          if (!this.form.handleMethod) {
            alert('请选择处理方式');
            return false;
          }
          if (!this.form.handleContent?.trim()) {
            alert('请填写处理内容');
            return false;
          }
          // 不再需要验证预计完成时间
        }
        break;
        
      case 'W4':
        // W4状态：SA审核，必须选择审核结果
        if (role === 'SA' && !this.form.handleMethod) {
          alert('请选择审核结果');
          return false;
        }
        break;
    }
    
    return true;
  }
  
  handleSubmit(): void {
    // 确保form对象已初始化
    if (!this.form) {
      this.form = { handleMethod: '', handleContent: '', assignedTo: '', attachments: [] };
    }
    
    // 表单验证
    if (!this.validateForm()) {
      return;
    }
    
    this.loading = true;
    
    // 获取当前状态和角色
    const currentStatus = this.workOrderStatus;
    const role = this.userRole;
    
    // 使用getNewStatus方法确定下一个状态
    const nextStatus = this.getNewStatus(currentStatus, role as 'SA' | 'IA', this.form.handleMethod || '');

    // 确定操作类型
    let operationType = '';
    
    switch (currentStatus) {
      case 'W1':
        // W1状态：SA分配处理人员
        if (role === 'SA' && nextStatus === 'W2') {
          operationType = '分配';
        }
        break;
        
      case 'W2':
        // W2状态：IA签收确认
        if (role === 'IA' && nextStatus === 'W3') {
          operationType = '签收';
        }
        break;
        
      case 'W3':
        // W3状态：IA填写处置内容
        if (role === 'IA' && nextStatus === 'W4') {
          operationType = '处置';
        }
        break;
        
      case 'W4':
        // W4状态：SA审核通过/不通过
        if (role === 'SA') {
          operationType = this.form.handleMethod === 'reject' ? '审核不通过' : '审核通过';
        }
        break;
        
      case 'W6':
        // W6状态：IA重新处理
        if (role === 'IA' && nextStatus === 'W3') {
          // 修改：将操作类型改为"签收"，与W2状态保持一致
          operationType = '签收';
        }
        break;
    }
    
    // 不再手动添加任务历史记录
    // 因为updateAlertStatus()调用的后端API会自动创建状态历史记录
    // 这里保留操作备注的构建逻辑，但不直接调用API
    let operationRemark = '';
    if (currentStatus !== nextStatus && operationType) {
      // 构建更详细的操作描述
      operationRemark = this.form.handleContent || '';
      if (operationType && !operationRemark.includes(operationType)) {
        operationRemark = `${operationType}：${operationRemark}`;
      }
      
      // 如果是分配操作，添加处理人信息
      if (operationType === '分配' && this.form.assignedTo) {
        const assignedUser = this.iaUsers.find(user => user.id === this.form.assignedTo);
        if (assignedUser) {
          operationRemark += `，分配给：${assignedUser.name}`;
        }
      }
    }
    
    // 更新本地工单状态
    this.workOrderStatus = nextStatus;
    this.alert.status = nextStatus;
    
    // 处理分配人信息
    let assigneeId;
    if (nextStatus === 'W2' && this.form.assignedTo) {
      assigneeId = this.form.assignedTo;
    } else if (nextStatus === 'W6' || nextStatus === 'W3' || nextStatus === 'W4') {
      // 修复：W3、W4和W6状态应该保留原有的分配人信息
      assigneeId = this.alert.assigneeId;
    } else {
      assigneeId = undefined;
    }
    
    // 向后端API提交状态更新请求，包含操作备注
    this.alertCenterService.updateAlertStatus(this.alert.id, nextStatus, assigneeId, operationRemark).subscribe(
      (response: any) => {
        setTimeout(() => {
          this.loading = false;
          this.modalRef.close({
            success: true,
            workOrderData: {
              alertId: this.alert.id,
              status: nextStatus,
              ...this.form,
            },
          });
        }, 500);
      },
      (error: any) => {
        this.loading = false;
      }
    );
  }
  
  handleCancel(): void {
    this.modalRef.destroy();
  }
  
  // 选择历史记录查看详情
  selectHistory(history: TaskHistory): void {
    this.selectedHistory = history;
  }
  
  // 获取最后一次办理记录
  getLastHistoryRecord(): TaskHistory | null {
    if (this.taskHistories.length > 0) {
      return this.taskHistories[this.taskHistories.length - 1];
    }
    return null;
  }
  
  // 预览附件
  previewAttachment(attachment: Attachment): void {
    if (!attachment) {
      this.message.error('附件信息无效');
      return;
    }
    
    // 使用后端提供的previewUrl或downloadUrl
    if (attachment.previewUrl) {
      window.open(attachment.previewUrl as string, '_blank');
    } else if (attachment.downloadUrl) {
      // 如果没有previewUrl，则使用downloadUrl
      window.open(attachment.downloadUrl as string, '_blank');
    } else {
      this.message.error('无法预览附件，缺少预览信息');
    }
  }
  
  // 下载附件
  downloadAttachment(attachment: Attachment): void {
    if (!attachment) {
      this.message.error('附件信息无效');
      return;
    }
    
    if (attachment.downloadUrl) {
      // 直接使用后端提供的下载URL
      const link = document.createElement('a');
      link.href = attachment.downloadUrl as string;
      link.download = attachment.fileName || 'download';
      document.body.appendChild(link);
      link.click();
      // 立即移除link元素，避免内存泄漏
      setTimeout(() => {
        document.body.removeChild(link);
      }, 0);
    } else if (attachment.id) {
      // 如果只有id，构建下载URL
      const fileName = attachment.fileName || 'download';
      const link = document.createElement('a');
      // 使用API路径构建下载链接
      link.href = `/api/attachments/${attachment.id}/download`;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      // 立即移除link元素，避免内存泄漏
      setTimeout(() => {
        document.body.removeChild(link);
      }, 0);
    } else if (attachment && 'fileUrl' in attachment && (attachment as any).fileUrl) {
      // 最后尝试使用fileUrl
      const link = document.createElement('a');
      link.href = (attachment as any).fileUrl as string;
      link.download = attachment.fileName || 'download';
      document.body.appendChild(link);
      link.click();
      // 立即移除link元素，避免内存泄漏
      setTimeout(() => {
        document.body.removeChild(link);
      }, 0);
    } else {
      this.message.error('无法获取附件下载信息');
    }
  }
  
  // 判断文件是否为图片
  isImageFile(attachment: Attachment): boolean {
    return attachment.fileType.toLowerCase().startsWith('image/');
  }
  
  // 获取文件图标
  getFileIcon(attachment: Attachment): string {
    const fileType = attachment.fileType.toLowerCase();
    
    if (fileType.startsWith('image/')) return 'picture';
    if (fileType === 'application/pdf') return 'file-pdf';
    if (fileType.startsWith('application/msword') || fileType.includes('word')) return 'file-word';
    if (fileType.includes('excel') || fileType.includes('spreadsheetml')) return 'file-excel';
    if (fileType.includes('powerpoint') || fileType.includes('presentationml')) return 'file-ppt';
    if (fileType === 'text/plain') return 'file-text';
    
    // 默认图标
    return 'file';
  }
  
  // 处理文件选择和上传
  handleFileChange = (file: any): boolean => {
    if (!this.alert?.id) {
      this.message.error('请先保存预警信息');
      return false;
    }
    
    this.loading = true;
    
    // 调用附件服务上传文件，包含默认空描述
    // 提取File对象（NzUploadFile可能是包装对象）
    const actualFile = file.originFileObj || file;    
    this.attachmentService.uploadAttachment(this.alert.id, actualFile, '')
      .subscribe(
        (event: any) => {
          if (event && event.type === 1 && event.total) { // HttpEventType.UploadProgress
            const loaded = event.loaded || 0;
            const total = event.total || 1;
            const percentDone = Math.round((loaded * 100) / total);
            // 可以在这里更新上传进度
          } else if (event && event.type === 4 && event.body) { // HttpEventType.Response
            // 构造新附件对象
            const newAttachment: Attachment = {
              id: event.body?.id || '',
              fileName: event.body?.file_name || '',
              fileType: event.body?.file_type || '',
              fileSize: event.body?.file_size || 0,
              uploadTime: event.body?.upload_time || new Date().toISOString(),
              uploaderName: event.body?.uploader_name || '',
              downloadUrl: event.body?.downloadUrl || '',
              previewUrl: event.body?.previewUrl || ''
            };
            
            // 确保form和attachments已初始化
            if (!this.form) {
              this.form = { handleMethod: '', handleContent: '', assignedTo: '', attachments: [] };
            }
            if (!this.form.attachments) {
              this.form.attachments = [];
            }
            
            // 添加到附件列表
            this.form.attachments.push(newAttachment);
            this.message.success('文件上传成功');
          }
        },
        (error: any) => {
          this.loading = false;
          console.error('上传文件失败:', error);
          this.message.error('文件上传失败，请稍后重试');
        },
        () => {
          this.loading = false;
        }
      );
    
    // 阻止自动上传
    return false;
  }
}