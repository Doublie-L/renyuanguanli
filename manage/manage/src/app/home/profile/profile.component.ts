import { Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { NzCardModule } from 'ng-zorro-antd/card';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzTabsModule } from 'ng-zorro-antd/tabs'; // 用于顶部标题行
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzSpinModule } from 'ng-zorro-antd/spin'; // 添加 nz-spin 模块
import { NzPaginationModule } from 'ng-zorro-antd/pagination'; // 添加分页模块
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NzTableModule } from 'ng-zorro-antd/table';
import { ApiPathsService } from '../../services/api-paths.service';
import { PoliceService, PolicePerson, PersonDetail, TagMetadataMap, SelectOption } from './police.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
      CommonModule,
      FormsModule,
      NzCardModule,
      NzButtonModule,
      NzFormModule,
      NzInputModule,
      NzSelectModule,
      NzCheckboxModule,
      NzRadioModule,
      NzDatePickerModule,
      NzTagModule,
      NzTabsModule, // 用于顶部标题行
      NzEmptyModule,
      NzSpinModule, // 添加 nz-spin 模块
      NzPaginationModule,
      NzModalModule,
      NzTableModule
    ],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.less'
})
export class ProfileComponent implements OnInit {
  nzEmptyImage: string = ''; // Added for template binding
  // 筛选条件
  selectedSecondaryUnit: string = '全部'; // 二级单位（全部公安单位）
  selectedSecondaryUnitId: string = ''; // 存储选中的二级单位ID
  selectedTertiaryUnit: string = '全部'; // 三级单位（警种部门）
  searchName: string = '';
  // 姓名搜索模式相关代码已移除，因为后端只支持一种搜索方式
  searchPoliceId: string = '';
  selectedStatus: string[] = ['正式警', '辅警']; // 存储选中的人员类型
  isOfficialSelected: boolean = true; // 正式警选中状态
  isAuxiliarySelected: boolean = true; // 辅警选中状态
  loading: boolean = false;
  
  // 数据缓存已移至PoliceService中
  
  // 分页相关
  totalCount: number = 0;
  currentPage: number = 1;
  pageSize: number = 15;
  hasError: boolean = false; // 错误状态标志
  errorMessage: string = ''; // 错误信息
  noResults: boolean = false; // 无结果状态标志

  // 选项数据
  secondaryUnits: SelectOption[] = [{ label: '全部', value: '全部' }]; // 二级单位选项
  tertiaryUnits: SelectOption[] = [{ label: '全部', value: '全部' }]; // 三级单位选项

  // 人员数据
  allPersons: PolicePerson[] = [];
  filteredPersons: PolicePerson[] = [];
  currentPerson: PersonDetail | null = null;

  // 标签元数据
  tagMetadata: TagMetadataMap = {};
  tagsLoaded: boolean = false;

  // 详情弹窗模板引用
  @ViewChild('personDetailTemplate') personDetailTemplate?: TemplateRef<{}>;

  constructor(private policeService: PoliceService, private modal: NzModalService, private apiPaths: ApiPathsService) {}

  ngOnInit(): void {
    // 初始化数据
    this.loadSecondaryUnits();
    this.loadTertiaryUnits();
    this.loadTagMetadata();
    this.loadPolicePersonnel();
  }
  
  // 处理原生复选框变更事件
  onCheckboxChange(type: string, event: Event): void {
    const target = event.target as HTMLInputElement;
    const checked = target.checked;
    
    // 完全独立地更新对应的布尔状态
    if (type === '正式警') {
      this.isOfficialSelected = checked;
    } else if (type === '辅警') {
      this.isAuxiliarySelected = checked;
    }
    
    // 重建selectedStatus数组，只存储当前选中的类型
    this.selectedStatus = [];
    if (this.isOfficialSelected) {
      this.selectedStatus.push('正式警');
    }
    if (this.isAuxiliarySelected) {
      this.selectedStatus.push('辅警');
    }
    
    console.log('人员类型选择变更:', this.selectedStatus);
    // 重新加载人员数据
    this.loadPolicePersonnel();
  }
  
  // 保留旧方法以避免可能的引用问题，但不再使用
  onPersonnelTypeChange(type: string, checked: boolean): void {
    console.log('旧方法被调用', type, checked);
  }

