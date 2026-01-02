'use client';

import { useState, useRef } from 'react';
import { Upload, Loader2 } from 'lucide-react';
import api from '@/lib/api';
import { toastError, toastSuccess } from '@/lib/toast';

interface ImageUploadButtonProps {
  onUploadComplete: (url: string) => void;
  className?: string;
  disabled?: boolean;
}

export default function ImageUploadButton({ 
  onUploadComplete, 
  className = '',
  disabled = false 
}: ImageUploadButtonProps) {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toastError('الرجاء اختيار ملف صورة صحيح');
      return;
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      toastError('حجم الملف كبير جداً. الحد الأقصى 10 ميجابايت');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await api.post('/upload/image', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const imageUrl = response.data?.url || response.data?.data?.url;
      if (imageUrl) {
        onUploadComplete(imageUrl);
        toastSuccess('تم رفع الصورة بنجاح');
      } else {
        throw new Error('لم يتم استلام رابط الصورة من الخادم');
      }
    } catch (error) {
      console.error('Image upload error:', error);
      const errorMessage = 
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message || 
        (error as { message?: string })?.message || 
        'فشل رفع الصورة';
      toastError(`فشل رفع الصورة: ${errorMessage}`);
    } finally {
      setUploading(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleButtonClick = () => {
    if (!disabled && !uploading) {
      fileInputRef.current?.click();
    }
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
        disabled={disabled || uploading}
      />
      <button
        type="button"
        onClick={handleButtonClick}
        disabled={disabled || uploading}
        className={`flex items-center justify-center p-2 rounded-md border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${className}`}
        title="رفع صورة"
      >
        {uploading ? (
          <Loader2 className="h-5 w-5 text-indigo-600 animate-spin" />
        ) : (
          <Upload className="h-5 w-5 text-indigo-600" />
        )}
      </button>
    </>
  );
}


