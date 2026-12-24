-- Tách commit enum trước khi dùng giá trị mới trong bảng.
ALTER TYPE "MenuStatus" ADD VALUE 'NEEDS_CHANGES';
ALTER TYPE "MenuStatus" ADD VALUE 'PUBLISHED';
ALTER TYPE "AttendanceStatus" ADD VALUE 'NOT_MARKED';