  // 将人员类型数值映射为中文文本
  getPersonnelTypeText(type: string | number): string {
    if (type === 1 || type === '1' || type === '正式警') {
      return '民警';
    } else if (type === 0 || type === '0' || type === '辅警') {
      return '辅警';
    }
    return type.toString(); // 返回原值，避免意外错误
  }

  // 从后端加载标签元数据
  loadTagMetadata(): void {
    this.policeService.loadTagMetadata()
      .subscribe(response => {
        // 转换标签数组为TagMetadataMap格式
        const tagMap: TagMetadataMap = {};
        
        // 根据返回数据格式处理，可能直接是数组或在response.data中
        const tags = Array.isArray(response) ? response : (response.data || []);
        
        tags.forEach((tag: { name?: string; color?: string; description?: string; categoryName?: string }) => {
          if (tag.name) {
            tagMap[tag.name] = {
              color: tag.color || '#8c8c8c',
              description: tag.description || '',
              category: tag.categoryName || ''
            };
          }
        });
        
        this.tagMetadata = tagMap;
        this.tagsLoaded = true;
      });
  }

  // 获取荣誉类型标签（用于人员列表卡片）
  getRewardTags(tags: any[]): any[] {
    console.log('getRewardTags被调用，原始标签数据:', tags);
    if (!tags || !Array.isArray(tags)) {
      console.log('标签数据为空或不是数组，返回空数组');
      return [];
    }
    
    // 仅返回荣誉类型的标签（表彰奖励类型）
    const honorTags = tags.filter(tag => {
      const tagName = typeof tag === 'string' ? tag : (tag?.name || '');
      
      // 根据标签名称判断是否为荣誉类型
      const honorTagNames = [
        '个人嘉奖', '优秀公务员', '个人三等功', '先进工作者', '其他奖励'
      ];
      
      return honorTagNames.includes(tagName);
    });
    
    console.log('荣誉类型标签:', honorTags);
    return honorTags;
  }

  // 获取所有标签（用于个人详情页面左侧关键词标签区域）
  getAllTags(tags: any[]): any[] {
    console.log('getAllTags被调用，原始标签数据:', tags);
    if (!tags || !Array.isArray(tags)) {
      console.log('标签数据为空或不是数组，返回空数组');
      return [];
    }
    
    // 返回所有类型的标签
    const allTags = tags.filter(tag => {
      if (typeof tag === 'object' && tag !== null) {
        console.log('标签对象:', tag);
        return true;
      }
      // 如果是字符串（兼容旧数据），也返回
      console.log('标签为字符串:', tag);
      return true;
    });
    
    console.log('所有标签:', allTags);
    return allTags;
  }
  

  // 查看人员详情
  viewDetails(person: PolicePerson): void {
    this.loading = true;
    
    // 通过service调用后端API获取完整的人员详情数据
    this.policeService.getPersonDetail(person.id)
      .subscribe(response => {
        this.loading = false;
        if (response.success && response.data) {
          this.currentPerson = response.data;
          
          // 打开详情弹窗
          this.modal.create({
            nzTitle: `${person.name} 个人详情`,
            nzContent: this.personDetailTemplate,
            nzWidth: '80%',
            nzCentered: true,
            nzFooter: null,
            nzClosable: true,
            nzMaskClosable: false,
            nzKeyboard: true,
            nzOnCancel: () => {
              this.currentPerson = null;
            }
          });
        } else {
          this.hasError = true;
          this.errorMessage = '获取人员详情失败，请稍后重试';
        }
      });
  }

  // createPersonDetail方法已移除，不再使用模拟数据

  // calculateBirthDate方法已移至PoliceService中

  // 获取部门层级结构显示
  getDepartmentHierarchy(person: PersonDetail | PolicePerson): string {
    if (!person) {
      return '';
    }
    
    // 优先使用levelPath字段（完整的三级部门路径）
    if (person.levelPath) {
      return person.levelPath;
    }
    
    // 如果没有levelPath，使用传统的department和unit字段
    const department = person.department || '';
    const unit = person.unit || '';
    
    // 如果两个字段都有值，拼接为层级结构，使用|符号分割
    if (department && unit) {
      return `${department}|${unit}`;
    }
    
    // 如果只有部门字段，返回部门
    if (department) {
      return department;
    }
    
    // 如果只有单位字段，返回单位
    if (unit) {
      return unit;
    }
    
    // 如果都没有，返回默认值
    return '未知部门';
  }

