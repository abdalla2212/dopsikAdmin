'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight, X, Plus } from 'lucide-react';

interface PageSection {
  id: string;
  name?: string;
  visible?: boolean;
  order?: number;
  data?: Record<string, unknown>;
}

interface PageConfig {
  route: string;
  name: string;
  sections: PageSection[];
}

interface AddSectionDialogProps {
  isOpen: boolean;
  pages: PageConfig[];
  currentPageRoute: string;
  onConfirm: (sectionId: string, sectionName: string) => void;
  onCancel: () => void;
}

export default function AddSectionDialog({
  isOpen,
  pages,
  currentPageRoute,
  onConfirm,
  onCancel,
}: AddSectionDialogProps) {
  const [expandedPages, setExpandedPages] = useState<Set<string>>(new Set());
  const [selectedSection, setSelectedSection] = useState<{
    pageRoute: string;
    sectionId: string;
    sectionName: string;
  } | null>(null);
  const [showNewSectionForm, setShowNewSectionForm] = useState(false);
  const [newSectionId, setNewSectionId] = useState('');
  const [newSectionName, setNewSectionName] = useState('');

  if (!isOpen) return null;

  const togglePage = (route: string) => {
    const newExpanded = new Set(expandedPages);
    if (newExpanded.has(route)) {
      newExpanded.delete(route);
    } else {
      newExpanded.add(route);
    }
    setExpandedPages(newExpanded);
  };

  const handleSectionSelect = (pageRoute: string, section: PageSection) => {
    setSelectedSection({
      pageRoute,
      sectionId: section.id,
      sectionName: section.name || section.id,
    });
  };

  const handleConfirm = () => {
    if (showNewSectionForm && newSectionId.trim()) {
      // Create new section from form
      if (newSectionId.trim()) {
        onConfirm(newSectionId.trim(), newSectionName.trim() || newSectionId.trim());
        setNewSectionId('');
        setNewSectionName('');
        setShowNewSectionForm(false);
        setSelectedSection(null);
      }
    } else if (selectedSection) {
      // Use selected section from existing pages
      onConfirm(selectedSection.sectionId, selectedSection.sectionName);
      setSelectedSection(null);
      setExpandedPages(new Set());
    }
  };

  const handleNewSectionToggle = () => {
    setShowNewSectionForm(!showNewSectionForm);
    if (!showNewSectionForm) {
      setSelectedSection(null);
    } else {
      setNewSectionId('');
      setNewSectionName('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center p-4">
        <div
          className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
          onClick={onCancel}
        />
        <div className="relative bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[85vh] flex flex-col">
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <h3 className="text-xl font-semibold text-gray-900">إضافة قسم جديد</h3>
            <button
              onClick={onCancel}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            <p className="text-sm text-gray-600 mb-4">
              اختر قسمًا من الصفحات الموجودة أو أنشئ قسمًا جديدًا لإضافته إلى الصفحة الحالية ({(() => {
                const page = pages.find(p => p.route === currentPageRoute);
                const pageName = page?.name;
                return typeof pageName === 'string' ? pageName : (typeof currentPageRoute === 'string' ? currentPageRoute : String(currentPageRoute || ''));
              })()})
            </p>

            {/* New Section Form */}
            <div className="mb-4 border-2 border-dashed border-indigo-300 rounded-lg p-4 bg-indigo-50/30">
              <button
                onClick={handleNewSectionToggle}
                className="w-full flex items-center justify-center gap-2 p-2 text-indigo-600 hover:bg-indigo-100 rounded-lg transition-colors font-medium"
              >
                <Plus className="h-4 w-4" />
                {showNewSectionForm ? 'إلغاء إنشاء قسم جديد' : 'إنشاء قسم جديد'}
              </button>
              
              {showNewSectionForm && (
                <div className="mt-4 space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1 text-right">
                      معرف القسم (فريد) *
                    </label>
                    <input
                      type="text"
                      value={newSectionId}
                      onChange={(e) => setNewSectionId(e.target.value)}
                      placeholder="section-id"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-right"
                      dir="ltr"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1 text-right">
                      اسم القسم
                    </label>
                    <input
                      type="text"
                      value={newSectionName}
                      onChange={(e) => setNewSectionName(e.target.value)}
                      placeholder="اسم القسم (اختياري)"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-right"
                    />
                  </div>
                </div>
              )}
            </div>

            {!showNewSectionForm && (
              <div className="mb-4 text-center text-sm text-gray-500">
                أو
              </div>
            )}

            <div className="space-y-2">
              {pages.map((page) => {
                const isExpanded = expandedPages.has(page.route);
                const isCurrentPage = page.route === currentPageRoute;

                return (
                  <div
                    key={page.route}
                    className="border border-gray-200 rounded-lg overflow-hidden"
                  >
                    <button
                      onClick={() => togglePage(page.route)}
                      className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 transition-colors text-right"
                    >
                      <div className="flex items-center gap-3 flex-1">
                        {isExpanded ? (
                          <ChevronDown className="h-5 w-5 text-gray-500" />
                        ) : (
                          <ChevronRight className="h-5 w-5 text-gray-500" />
                        )}
                        <div className="flex-1 text-right">
                          <div className="font-semibold text-gray-900">{typeof page.name === 'string' ? page.name : String(page.name || '')}</div>
                          <div className="text-xs text-gray-500 font-mono">{typeof page.route === 'string' ? page.route : String(page.route || '')}</div>
                        </div>
                        {isCurrentPage && (
                          <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded">
                            الصفحة الحالية
                          </span>
                        )}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="bg-white border-t border-gray-200">
                        {page.sections && page.sections.length > 0 ? (
                          <div className="p-2 space-y-1">
                            {page.sections
                              .sort((a, b) => (a.order || 0) - (b.order || 0))
                              .map((section) => {
                                const isSelected =
                                  selectedSection?.pageRoute === page.route &&
                                  selectedSection?.sectionId === section.id;

                                return (
                                  <label
                                    key={section.id}
                                    className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                                      isSelected
                                        ? 'bg-indigo-50 border-2 border-indigo-500'
                                        : 'hover:bg-gray-50 border-2 border-transparent'
                                    }`}
                                  >
                                    <input
                                      type="radio"
                                      name="selectedSection"
                                      checked={isSelected}
                                      onChange={() => handleSectionSelect(page.route, section)}
                                      className="w-4 h-4 text-indigo-600 focus:ring-indigo-500"
                                    />
                                    <div className="flex-1 text-right">
                                      <div className="font-medium text-gray-900">
                                        {typeof section.name === 'string' ? section.name : (typeof section.id === 'string' ? section.id : String(section.id || ''))}
                                      </div>
                                      <div className="text-xs text-gray-500 font-mono">
                                        {typeof section.id === 'string' ? section.id : String(section.id || '')}
                                      </div>
                                    </div>
                                    {section.visible === false && (
                                      <span className="text-xs bg-gray-200 text-gray-600 px-2 py-1 rounded">
                                        مخفي
                                      </span>
                                    )}
                                  </label>
                                );
                              })}
                          </div>
                        ) : (
                          <div className="p-4 text-center text-sm text-gray-500">
                            لا توجد أقسام في هذه الصفحة
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end space-x-3 p-6 border-t border-gray-200">
            <button
              onClick={onCancel}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
            >
              إلغاء
            </button>
            <button
              onClick={handleConfirm}
              disabled={!selectedSection && !(showNewSectionForm && newSectionId.trim())}
              className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              حفظ
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

