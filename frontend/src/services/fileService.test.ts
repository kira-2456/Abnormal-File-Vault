import axios from 'axios';
import { fileService } from './fileService';

jest.mock('axios', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    delete: jest.fn(),
    isAxiosError: jest.fn((err: unknown) => err && (err as { isAxiosError?: boolean }).isAxiosError === true),
  },
}));

const mockGet = axios.get as jest.Mock;
const mockPost = axios.post as jest.Mock;
const mockDelete = axios.delete as jest.Mock;

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

describe('fileService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getFiles', () => {
    const emptyPaginated = { count: 0, results: [], next: null, previous: null };

    it('calls GET /files/ with page params when params empty', async () => {
      mockGet.mockResolvedValue({ data: emptyPaginated });
      await fileService.getFiles({});
      const url = mockGet.mock.calls[0][0];
      expect(url).toMatch(new RegExp(`^${API_BASE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/files/`));
    });

    it('calls GET /files/?search=foo when search provided', async () => {
      mockGet.mockResolvedValue({ data: emptyPaginated });
      await fileService.getFiles({ search: 'foo' });
      expect(mockGet).toHaveBeenCalledWith(expect.stringContaining('search=foo'));
    });

    it('builds query string for multiple params', async () => {
      mockGet.mockResolvedValue({ data: emptyPaginated });
      await fileService.getFiles({
        search: 'test',
        file_type: 'pdf',
        min_size: 1024,
        duplicates_only: true,
      });
      const url = mockGet.mock.calls[0][0];
      expect(url).toContain('search=test');
      expect(url).toContain('file_type=pdf');
      expect(url).toContain('min_size=1024');
      expect(url).toContain('duplicates_only=true');
    });

    it('omits empty and false params from query', async () => {
      mockGet.mockResolvedValue({ data: emptyPaginated });
      await fileService.getFiles({
        search: '',
        file_type: 'pdf',
        duplicates_only: false,
      });
      expect(mockGet).toHaveBeenCalledWith(expect.stringContaining('file_type=pdf'));
    });

    it('returns paginated response', async () => {
      const payload = { count: 1, results: [{ id: '1', original_filename: 'a.txt', file_type: 'text/plain', size: 10, uploaded_at: '', file: '' }], next: null, previous: null };
      mockGet.mockResolvedValue({ data: payload });
      const result = await fileService.getFiles();
      expect(result).toEqual(payload);
      expect(result.results).toHaveLength(1);
    });
  });

  describe('getStorageStats', () => {
    it('calls GET /files/stats/', async () => {
      const stats = { total_files: 5, unique_files: 5, duplicate_entries: 0, total_size_bytes: 100, total_size_mb: 0, space_saved_bytes: 0, space_saved_mb: 0 };
      mockGet.mockResolvedValue({ data: stats });
      const result = await fileService.getStorageStats();
      expect(mockGet).toHaveBeenCalledWith(`${API_BASE}/files/stats/`);
      expect(result).toEqual(stats);
    });
  });

  describe('uploadFile', () => {
    it('posts FormData to /files/', async () => {
      const file = new File(['content'], 'doc.txt', { type: 'text/plain' });
      const response = { id: '1', original_filename: 'doc.txt', message: 'Uploaded' };
      mockPost.mockResolvedValue({ data: response });
      const result = await fileService.uploadFile(file);
      expect(mockPost).toHaveBeenCalledWith(
        `${API_BASE}/files/`,
        expect.any(FormData),
        expect.objectContaining({ headers: { 'Content-Type': 'multipart/form-data' } })
      );
      expect(result).toEqual(response);
    });
  });

  describe('deleteFile', () => {
    it('calls DELETE /files/:id/', async () => {
      mockDelete.mockResolvedValue({});
      await fileService.deleteFile('uuid-123');
      expect(mockDelete).toHaveBeenCalledWith(`${API_BASE}/files/uuid-123/`);
    });
  });

  describe('downloadFileById', () => {
    it('calls GET /files/:id/download/ with responseType blob and triggers download', async () => {
      const blob = new Blob(['data']);
      mockGet.mockResolvedValue({ data: blob });
      const createObjectURL = jest.fn(() => 'blob:mock');
      const revokeObjectURL = jest.fn();
      window.URL.createObjectURL = createObjectURL;
      window.URL.revokeObjectURL = revokeObjectURL;

      // @ts-ignore
      const appendChild = jest.spyOn(document.body, 'appendChild').mockImplementation(() => null);
      // @ts-ignore
      const removeChild = jest.spyOn(document.body, 'removeChild').mockImplementation(() => null);

      await fileService.downloadFileById('id-1', 'file.pdf');

      expect(mockGet).toHaveBeenCalledWith(`${API_BASE}/files/id-1/download/`, {
        responseType: 'blob',
      });
      expect(createObjectURL).toHaveBeenCalled();
      expect(appendChild).toHaveBeenCalled();
      expect(removeChild).toHaveBeenCalled();
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock');

      appendChild.mockRestore();
      removeChild.mockRestore();
    });
  });
});