  // 加载二级单位列表（全部公安单位）
  loadSecondaryUnits(): void {
    this.loading = true;
    this.policeService.loadSecondaryUnits()
      .subscribe(response => {
        // 如果返回的是选项数组（从缓存）
        if (Array.isArray(response)) {
          this.secondaryUnits = response;
          console.log('二级单位加载完成，共', this.secondaryUnits.length, '个选项');
          this.loading = false;
          return;
        }
        
        // 否则处理API响应
        console.log('一级单位API响应:', response);
        
        if (!response || !response.success || !Array.isArray(response.data) || response.data.length === 0) {
          this.loading = false;
          this.hasError = true;
          this.errorMessage = '未收到有效的一级单位数据';
          return;
        }
        
        // 获取第一个一级单位（通常是市局）
        const primaryUnit = response.data[0];
        console.log('获取到的一级单位:', primaryUnit.name);
        
        // 使用一级单位的ID请求二级单位数据
        this.policeService.getSecondaryUnitChildren(primaryUnit.id)
          .subscribe(secondaryResponse => {
            console.log('二级单位API响应:', secondaryResponse);
            this.loading = false;
            
            if (!secondaryResponse || !secondaryResponse.success || !Array.isArray(secondaryResponse.data)) {
              this.hasError = true;
              this.errorMessage = '未收到有效的二级单位数据';
              return;
            }
            
            // 这些是真正的二级单位数据
            const secondaryDepartments = secondaryResponse.data;
            
            // 缓存数据
            this.policeService.cacheDepartmentData('secondary_units', secondaryDepartments);
            
            const unitOptions = secondaryDepartments.map((dept: any) => ({
              label: dept.name, // 显示部门名称
              value: dept.id // 使用部门ID作为value
            }));
            this.secondaryUnits = [{ label: '全部', value: '全部' }, ...unitOptions];
            console.log('二级单位加载完成，共', this.secondaryUnits.length, '个选项');
          });
      }, (error: any) => {
        console.error('加载二级单位失败:', error);
        this.hasError = true;
        this.errorMessage = '加载单位列表失败';
        this.loading = false;
      });
  }

  // 加载三级单位列表（警种部门）
  loadTertiaryUnits(secondaryUnit: string = '全部'): void {
    console.log('开始加载三级单位列表，二级单位:', secondaryUnit);
    // 重置三级单位
    this.tertiaryUnits = [{ label: '全部', value: '全部' }];
    this.selectedTertiaryUnit = '全部';
    this.hasError = false; // 清除之前的错误状态
    this.errorMessage = '';
    
    if (secondaryUnit === '全部') {
      console.log('选择了"全部"二级单位，不加载三级单位');
      // 确保当二级单位为'全部'时，selectedSecondaryUnitId被重置为空
      this.selectedSecondaryUnitId = '';
      return;
    }
    
    console.log('选中的二级单位ID:', secondaryUnit);
    this.selectedSecondaryUnitId = secondaryUnit;
    
    this.loading = true; // 添加loading状态
    
    // 使用服务加载三级单位
    this.policeService.loadTertiaryUnits(secondaryUnit)
      .subscribe(response => {
        // 如果返回的是选项数组（从缓存）
        if (Array.isArray(response)) {
          this.tertiaryUnits = response;
          console.log('三级单位加载完成，共', this.tertiaryUnits.length, '个选项');
          this.loading = false;
          // 从缓存加载完成后，重新加载人员列表
          this.loadPolicePersonnel();
          return;
        }
        
        // 否则处理API响应
        console.log('三级单位API响应:', response);
        this.loading = false; // 完成时重置loading状态
        
        if (!response || !response.success || !Array.isArray(response.data)) {
          this.hasError = true;
          this.errorMessage = '未收到有效的三级单位数据';
          return;
        }
        
        // 缓存数据
        this.policeService.cacheDepartmentData(`children_${secondaryUnit}`, response.data);
        
        // 转换为选项格式
        const deptOptions = response.data.map((dept: any) => ({
          label: dept.name, // 显示部门名称
          value: dept.id    // 使用部门ID作为值
        }));
        
        // 添加到三级单位列表
        this.tertiaryUnits = [{ label: '全部', value: '全部' }, ...deptOptions];
        console.log('三级单位加载完成，共', this.tertiaryUnits.length, '个选项');
        
        // 如果没有下级部门，显示提示信息
        if (response.data.length === 0) {
          this.hasError = false;
          // 可以在这里添加一个特殊的提示，表明该单位没有下级部门
        }
        
        // 三级单位加载完成后，重新加载人员列表，使用更新后的三级单位值
        this.loadPolicePersonnel();
      }, error => {
        console.error('加载三级单位失败:', error);
        this.hasError = true;
        this.errorMessage = '加载三级单位列表失败';
        this.loading = false;
      });
  }

