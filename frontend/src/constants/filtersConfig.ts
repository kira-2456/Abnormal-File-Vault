import type { FileListParams } from '../types/file';

export type FilterFieldKey = keyof Omit<FileListParams, 'duplicates_only'>;

export interface FilterFieldConfig {
  key: FilterFieldKey;
  label: string;
  type: 'text' | 'number' | 'date';
  placeholder?: string;
  /** For date inputs: key of the other date field to use as min/max */
  dateBound?: { type: 'min' | 'max'; otherKey: 'date_after' | 'date_before' };
}

export const FILTER_FIELDS: FilterFieldConfig[] = [
  { key: 'search', label: 'Search by name', type: 'text', placeholder: 'Filename...' },
  { key: 'file_type', label: 'File type', type: 'text', placeholder: 'e.g. image/png' },
  { key: 'min_size', label: 'Min size (bytes)', type: 'number', placeholder: 'e.g. 1024' },
  { key: 'max_size', label: 'Max size (bytes)', type: 'number', placeholder: 'e.g. 1048576' },
  { key: 'date_after', label: 'Date from', type: 'date', dateBound: { type: 'max', otherKey: 'date_before' } },
  { key: 'date_before', label: 'Date to', type: 'date', dateBound: { type: 'min', otherKey: 'date_after' } },
];

export const DEFAULT_FILTERS: FileListParams = {
  search: '',
  file_type: '',
  min_size: '',
  max_size: '',
  date_after: '',
  date_before: '',
  duplicates_only: false,
};

export const FILTER_INPUT_CLASS =
  'w-full rounded border border-gray-300 px-2 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500';
