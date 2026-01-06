"use client";

import { useRef, useEffect } from 'react';
import { Editor } from '@tinymce/tinymce-react';
import type { Editor as TinyMCEEditorType } from 'tinymce';
import api from '../lib/api';

interface TinyMCEEditorProps {
  value: string;
  onChange: (content: string) => void;
  height?: number;
  apiKey?: string;
}

export default function TinyMCEEditor({ value, onChange, height = 600, apiKey: propApiKey }: TinyMCEEditorProps) {
  const editorRef = useRef<TinyMCEEditorType | null>(null);

  const handleEditorChange = (content: string) => {
    onChange(content);
  };

  // Update editor content when value prop changes externally
  useEffect(() => {
    if (editorRef.current && value !== editorRef.current.getContent()) {
      editorRef.current.setContent(value || '');
    }
  }, [value]);

  const handleImageUpload = (blobInfo: { blob: () => Blob; filename: () => string }, progress: (percent: number) => void): Promise<string> => {
    return new Promise((resolve, reject) => {
      const formData = new FormData();
      formData.append('file', blobInfo.blob(), blobInfo.filename());

      api
        .post('/upload/image', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total) {
              const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
              progress(percentCompleted);
            }
          },
        })
        .then((response) => {
          // API returns { url }, TinyMCE expects { location }
          const imageUrl = response.data?.url || response.data?.location;
          if (imageUrl) {
            resolve(imageUrl);
          } else {
            reject(new Error('Invalid response from server'));
          }
        })
        .catch((error) => {
          const errorMessage = error.response?.data?.message || error.message || 'فشل رفع الصورة';
          console.error('Image upload error:', {
            message: errorMessage,
            status: error.response?.status,
            statusText: error.response?.statusText,
          });
          reject(new Error(errorMessage));
        });
    });
  };

  // Get API key from prop, environment variable, or use undefined
  // To get a valid API key: https://www.tiny.cloud/auth/signup/
  const apiKey = propApiKey || process.env.NEXT_PUBLIC_TINYMCE_API_KEY;

  // Show warning if no API key is provided
  useEffect(() => {
    if (!apiKey && typeof window !== 'undefined') {
      console.warn(
        '⚠️ TinyMCE API key is missing. Please get a free API key from https://www.tiny.cloud/auth/signup/ and add it to .env.local as NEXT_PUBLIC_TINYMCE_API_KEY=your-key-here'
      );
    }
  }, [apiKey]);

  return (
    <div className="w-full">
      {!apiKey && (
        <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-md" dir="rtl">
          <p className="text-sm text-yellow-800">
            ⚠️ <strong>تحذير:</strong> مفتاح API الخاص بـ TinyMCE غير موجود. 
            للحصول على مفتاح مجاني، قم بزيارة{' '}
            <a 
              href="https://www.tiny.cloud/auth/signup/" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-blue-600 underline"
            >
              هنا
            </a>
            {' '}وأضفه في ملف .env.local
          </p>
        </div>
      )}
      <Editor
        apiKey={apiKey || undefined}
        onInit={(_evt, editor) => {
          editorRef.current = editor;
          // Ensure editor is not read-only
          editor.mode.set('design');
        }}
        value={value || ''}
        onEditorChange={handleEditorChange}
        init={{
          height: height,
          language: 'ar',
          directionality: 'rtl',
          menubar: true,
          plugins: [
            'advlist',
            'autolink',
            'lists',
            'link',
            'image',
            'charmap',
            'preview',
            'anchor',
            'searchreplace',
            'visualblocks',
            'code',
            'fullscreen',
            'insertdatetime',
            'media',
            'table',
            'code',
            'help',
            'wordcount',
            'directionality',
          ],
          toolbar:
            'undo redo | blocks | ' +
            'bold italic forecolor | alignleft aligncenter ' +
            'alignright alignjustify | bullist numlist outdent indent | ' +
            'removeformat | link image media table | code fullscreen | help',
          content_style: 'body { font-family: Arial, Helvetica, sans-serif; font-size: 16px; }',
          images_upload_handler: handleImageUpload,
          automatic_uploads: true,
          file_picker_types: 'image',
          image_advtab: true,
          image_title: true,
          image_description: true,
          image_caption: true,
          // Prevent automatic image dimension fetching for non-image URLs
          image_dimensions: false,
          // Only fetch dimensions for actual image URLs
          image_prepend_url: '',
          // Allow all image sources
          image_uploadtab: true,
          // Enable image resizing
          image_resize: true,
          // Allow external images
          allow_script_urls: true,
          // Convert URLs to relative/absolute
          convert_urls: false,
          // Enable image URL insertion via file picker
          file_picker_callback: (callback: (url: string, meta?: { alt?: string }) => void, _value: string, meta: { filetype?: string }) => {
            if (meta.filetype === 'image') {
              // Create file input for upload
              const fileInput = document.createElement('input');
              fileInput.setAttribute('type', 'file');
              fileInput.setAttribute('accept', 'image/*');
              fileInput.style.display = 'none';
              
              fileInput.onchange = () => {
                const file = fileInput.files?.[0];
                if (file) {
                  const formData = new FormData();
                  formData.append('file', file);

                  api
                    .post('/upload/image', formData, {
                      headers: {
                        'Content-Type': 'multipart/form-data',
                      },
                    })
                    .then((response) => {
                      const imageUrl = response.data?.url || response.data?.location;
                      if (imageUrl) {
                        callback(imageUrl, { alt: file.name });
                      }
                    })
                    .catch((error) => {
                      const errorMessage = error.response?.data?.message || error.message || 'فشل رفع الصورة';
                      console.error('Upload error:', {
                        message: errorMessage,
                        status: error.response?.status,
                        statusText: error.response?.statusText,
                      });
                      // Show error to user via alert since toast is not available
                      alert(`فشل رفع الصورة: ${errorMessage}`);
                    });
                }
              };
              
              fileInput.click();
            }
          },
          // RTL support
          rtl_ui: true,
          // Better Arabic font support
          font_formats:
            'Arial=arial,helvetica,sans-serif; ' +
            'Courier New=courier new,courier; ' +
            'Tahoma=tahoma,arial,helvetica,sans-serif; ' +
            'Times New Roman=times new roman,times; ' +
            'Verdana=verdana,geneva; ' +
            'Arabic=arial,helvetica,sans-serif;',
        }}
      />
    </div>
  );
}

