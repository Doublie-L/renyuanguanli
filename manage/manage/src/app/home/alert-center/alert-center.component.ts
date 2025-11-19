import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { FormsModule } from '@angular/forms';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { zhCN } from 'date-fns/locale';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzTabsModule, NzTabChangeEvent } from 'ng-zorro-antd/tabs';
import { NzStatisticModule } from 'ng-zorro-antd/statistic';
import { NzProgressModule } from 'ng-zorro-antd/progress';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { AlertCenterService, AlertItem, StatisticsData, RiskLevel, RiskStatus } from './alert-center.service';
import { AlertHandleModalComponent } from './alert-handle-modal/alert-handle-modal.component';
import { inject } from '@angular/core';



@Component({
  selector: 'app-alert-center',
  standalone: true,
  imports: [
    CommonModule,
    NzCardModule,
    NzTableModule,
    NzTagModule,
    NzButtonModule,
    NzPaginationModule,
    NzSelectModule,
    FormsModule,
    NzDatePickerModule,
    NzIconModule,
    NzEmptyModule,
    NzTabsModule,
    NzStatisticModule,
    NzProgressModule,
    NzGridModule,
    NzModalModule
  ],
  templateUrl: './alert-center.component.html',
  styleUrl: './alert-center.component.css'
})export class AlertCenterComponent {
  private alertService = inject(AlertCenterService);
  private message = inject(NzMessageService);
  private modalService = inject(NzModalService);
  
  // 当前用户信息
  currentUser: string = '当前用户'; // 实际应用中应从登录状态获取
  loading = false;
  alerts: AlertItem[] = [];
  historyAlerts: AlertItem[] = [];
  totalCount = 0; // 总条数，用于分页显示
  historyTotalCount = 0; // 历史预警总条数

  // 过滤条件
  levelFilter: string = '';
  statusFilter: string = '';
  dateRange: Date[] = [];

  // 历史预警过滤条件
  historyLevelFilter: string = '';
  historyStatusFilter: string = '';
  historyDateRange: Date[] = [];

  // 分页信息
  pageSize = 10;
  currentPage = 1;
  historyCurrentPage = 1;

  // 当前激活的标签页
  activeTab: string = 'alert-center';

  // 统计数据
  statistics: StatisticsData = {
    total: 0,
    unhandled: 0,
    processing: 0,
    resolved: 0,
    critical: 0,
    urgent: 0, // 添加紧急风险统计
    high: 0,
    medium: 0,
    low: 0,
    normal: 0, // 普通风险统计
    byDepartment: [] as { name: string; value: number }[],
    bySource: [] as { name: string; value: number }[],
    trend: [], // 趋势数据
    resolutionRate: 0 // 解决率指标
  };
  
  // 风险级别和状态数据
  riskLevels: RiskLevel[] = [];
  riskStatuses: RiskStatus[] = [];
  
  // 默认的级别和状态映射（作为回退方案）
  private defaultLevelMap: { [key: string]: { name: string; color: string } } = {
    'critical': { name: '紧急', color: 'red' },
    'high': { name: '高风险', color: 'orange' },
    'medium': { name: '一般', color: 'blue' },
    'low': { name: '低风险', color: 'green' },
    'normal': { name: '普通风险', color: 'default' }
  };
  
  private defaultStatusMap: { [key: string]: { name: string; color: string } } = {
    'unhandled': { name: '未处理', color: 'red' },
    'processing': { name: '处理中', color: 'orange' },
    'resolved': { name: '已解决', color: 'green' },
    'W1': { name: '待分配', color: 'orange' },
    'W2': { name: '待签收', color: 'blue' },
    'W3': { name: '处置中', color: 'processing' },
    'W4': { name: '待审核', color: 'cyan' },
    'W5': { name: '已完成', color: 'success' },
    'W6': { name: '待重新处置', color: 'error' }
  };

  // 初始化时加载预警数据
  ngOnInit(): void {
    // 先加载风险元数据，再加载预警数据和统计信息
    this.loadRiskMetadata().then(() => {
      this.loadAlerts();
      this.loadStatistics();
    });
  }
  
  // 加载风险级别和状态数据
  loadRiskMetadata(): Promise<void> {
    return new Promise((resolve) => {
      let completedRequests = 0;
      const totalRequests = 2;
      
      const checkCompletion = () => {
        completedRequests++;
        if (completedRequests >= totalRequests) {
          resolve();
        }
      };
      
      // 加载风险级别
      this.alertService.getRiskLevels().subscribe(response => {
        if (response.success && response.data) {
          this.riskLevels = response.data;
        }
        checkCompletion();
      }, () => checkCompletion()); // 确保错误情况下也能完成
      
      // 加载风险状态
      this.alertService.getRiskStatuses().subscribe(response => {
        if (response.success && response.data) {
          this.riskStatuses = response.data;
        }
        checkCompletion();
      }, () => checkCompletion()); // 确保错误情况下也能完成
    });
  }
  
  // 处理标签页切换
  tabChange(activeKey: string): void {
    this.activeTab = activeKey;
    if (this.activeTab === 'alert-center') {
      this.loadAlerts();
    } else if (this.activeTab === 'history') {
      this.loadHistoryAlerts();
    } else if (this.activeTab === 'statistics') {
      this.loadStatistics();
    }
  }

  // 加载预警数据
  loadAlerts(): void {
    this.loading = true;
    
    // 详细记录过滤条件的完整内容
    console.log('levelFilter完整内容:', this.levelFilter);
    console.log('statusFilter完整内容:', this.statusFilter);
    
    // 调用验证方法检查参数
    this.validateParams(this.levelFilter, this.statusFilter);
    
    // 构建查询参数 - 直接使用levelFilter和statusFilter的值
    // 修复：不再假设它们是数组，而是直接使用它们的值
    const levelValue = this.levelFilter && this.levelFilter.toString().trim() ? this.levelFilter.toString().trim() : undefined;
    const statusValue = this.statusFilter && this.statusFilter.toString().trim() ? this.statusFilter.toString().trim() : undefined;
    
    console.log('使用的level值:', levelValue);
    console.log('使用的status值:', statusValue);
    
    const params = {
      pageNum: this.currentPage,
      pageSize: this.pageSize,
      level: levelValue,
      status: statusValue,
      dateStart: this.dateRange.length === 2 ? this.formatDate(this.dateRange[0]) : undefined,
      dateEnd: this.dateRange.length === 2 ? this.formatDate(this.dateRange[1]) : undefined
    };
    
    console.log('发送预警查询请求，参数:', params);
    
    this.alertService.getAlerts(params)
      .subscribe(response => {
        this.loading = false;
        if (response.success && response.data) {
          this.alerts = response.data.map((item: any) => ({
            ...item,
            time: new Date(item.time)
          }));
          this.totalCount = response.total || 0;
        } else {
          this.alerts = [];
          this.totalCount = 0;
        }
      });
  }

  // 加载历史预警数据
  loadHistoryAlerts(): void {
    this.loading = true;
    
    // 详细记录过滤条件的完整内容
    console.log('historyLevelFilter完整内容:', this.historyLevelFilter);
    console.log('historyStatusFilter完整内容:', this.historyStatusFilter);
    
    // 调用验证方法检查参数
    this.validateParams(this.historyLevelFilter, this.historyStatusFilter);
    
    // 构建查询参数 - 直接使用historyLevelFilter和historyStatusFilter的值
    // 修复：不再假设它们是数组，而是直接使用它们的值
    const levelValue = this.historyLevelFilter && this.historyLevelFilter.toString().trim() ? this.historyLevelFilter.toString().trim() : undefined;
    const statusValue = this.historyStatusFilter && this.historyStatusFilter.toString().trim() ? this.historyStatusFilter.toString().trim() : undefined;
    
    console.log('使用的历史预警level值:', levelValue);
    console.log('使用的历史预警status值:', statusValue);
    
    const params = {
      pageNum: this.historyCurrentPage,
      pageSize: this.pageSize,
      level: levelValue,
      status: statusValue,
      dateStart: this.historyDateRange.length === 2 ? this.formatDate(this.historyDateRange[0]) : undefined,
      dateEnd: this.historyDateRange.length === 2 ? this.formatDate(this.historyDateRange[1]) : undefined,
      history: 'true'
    };
    
    console.log('发送历史预警查询请求，参数:', params);
    
    this.alertService.getAlerts(params)
      .subscribe(response => {
        this.loading = false;
        if (response.success && response.data) {
          this.historyAlerts = response.data.map((item: any) => ({
            ...item,
            time: new Date(item.time)
          }));
          this.historyTotalCount = response.total || 0;
        }
      });
  }

  // 加载统计数据
  loadStatistics(): void {
    this.loading = true;
    this.alertService.getStatistics()
      .subscribe(response => {
        this.loading = false;
        if (response.success && response.data) {
          this.statistics = response.data;
          console.log('统计数据已加载，包括趋势数据:', this.statistics.trend?.length || 0, '条');
          console.log('解决率指标:', this.statistics.resolutionRate?.toFixed(2) + '%' || '0%');
        }
      });
  }

  // 获取当前页的预警列表
  get currentPageAlerts(): AlertItem[] {
    // 由于后端已处理分页，这里直接返回所有数据
    return this.alerts;
  }

  // 获取当前页的历史预警列表
  get currentPageHistoryAlerts(): AlertItem[] {
    return this.historyAlerts;
  }

  // 处理预警（显示工单处理弹窗）
  handleAlert(id: string): void {
    console.log('点击了处理按钮，开始打开弹窗，预警ID:', id);
    
    // 查找对应的预警信息
    let alert = this.alerts.find(a => a.id === id);
    if (!alert) {
      // 如果在当前预警中找不到，尝试在历史预警中查找
      alert = this.historyAlerts.find(a => a.id === id);
      if (!alert) {
        this.message.error('未找到预警信息');
        return;
      }
    }
    
    console.log('找到预警信息:', alert);
    
    // 打开工单处理弹窗 - 修改为正确的配置
    try {
      const modalRef = this.modalService.create({
        nzTitle: '预警详情',
        nzContent: AlertHandleModalComponent,
        // 使用正确的方式传递参数
        nzData: {
          alert: alert,
          currentUser: this.currentUser,
          // 传递用户角色（这里简化处理，实际应从登录状态获取）
          userRole: this.currentUser?.includes('管理员') ? 'SA' : 'IA'
        },
        nzWidth: '80%',
        nzFooter: null,
        nzClosable: true,
        nzMaskClosable: false
      });
      
      console.log('模态框已创建:', modalRef);
      
      // 监听模态框关闭事件，获取工单处理结果
      modalRef.afterClose.subscribe((result: any) => {
        console.log('模态框关闭，返回结果:', result);
        if (result && result.success) {
          // 使用从模态框返回的状态，不再硬编码
          const nextStatus = result.workOrderData?.status;
          if (nextStatus) {
            console.log('更新预警状态为:', nextStatus);
            
            // 更新本地状态显示
            this.updateLocalAlertStatus(id, nextStatus);
            
            // 记录工单信息（实际应用中应保存到数据库）
            console.log('工单信息:', result.workOrderData);
            
            // 根据状态显示不同的成功消息
            const statusText = this.getStatusInfo(nextStatus).name;
            this.message.success(`工单已提交，预警已更新为${statusText}`);
          }
        }
      });
    } catch (error) {
      console.error('打开模态框时出错:', error);
      this.message.error('打开处理弹窗失败，请重试');
    }
  }
  
  // 审核预警（专门用于SA审核功能）
  auditAlert(id: string): void {
    console.log('点击了审核按钮，开始审核流程，预警ID:', id);
    
    // 调用handleAlert方法打开弹窗，统一处理审核流程
    this.handleAlert(id);
  }
  
  // 更新本地预警状态
  private updateLocalAlertStatus(id: string, newStatus: string): void {
    // 首先尝试在当前预警中查找并更新
    const alert = this.alerts.find(a => a.id === id);
    if (alert) {
      alert.status = newStatus;
      return;
    }
    
    // 如果在当前预警中找不到，尝试在历史预警中查找并更新
    const historyAlert = this.historyAlerts.find(a => a.id === id);
    if (historyAlert) {
      historyAlert.status = newStatus;
    }
    
    // 重新加载数据以确保显示最新状态
    if (this.activeTab === 'alert-center') {
      this.loadAlerts();
    } else if (this.activeTab === 'history') {
      this.loadHistoryAlerts();
    }
  }



  // 重置过滤条件
  resetFilters(): void {
    this.levelFilter = '';
    this.statusFilter = '';
    this.dateRange = [];
    this.currentPage = 1;
    this.loadAlerts();
  }
  
  // 测试方法：验证参数处理
  validateParams(level: any, status: any): void {
    console.log('验证参数 - level类型:', typeof level);
    console.log('验证参数 - status类型:', typeof status);
    
    if (Array.isArray(level)) {
      console.log('level是数组，完整内容:', level);
      if (level.length > 0) {
        const firstLevel = level[0];
        console.log('level数组第一个元素:', firstLevel);
        console.log('level数组第一个元素类型:', typeof firstLevel);
        console.log('level数组第一个元素长度:', firstLevel.toString().length);
      }
    } else {
      console.log('level不是数组，值为:', level);
    }
    
    if (Array.isArray(status)) {
      console.log('status是数组，完整内容:', status);
      if (status.length > 0) {
        const firstStatus = status[0];
        console.log('status数组第一个元素:', firstStatus);
        console.log('status数组第一个元素类型:', typeof firstStatus);
        console.log('status数组第一个元素长度:', firstStatus.toString().length);
      }
    } else {
      console.log('status不是数组，值为:', status);
    }
  }

  // 重置历史预警过滤条件
  resetHistoryFilters(): void {
    this.historyLevelFilter = '';
    this.historyStatusFilter = '';
    this.historyDateRange = [];
    this.historyCurrentPage = 1;
    this.loadHistoryAlerts();
  }
  
  // 格式化日期为YYYY-MM-DD
  formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  
  // 页码变化时重新加载数据
  pageIndexChange(pageIndex: number): void {
    this.currentPage = pageIndex;
    this.loadAlerts();
  }

  // 历史预警页码变化
  historyPageIndexChange(pageIndex: number): void {
    this.historyCurrentPage = pageIndex;
    this.loadHistoryAlerts();
  }

  // 格式化时间
  formatTime(date: Date): string {
    return new Intl.DateTimeFormat('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }).format(date);
  }

  // 获取级别的中文名称和样式
  getLevelInfo(level: string): { name: string; color: string } {
    // 优先使用从API获取的级别数据
    if (this.riskLevels.length > 0) {
      const foundLevel = this.riskLevels.find(l => l.code === level);
      if (foundLevel) {
        return { name: foundLevel.name, color: foundLevel.color };
      }
    }
    // 如果API数据未加载或未找到，使用默认映射
    return this.defaultLevelMap[level] || { name: level, color: 'default' };
  }

  // 获取状态的中文名称和样式
  getStatusInfo(status: string): { name: string; color: string } {
    // 优先使用从API获取的状态数据
    if (this.riskStatuses.length > 0) {
      const foundStatus = this.riskStatuses.find(s => s.code === status);
      if (foundStatus) {
        return { name: foundStatus.name, color: foundStatus.color };
      }
    }
    // 如果API数据未加载或未找到，使用默认映射
    return this.defaultStatusMap[status] || { name: status, color: 'default' };
  }

  // 计算百分比
  getPercentage(value: number, total: number): number {
    if (total === 0) return 0;
    return Math.round((value / total) * 100);
  }

  // 创建新预警
  createAlert(): void {
    console.log('创建新预警');
    // 这里可以实现创建预警的逻辑，比如打开创建表单弹窗
    // 示例：
    // this.modalService.create({
    //   nzTitle: '创建风险预警',
    //   nzContent: AlertCreateModalComponent,
    //   nzWidth: '60%',
    //   nzFooter: null,
    //   nzClosable: true
    // }).afterClose.subscribe((result: any) => {
    //   if (result && result.success) {
    //     this.message.success('预警创建成功');
    //     this.loadAlerts();
    //   }
    // });
  }

  // 编辑预警
  editAlert(id: string): void {
    console.log('编辑预警，ID:', id);
    // 首先获取预警详情，然后打开编辑表单
    this.alertService.getAlertById(id).subscribe(response => {
      if (response.success && response.data) {
        // 这里可以实现编辑预警的逻辑，比如打开编辑表单弹窗
        console.log('获取到预警详情:', response.data);
        // 示例：
        // this.modalService.create({
        //   nzTitle: '编辑风险预警',
        //   nzContent: AlertEditModalComponent,
        //   nzWidth: '60%',
        //   nzFooter: null,
        //   nzClosable: true,
        //   nzData: { alert: response.data }
        // }).afterClose.subscribe((result: any) => {
        //   if (result && result.success) {
        //     this.message.success('预警更新成功');
        //     this.loadAlerts();
        //   }
        // });
      } else {
        this.message.error('获取预警详情失败');
      }
    });
  }

  // 删除预警
  deleteAlert(id: string): void {
    console.log('删除预警，ID:', id);
    // 弹出确认对话框
    this.modalService.confirm({
      nzTitle: '确认删除',
      nzContent: '确定要删除这条预警记录吗？此操作不可撤销。',
      nzOkText: '确认',
      nzOkType: 'primary',
      nzOkDanger: true,
      nzCancelText: '取消',
      nzOnOk: () => {
        this.alertService.deleteAlert(id).subscribe(response => {
          if (response.success) {
            this.message.success('预警删除成功');
            this.loadAlerts();
            this.loadStatistics();
          } else {
            this.message.error(response.message || '删除失败，请重试');
          }
        });
      }
    });
  }
}
