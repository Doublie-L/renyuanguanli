import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TagManagementService, PoliceTag, Tag } from '../tag-management.service';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';

// 民警信息接口
interface PoliceOfficer {
  id: number;
  name: string;
  policeNumber: string;
  departmentName?: string;
}

@Component({
  selector: 'app-police-tags',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './police-tags.component.html',
  styleUrl: './police-tags.component.css'
})
export class PoliceTagsComponent implements OnInit {
  policeOfficers: PoliceOfficer[] = [];
  selectedPoliceId: number | null = null;
  selectedPoliceName: string = '';
  policeTags: PoliceTag[] = [];
  allTags: Tag[] = [];
  availableTags: Tag[] = [];
  selectedTagId: number | null = null;
  remark: string = '';
  isLoading = false;

  constructor(
    private tagManagementService: TagManagementService,
    private http: HttpClient
  ) { }

  ngOnInit(): void {
    this.loadPoliceOfficers();
    this.loadAllTags();
  }

  loadPoliceOfficers(): void {
    this.isLoading = true;
    // 假设获取民警列表的API路径
    this.http.get('/api/police').subscribe(
      (response: any) => {
        this.policeOfficers = response.data || response;
        this.isLoading = false;
      },
      (error) => {
        console.error('加载民警列表失败:', error);
        this.isLoading = false;
        alert('加载民警列表失败');
      }
    );
  }

  loadAllTags(): void {
    this.tagManagementService.getTags().subscribe(
      (response) => {
        this.allTags = response.data || response;
        this.updateAvailableTags();
      },
      (error) => {
        console.error('加载标签列表失败:', error);
      }
    );
  }

  onPoliceSelect(): void {
    if (this.selectedPoliceId) {
      const police = this.policeOfficers.find(p => p.id === this.selectedPoliceId);
      this.selectedPoliceName = police ? police.name : '';
      this.loadPoliceTags();
    } else {
      this.selectedPoliceName = '';
      this.policeTags = [];
    }
  }

  loadPoliceTags(): void {
    if (!this.selectedPoliceId) return;

    this.isLoading = true;
    this.tagManagementService.getPoliceTags(this.selectedPoliceId).subscribe(
      (response) => {
        this.policeTags = response.data || response;
        this.updateAvailableTags();
        this.isLoading = false;
      },
      (error) => {
        console.error('加载民警标签失败:', error);
        this.isLoading = false;
        alert('加载民警标签失败');
      }
    );
  }

  updateAvailableTags(): void {
    // 过滤掉已经分配给该民警的标签
    const assignedTagIds = new Set(this.policeTags.map(tag => tag.id));
    this.availableTags = this.allTags.filter(tag => !assignedTagIds.has(tag.id));
  }

  addTagToPolice(): void {
    if (!this.selectedPoliceId || !this.selectedTagId) {
      alert('请选择民警和标签');
      return;
    }

    this.tagManagementService.addPoliceTag({
      policeId: this.selectedPoliceId,
      tagId: this.selectedTagId,
      remark: this.remark
    }).subscribe(
      () => {
        alert('添加标签成功');
        this.remark = '';
        this.selectedTagId = null;
        this.loadPoliceTags();
      },
      (error) => {
        console.error('添加标签失败:', error);
        alert('添加标签失败: ' + (error.error?.message || '未知错误'));
      }
    );
  }

  removeTagFromPolice(tagId: number): void {
    if (!this.selectedPoliceId || !confirm('确定要移除这个标签吗？')) {
      return;
    }

    this.tagManagementService.removePoliceTag({
      policeId: this.selectedPoliceId,
      tagId: tagId
    }).subscribe(
      () => {
        alert('移除标签成功');
        this.loadPoliceTags();
      },
      (error) => {
        console.error('移除标签失败:', error);
        alert('移除标签失败');
      }
    );
  }

  getPoliceName(policeId: number): string {
    const police = this.policeOfficers.find(p => p.id === policeId);
    return police ? police.name : '未知民警';
  }
}