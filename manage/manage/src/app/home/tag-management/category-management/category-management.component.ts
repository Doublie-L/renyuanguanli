import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TagManagementService, TagCategory } from '../tag-management.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-category-management',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './category-management.component.html',
  styleUrl: './category-management.component.css'
})
export class CategoryManagementComponent implements OnInit {
  categories: TagCategory[] = [];
  newCategory: Partial<TagCategory> = { name: '', sortOrder: 0 };
  editingCategory: TagCategory | null = null;
  isAdding = false;
  isEditing = false;

  constructor(private tagManagementService: TagManagementService) { }

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.tagManagementService.getTagCategories().subscribe(
      (response: any) => {
        this.categories = response.data || response;
      },
      (error: any) => {
        console.error('加载标签分类失败:', error);
        alert('加载标签分类失败');
      }
    );
  }

  startAdd(): void {
    this.isAdding = true;
    this.newCategory = { name: '', sortOrder: 0 };
  }

  cancelAdd(): void {
    this.isAdding = false;
    this.newCategory = { name: '', sortOrder: 0 };
  }

  addCategory(): void {
    if (!this.newCategory.name) {
      alert('请输入分类名称');
      return;
    }

    this.tagManagementService.addTagCategory({
      name: this.newCategory.name || '',
      sortOrder: this.newCategory.sortOrder || 0
    }).subscribe(
      () => {
        alert('添加分类成功');
        this.isAdding = false;
        this.loadCategories();
      },
      (error: any) => {
        console.error('添加分类失败:', error);
        alert('添加分类失败');
      }
    );
  }

  startEdit(category: TagCategory): void {
    this.editingCategory = { ...category };
    this.isEditing = true;
  }

  cancelEdit(): void {
    this.editingCategory = null;
    this.isEditing = false;
  }

  saveEdit(): void {
    if (!this.editingCategory || !this.editingCategory.name) {
      alert('请输入分类名称');
      return;
    }

    this.tagManagementService.updateTagCategory(this.editingCategory.id, {
      name: this.editingCategory.name,
      sortOrder: this.editingCategory.sortOrder || 0
    }).subscribe(
      () => {
        alert('更新分类成功');
        this.isEditing = false;
        this.editingCategory = null;
        this.loadCategories();
      },
      (error: any) => {
        console.error('更新分类失败:', error);
        alert('更新分类失败');
      }
    );
  }

  deleteCategory(id: number): void {
    if (confirm('确定要删除这个分类吗？删除后相关的标签可能会受到影响。')) {
      this.tagManagementService.deleteTagCategory(id).subscribe(
        () => {
          alert('删除分类成功');
          this.loadCategories();
        },
        (error: any) => {
          console.error('删除分类失败:', error);
          alert('删除分类失败');
        }
      );
    }
  }
}