  // 加载民辅警人员列表 - 完善多条件搜索逻辑
  loadPolicePersonnel(): void {
    // 验证搜索参数
    if (!this.validateSearchParams()) {
      return;
    }

    this.loading = true;
    this.hasError = false;
    this.errorMessage = '';
    this.noResults = false; // 重置无结果状态

    // 使用service中的buildQueryParams方法构建正确的查询参数
    const queryParams = this.policeService.buildQueryParams(
      this.selectedTertiaryUnit,
      this.selectedSecondaryUnitId, // 传递二级单位ID而不是名称
      this.searchName,
      this.searchPoliceId,
      this.selectedStatus,
      this.currentPage,
      this.pageSize
    );
    console.log('构建的查询参数:', queryParams);

    // 调用服务获取人员列表
    this.policeService.loadPolicePersonnel(queryParams)
      .subscribe((response: any) => {
        this.loading = false;
        // 添加类型保护检查，确保响应格式正确
        if (typeof response === 'object' && response !== null && 'success' in response) {
          if (response.success && Array.isArray(response.data)) {
            // 转换后端数据格式以匹配前端组件
            this.allPersons = response.data.map((person: any) => ({
              ...person,
              department: person.department || '',
              unit: person.unit || '',
              policeId: person.police_no || '' // 将后端的police_no映射到前端的policeId字段
            }));
            
            this.filteredPersons = [...this.allPersons];
            
            // 设置分页信息
            this.totalCount = response.total || 0;
            // 确保当前页码不超过总页数
            const totalPages = Math.ceil(this.totalCount / (response.pageSize || 15));
            // 重要：使用后端返回的实际页码，但如果后端返回的页码与请求的不一致，保持前端请求的页码
            const backendPageNum = response.pageNum || 1;
            if (backendPageNum !== this.currentPage && this.currentPage <= totalPages) {
              console.log(`后端返回页码(${backendPageNum})与请求页码(${this.currentPage})不一致，保持前端页码`);
            } else if (this.currentPage > totalPages) {
              // 如果当前页码超过总页数，调整到最后一页
              this.currentPage = totalPages;
              console.log(`当前页码超过总页数，调整到最后一页: ${this.currentPage}`);
            }
            this.pageSize = response.pageSize || 15;
            
            // 检查是否有搜索结果
            this.noResults = this.totalCount === 0;
            
            console.log(`分页信息 - 总数: ${this.totalCount}, 页码: ${this.currentPage}, 每页大小: ${this.pageSize}, 总页数: ${totalPages}`);
            
            if (this.noResults) {
              console.log('搜索完成，未找到匹配的记录');
            } else {
              console.log(`搜索完成，共找到 ${this.filteredPersons.length} 条记录，总计 ${this.totalCount} 条`);
            }
          } else {
            // 处理后端返回错误的情况
            this.hasError = true;
            this.noResults = false;
            this.errorMessage = response.message || '搜索失败，请稍后重试';
            this.filteredPersons = [];
            this.totalCount = 0;
          }
        } else {
          // 处理无效响应的情况
            this.hasError = true;
            this.noResults = false;
            this.errorMessage = '无效的服务器响应';
            this.filteredPersons = [];
            this.totalCount = 0;
        }
      }, error => {
        console.error('加载人员列表失败:', error);
        this.loading = false;
        this.hasError = true;
        this.errorMessage = '获取人员列表失败';
        this.noResults = false;
      });
      
  }

  // 参数验证方法
  private validateSearchParams(): boolean {
    // 重置错误状态
    this.hasError = false;
    this.errorMessage = '';
    
    // 警号验证：只能包含数字和字母，最大长度20
    if (this.searchPoliceId) {
      const policeIdPattern = /^[A-Za-z0-9]{1,20}$/;
      if (!policeIdPattern.test(this.searchPoliceId)) {
        this.hasError = true;
        this.errorMessage = '警号只能包含数字和字母，且长度不超过20位';
        return false;
      }
    }
    
    // 姓名验证：只能包含中文、英文和数字，最大长度50
    if (this.searchName) {
      const namePattern = /^[\u4e00-\u9fa5a-zA-Z0-9]{1,50}$/;
      if (!namePattern.test(this.searchName)) {
        this.hasError = true;
        this.errorMessage = '姓名只能包含中文、英文和数字，且长度不超过50位';
        return false;
      }
    }
    
    return true;
  }
  
