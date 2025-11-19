import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TagManagementService, Tag, TagCategory } from '../tag-management.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-tag-list',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './tag-list.component.html',
  styleUrl: './tag-list.component.css'
})
export class TagListComponent implements OnInit {
  tags: Tag[] = [];
  filteredTags: Tag[] = [];
  categories: TagCategory[] = [];
  newTag: Partial<Tag> = { name: '', color: '#4f46e5', description: '', categoryId: 0, sortOrder: 0 };
  editingTag: Tag | null = null;
  isAdding = false;
  isEditing = false;
  searchTerm: string = '';

  constructor(private tagManagementService: TagManagementService) { }

  ngOnInit(): void {
    this.loadCategories();
    this.loadTags();
    // 初始化filteredTags
    this.filteredTags = [...this.tags];
  }

  loadCategories(): void {
    this.tagManagementService.getTagCategories().subscribe(
      (response) => {
        this.categories = response.data || response;
      },
      (error) => {
        console.error('加载标签分类失败:', error);
      }
    );
  }

  loadTags(): void {
    this.tagManagementService.getTags().subscribe(
      (response) => {
        this.tags = response.data || response;
        this.filterTags();
      },
      (error) => {
        console.error('加载标签失败:', error);
        alert('加载标签失败');
      }
    );
  }

  filterTags(): void {
    if (!this.searchTerm) {
      this.filteredTags = [...this.tags];
      return;
    }
    
    const term = this.searchTerm.toLowerCase();
    this.filteredTags = this.tags.filter(tag => 
      tag.name.toLowerCase().includes(term) ||
      (tag.description && tag.description.toLowerCase().includes(term)) ||
      this.getCategoryName(tag.categoryId).toLowerCase().includes(term)
    );
  }

  startAdd(): void {
    this.isAdding = true;
    this.newTag = { name: '', color: '#4f46e5', description: '', categoryId: this.categories.length > 0 ? this.categories[0].id : 0, sortOrder: 0 };
  }

  cancelAdd(): void {
    this.isAdding = false;
    this.newTag = { name: '', color: '#4f46e5', description: '', categoryId: 0, sortOrder: 0 };
  }

  addTag(): void {
    if (!this.newTag.name || !this.newTag.categoryId) {
      alert('请输入标签名称并选择分类');
      return;
    }

    this.tagManagementService.addTag({
      name: this.newTag.name || '',
      color: this.newTag.color || '#4f46e5',
      description: this.newTag.description || '',
      categoryId: this.newTag.categoryId || 0,
      sortOrder: this.newTag.sortOrder || 0
    }).subscribe(
      () => {
        alert('添加标签成功');
        this.isAdding = false;
        this.loadTags();
      },
      (error) => {
        console.error('添加标签失败:', error);
        alert('添加标签失败');
      }
    );
  }

  startEdit(tag: Tag): void {
    this.editingTag = { ...tag };
    this.isEditing = true;
  }

  cancelEdit(): void {
    this.editingTag = null;
    this.isEditing = false;
  }

  saveEdit(): void {
    if (!this.editingTag || !this.editingTag.name || !this.editingTag.categoryId) {
      alert('请输入标签名称并选择分类');
      return;
    }

    this.tagManagementService.updateTag(this.editingTag.id, {
      name: this.editingTag.name,
      color: this.editingTag.color,
      description: this.editingTag.description,
      categoryId: this.editingTag.categoryId,
      sortOrder: this.editingTag.sortOrder || 0
    }).subscribe(
      () => {
        alert('更新标签成功');
        this.isEditing = false;
        this.editingTag = null;
        this.loadTags();
      },
      (error) => {
        console.error('更新标签失败:', error);
        alert('更新标签失败');
      }
    );
  }

  deleteTag(id: number): void {
    if (confirm('确定要删除这个标签吗？删除后相关的民警标签关联将会被移除。')) {
      this.tagManagementService.deleteTag(id).subscribe(
        () => {
          alert('删除标签成功');
        this.loadTags();
        },
        (error) => {
          console.error('删除标签失败:', error);
          alert('删除标签失败');
        }
      );
    }
  }

  getCategoryName(categoryId: number): string {
    const category = this.categories.find(c => c.id === categoryId);
    return category ? category.name : '未分类';
  }
}