import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

// 后端返回的附件数据结构
export interface BackendAttachment {
  id: number;
  warning_id: number;
  file_name: string;
  file_path: string;
  file_size: number;
  file_type: string;
  uploader_id: number;
  upload_time: string;
  uploaderName?: string;
  downloadUrl?: string;
  previewUrl?: string;
}

// 前端使用的附件数据结构
export interface Attachment {
  id: string;
  fileName: string;
  fileUrl?: string;
  fileType: string;
  downloadUrl?: string;
  previewUrl?: string;
  fileSize?: number;
  uploaderName?: string;
  uploadTime?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AttachmentService {
  private apiUrl = '/api';

  constructor(private http: HttpClient) { }

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`,
    });
  }

  // 获取预警的附件列表
  getAttachments(warningId: string): Observable<Attachment[]> {
    return this.http.get<BackendAttachment[]>(
      `${this.apiUrl}/risk-warnings/${warningId}/attachments`,
      { headers: this.getHeaders() }
    ).pipe(
      // 转换后端数据结构为前端数据结构
      map(attachments => attachments.map(attach => ({
        id: attach.id.toString(),
        fileName: attach.file_name,
        fileType: attach.file_type,
        downloadUrl: attach.downloadUrl,
        previewUrl: attach.previewUrl,
        fileSize: attach.file_size,
        uploaderName: attach.uploaderName,
        uploadTime: attach.upload_time
      })))
    );
  }

  // 上传附件
  uploadAttachment(warningId: string, file: File, description?: string): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);
    if (description) {
      formData.append('description', description);
    }

    return this.http.post(
      `${this.apiUrl}/risk-warnings/${warningId}/attachments`,
      formData,
      { headers: this.getHeaders() }
    );
  }

  // 删除附件
  deleteAttachment(attachmentId: string): Observable<any> {
    return this.http.delete(
      `${this.apiUrl}/attachments/${attachmentId}`,
      { headers: this.getHeaders() }
    );
  }
}