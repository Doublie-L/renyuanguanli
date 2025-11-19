import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

// 标签分类接口
export interface TagCategory {
  id: number;
  name: string;
  sortOrder: number;
  createTime?: string;
  createBy?: number;
}

// 标签接口
export interface Tag {
  id: number;
  name: string;
  color: string;
  description: string;
  categoryId: number;
  categoryName?: string;
  sortOrder: number;
  createTime?: string;
  createBy?: number;
}

// 民警标签关联接口
export interface PoliceTag {
  relationId: number;
  id: number;
  name: string;
  color: string;
  description: string;
  categoryId: number;
  categoryName: string;
  createBy: number;
  createTime: string;
  remark: string;
}

// 添加民警标签请求接口
export interface AddPoliceTagRequest {
  policeId: number;
  tagId: number;
  remark?: string;
}

@Injectable({
  providedIn: 'root'
})
export class TagManagementService {

  constructor(private http: HttpClient) { }

  // 标签分类相关API
  getTagCategories(): Observable<any> {
    return this.http.get('/api/tag-categories');
  }

  addTagCategory(category: Omit<TagCategory, 'id' | 'createTime' | 'createBy'>): Observable<any> {
    return this.http.post('/api/tag-categories', category);
  }

  updateTagCategory(id: number, category: Partial<TagCategory>): Observable<any> {
    return this.http.put(`/api/tag-categories/${id}`, category);
  }

  deleteTagCategory(id: number): Observable<any> {
    return this.http.delete(`/api/tag-categories/${id}`);
  }

  // 标签相关API
  getTags(): Observable<any> {
    return this.http.get('/api/tags');
  }

  addTag(tag: Omit<Tag, 'id' | 'createTime' | 'createBy' | 'categoryName'>): Observable<any> {
    return this.http.post('/api/tags', tag);
  }

  updateTag(id: number, tag: Partial<Tag>): Observable<any> {
    return this.http.put(`/api/tags/${id}`, tag);
  }

  deleteTag(id: number): Observable<any> {
    return this.http.delete(`/api/tags/${id}`);
  }

  // 民警标签相关API
  getPoliceTags(policeId: number): Observable<any> {
    return this.http.get(`/api/police-tags/${policeId}`);
  }

  addPoliceTag(request: AddPoliceTagRequest): Observable<any> {
    return this.http.post('/api/police-tags', request);
  }

  removePoliceTag(request: { policeId: number; tagId: number }): Observable<any> {
    return this.http.delete('/api/police-tags', { body: request });
  }
}