  // 格式化日期
  formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // 搜索和筛选 - 完善搜索逻辑
  searchAndFilter(): void {
    // 重置为第一页，确保从第一页开始显示结果
    this.currentPage = 1;
    
    // 执行搜索前的验证和处理
    console.log('执行搜索，筛选条件:', {
      secondaryUnit: this.selectedSecondaryUnit,
      tertiaryUnit: this.selectedTertiaryUnit,
      name: this.searchName,
      policeId: this.searchPoliceId,
      status: this.selectedStatus
    });
    
    // 调用加载人员数据的方法，处理实际的搜索逻辑
    this.loadPolicePersonnel();
  }

  // 分页组件的总条数显示
  showTotalItems(total: number, range: [number, number]): string {
    return `${range[0]}-${range[1]} 共 ${total} 条`;
  }

  // 页码变化处理
  pageIndexChange(pageIndex: number): void {
    // 确保页码有效
    if (pageIndex > 0) {
      console.log(`页码变化处理 - 原页码: ${this.currentPage}, 新页码: ${pageIndex}`);
      this.currentPage = pageIndex;
      console.log('切换到页码:', pageIndex);
      this.loadPolicePersonnel();
    }
  }

  // 每页数量变化处理
  pageSizeChange(pageSize: number): void {
    // 确保页面大小有效
    if (pageSize > 0) {
      this.pageSize = pageSize;
      this.currentPage = 1; // 重置为第一页
      console.log('更改页面大小为:', pageSize, '，重置到第一页');
      this.loadPolicePersonnel();
    }
  }

  // 重置筛选条件
  resetFilters(): void {
    // 重置所有搜索和筛选条件
    this.selectedSecondaryUnit = '全部';
    this.selectedSecondaryUnitId = '';
    this.selectedTertiaryUnit = '全部';
    this.searchName = '';
    this.searchPoliceId = '';
    this.selectedStatus = ['正式警', '辅警'];
    
    // 重置状态标志
    this.hasError = false;
    this.errorMessage = '';
    this.noResults = false;
    
    // 重置分页
    this.currentPage = 1;
    
    // 重新加载三级单位和人员数据
    this.loadTertiaryUnits();
    this.loadPolicePersonnel();
  }
  
  // 测试方法已移除，因为搜索功能已简化



  // 获取标签对应的颜色
  getTagColor(tag: string): string {
    console.log('getTagColor被调用，标签名称:', tag, '元数据:', this.tagMetadata);
    if (this.tagMetadata && this.tagMetadata[tag] && this.tagMetadata[tag].color) {
      console.log('找到标签颜色:', this.tagMetadata[tag].color);
      return this.tagMetadata[tag].color;
    }
    console.log('未找到标签颜色，使用默认颜色');
    return '#8c8c8c'; // 默认灰色
  }

  // 获取标签对应的描述
  getTagDescription(tag: string): string {
    if (this.tagMetadata && this.tagMetadata[tag] && this.tagMetadata[tag].description) {
      return this.tagMetadata[tag].description;
    }
    return '该标签暂无详细描述信息';
  }

  // 返回本地头像文件路径
  getRandomAvatar(gender: string): string {
    // 直接返回本地downloaded-image.png文件路径
    return '/assets/outline/downloaded-image.png';
  }



  // 二级单位变化时更新三级单位列表
  onSecondaryUnitChange(secondaryUnit: string): void {
    console.log('二级单位变更:', secondaryUnit);
    this.selectedSecondaryUnit = secondaryUnit;
    // 当选择'全部'时，重置二级单位ID为空
    if (secondaryUnit === '全部') {
      this.selectedSecondaryUnitId = '';
    }
    // 清除之前的错误状态
    this.hasError = false;
    this.errorMessage = '';
    // 加载对应的三级单位，人员列表将在三级单位加载完成后重新加载
    this.loadTertiaryUnits(secondaryUnit);
    // 移除直接调用loadPolicePersonnel，避免使用旧的三级单位值
  }
}
