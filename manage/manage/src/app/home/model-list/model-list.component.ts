import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { FormsModule } from '@angular/forms';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzEmptyModule } from 'ng-zorro-antd/empty';

interface ModelItem {
  id: number;
  name: string;
  type: 'classification' | 'regression' | 'clustering' | 'other';
  description: string;
  createdAt: Date;
  status: 'active' | 'inactive' | 'training' | 'deployed';
  accuracy: number;
  version: string;
  creator: string;
}

@Component({
  selector: 'app-model-list',
  standalone: true,
  imports: [
    CommonModule,
    NzCardModule,
    NzTableModule,
    NzTagModule,
    NzButtonModule,
    NzPaginationModule,
    NzSelectModule,
    NzInputModule,
    NzDatePickerModule,
    NzIconModule,
    FormsModule,
    NzModalModule,
    NzEmptyModule
  ],
  templateUrl: './model-list.component.html',
  styleUrl: './model-list.component.css',
  providers: [NzModalService]
})
export class ModelListComponent {
  // 模拟模型数据
  models: ModelItem[] = [
    {
      id: 1,
      name: '用户行为预测模型',
      type: 'classification',
      description: '基于用户历史行为数据的分类模型，用于预测用户行为',
      createdAt: new Date('2023-10-01'),
      status: 'deployed',
      accuracy: 0.92,
      version: 'v1.2.0',
      creator: '张三'
    },
    {
      id: 2,
      name: '销售预测模型',
      type: 'regression',
      description: '基于历史销售数据的回归模型，用于预测未来销售额',
      createdAt: new Date('2023-09-15'),
      status: 'active',
      accuracy: 0.88,
      version: 'v2.1.0',
      creator: '李四'
    },
    {
      id: 3,
      name: '客户分群模型',
      type: 'clustering',
      description: '基于客户特征数据的聚类模型，用于客户分群',
      createdAt: new Date('2023-08-20'),
      status: 'inactive',
      accuracy: 0.85,
      version: 'v1.0.0',
      creator: '王五'
    },
    {
      id: 4,
      name: '异常检测模型',
      type: 'other',
      description: '用于检测系统异常的模型',
      createdAt: new Date('2023-09-05'),
      status: 'training',
      accuracy: 0.90,
      version: 'v0.9.0',
      creator: '赵六'
    },
    {
      id: 5,
      name: '推荐系统模型',
      type: 'other',
      description: '基于协同过滤和内容推荐的混合推荐系统',
      createdAt: new Date('2023-10-15'),
      status: 'deployed',
      accuracy: 0.94,
      version: 'v3.0.0',
      creator: '孙七'
    }
  ];

  // 过滤条件
  searchKeyword = '';
  typeFilter: string[] = [];
  statusFilter: string[] = [];
  dateRange: Date[] = [];

  // 分页信息
  pageSize = 10;
  currentPage = 1;

  constructor(private modal: NzModalService) {}

  // 获取过滤后的模型列表
  get filteredModels(): ModelItem[] {
    let result = [...this.models];

    // 关键词搜索
    if (this.searchKeyword) {
      const keyword = this.searchKeyword.toLowerCase();
      result = result.filter(model => 
        model.name.toLowerCase().includes(keyword) || 
        model.description.toLowerCase().includes(keyword) ||
        model.creator.toLowerCase().includes(keyword)
      );
    }

    // 类型过滤
    if (this.typeFilter.length > 0) {
      result = result.filter(model => this.typeFilter.includes(model.type));
    }

    // 状态过滤
    if (this.statusFilter.length > 0) {
      result = result.filter(model => this.statusFilter.includes(model.status));
    }

    // 日期范围过滤
    if (this.dateRange.length === 2) {
      result = result.filter(model => 
        model.createdAt >= this.dateRange[0] && model.createdAt <= this.dateRange[1]
      );
    }

    // 按创建时间倒序排序
    result.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return result;
  }

  // 获取总页数
  get totalPages(): number {
    return Math.ceil(this.filteredModels.length / this.pageSize);
  }

  // 获取当前页的模型列表
  get currentPageModels(): ModelItem[] {
    const startIndex = (this.currentPage - 1) * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    return this.filteredModels.slice(startIndex, endIndex);
  }

  // 查看模型详情
  viewModelDetail(model: ModelItem): void {
    this.modal.info({
      nzTitle: '模型详情',
      nzContent: `
        <div class="model-detail">
          <div><strong>模型名称：</strong>${model.name}</div>
          <div><strong>模型类型：</strong>${this.getTypeName(model.type)}</div>
          <div><strong>模型描述：</strong>${model.description}</div>
          <div><strong>创建时间：</strong>${this.formatDate(model.createdAt)}</div>
          <div><strong>当前状态：</strong>${this.getStatusName(model.status)}</div>
          <div><strong>准确率：</strong>${(model.accuracy * 100).toFixed(2)}%</div>
          <div><strong>版本号：</strong>${model.version}</div>
          <div><strong>创建人：</strong>${model.creator}</div>
        </div>
      `,
      nzOkText: '确定'
    });
  }

  // 编辑模型
  editModel(model: ModelItem): void {
    this.modal.confirm({
      nzTitle: '编辑模型',
      nzContent: `您确定要编辑模型 "${model.name}" 吗？`,
      nzOkText: '确定',
      nzCancelText: '取消',
      nzOnOk: () => {
        // 这里可以添加编辑模型的逻辑
        console.log('编辑模型:', model);
      }
    });
  }

  // 删除模型
  deleteModel(id: number): void {
    const model = this.models.find(m => m.id === id);
    if (!model) return;
    
    this.modal.confirm({
      nzTitle: '删除模型',
      nzContent: `您确定要删除模型 "${model.name}" 吗？此操作不可恢复。`,
      nzOkText: '删除',
      nzCancelText: '取消',
      nzOkDanger: true,
      nzOnOk: () => {
        this.models = this.models.filter(m => m.id !== id);
      }
    });
  }

  // 重置过滤条件
  resetFilters(): void {
    this.searchKeyword = '';
    this.typeFilter = [];
    this.statusFilter = [];
    this.dateRange = [];
    this.currentPage = 1;
  }

  // 格式化日期
  formatDate(date: Date): string {
    return new Intl.DateTimeFormat('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(date);
  }

  // 获取类型的中文名称
  getTypeName(type: string): string {
    const typeMap = {
      'classification': '分类模型',
      'regression': '回归模型',
      'clustering': '聚类模型',
      'other': '其他模型'
    };
    return typeMap[type as keyof typeof typeMap] || type;
  }

  // 获取状态的中文名称和样式
  getStatusInfo(status: string): { name: string; color: string } {
    const statusMap = {
      'active': { name: '活跃', color: 'green' },
      'inactive': { name: '停用', color: 'default' },
      'training': { name: '训练中', color: 'blue' },
      'deployed': { name: '已部署', color: 'orange' }
    };
    return statusMap[status as keyof typeof statusMap] || { name: status, color: 'default' };
  }

  // 获取状态的中文名称
  getStatusName(status: string): string {
    return this.getStatusInfo(status).name;
  }
}
