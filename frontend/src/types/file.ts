export interface File {
  id: string;
  original_filename: string;
  file_type: string;
  size: number;
  uploaded_at: string;
  file: string;
  content_hash?: string | null;
  reference_count?: number;
}

export interface UploadResponse extends File {
  is_duplicate?: boolean;
  message?: string;
}

export interface StorageStats {
  total_files: number;
  unique_files: number;
  duplicate_entries: number;
  total_size_bytes: number;
  total_size_mb: number;
  space_saved_bytes: number;
  space_saved_mb: number;
}

export interface FileListParams {
  search?: string;
  file_type?: string;
  min_size?: string | number;
  max_size?: string | number;
  date_after?: string;
  date_before?: string;
  duplicates_only?: boolean | string;
  page?: number;
  page_size?: number;
}

export interface PaginatedFileList {
  count: number;
  next: string | null;
  previous: string | null;
  results: File[];
}
