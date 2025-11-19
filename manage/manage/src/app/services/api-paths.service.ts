import { Injectable } from '@angular/core';

/**
 * API路径常量服务
 * 集中管理所有API端点路径，避免硬编码，便于维护
 */
@Injectable({
  providedIn: 'root'
})
export class ApiPathsService {
  // 标签相关API
  public readonly tags = {
    root: '/api/tags'
  };

  // 人员相关API
  public readonly policePersonnel = {
    root: '/api/police-personnel',
    units: '/api/police-personnel/units',
    departments: '/api/police-personnel/departments',
    byId: (id: string | number) => `/api/police-personnel/${id}`,
    departmentHierarchy: {
      root: '/api/police-personnel/department-hierarchy/root',
      children: (parentId: string | number) => `/api/police-personnel/department-hierarchy/children/${parentId}`
    }
  };

  // 用户管理API
  public readonly users = {
    root: '/api/users',
    byId: (id: string | number) => `/api/users/${id}`,
    resetPassword: (id: string | number) => `/api/users/${id}/reset-password`,
    unlock: (id: string | number) => `/api/users/${id}/unlock`
  };

  // 标签分类API
  public readonly tagCategories = {
    root: '/api/tag-categories',
    byId: (id: string | number) => `/api/tag-categories/${id}`
  };

  // 民警标签API
  public readonly policeTags = {
    root: '/api/police-tags',
    byId: (id: string | number) => `/api/police-tags/${id}`
  };
}