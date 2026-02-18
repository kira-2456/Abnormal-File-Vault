import axios from 'axios';
import type { File as FileType, FileListParams, PaginatedFileList, StorageStats, UploadResponse } from '../types/file';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

const MIN_LOADING_MS = 400;

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const buildQueryString = (params: FileListParams): string => {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== '' && value !== undefined && value !== null && value !== false) {
      searchParams.append(key, String(value));
    }
  });
  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}

export const fileService = {
  async uploadFile(
    file: globalThis.File,
    onProgress?: (percent: number) => void
  ): Promise<UploadResponse> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await axios.post<UploadResponse>(`${API_URL}/files/`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => {
        if (e.total != null && e.total > 0 && onProgress) {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      },
    });
    return response.data;
  },

  async getFiles(params?: FileListParams): Promise<PaginatedFileList> {
    const qs = params ? buildQueryString(params) : '';
    const [data] = await Promise.all([
      axios.get<PaginatedFileList>(`${API_URL}/files/${qs}`).then((r) => r.data),
      delay(MIN_LOADING_MS),
    ]);
    return data;
  },

  async getStorageStats(): Promise<StorageStats> {
    const response = await axios.get<StorageStats>(`${API_URL}/files/stats/`);
    return response.data;
  },

  async deleteFile(id: string): Promise<void> {
    await axios.delete(`${API_URL}/files/${id}/`);
  },

  /** Download by file ID (uses backend download action). */
  async downloadFileById(id: string, filename: string): Promise<void> {
    const response = await axios.get(`${API_URL}/files/${id}/download/`, {
      responseType: 'blob',
    });
    const blob = new Blob([response.data]);
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },
};
