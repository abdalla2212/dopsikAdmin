'use client';

import { useState, useEffect } from 'react';
import ConfirmDialog from './ConfirmDialog';
import PromptDialog from './PromptDialog';
import {
  getConfirmOptions,
  getPromptOptions,
  resolveConfirm,
  resolvePrompt,
} from '@/lib/dialog';

export default function DialogProvider() {
  const [showConfirm, setShowConfirm] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);
  const [confirmOpts, setConfirmOpts] = useState<ReturnType<typeof getConfirmOptions>>(null);
  const [promptOpts, setPromptOpts] = useState<ReturnType<typeof getPromptOptions>>(null);

  useEffect(() => {
    const handleShowConfirm = () => {
      const options = getConfirmOptions();
      if (options) {
        setConfirmOpts(options);
        setShowConfirm(true);
      }
    };

    const handleShowPrompt = () => {
      const options = getPromptOptions();
      if (options) {
        setPromptOpts(options);
        setShowPrompt(true);
      }
    };

    window.addEventListener('show-confirm-dialog', handleShowConfirm);
    window.addEventListener('show-prompt-dialog', handleShowPrompt);

    return () => {
      window.removeEventListener('show-confirm-dialog', handleShowConfirm);
      window.removeEventListener('show-prompt-dialog', handleShowPrompt);
    };
  }, []);

  const handleConfirm = () => {
    resolveConfirm(true);
    setShowConfirm(false);
    setConfirmOpts(null);
  };

  const handleCancel = () => {
    resolveConfirm(false);
    setShowConfirm(false);
    setConfirmOpts(null);
  };

  const handlePromptConfirm = (value: string) => {
    resolvePrompt(value);
    setShowPrompt(false);
    setPromptOpts(null);
  };

  const handlePromptCancel = () => {
    resolvePrompt(null);
    setShowPrompt(false);
    setPromptOpts(null);
  };

  return (
    <>
      {showConfirm && confirmOpts && (
        <ConfirmDialog
          isOpen={showConfirm}
          title={confirmOpts.title || 'تأكيد'}
          message={confirmOpts.message}
          confirmText={confirmOpts.confirmText}
          cancelText={confirmOpts.cancelText}
          variant={confirmOpts.variant}
          onConfirm={handleConfirm}
          onCancel={handleCancel}
        />
      )}
      {showPrompt && promptOpts && (
        <PromptDialog
          isOpen={showPrompt}
          title={promptOpts.title || 'إدخال'}
          message={promptOpts.message}
          defaultValue={promptOpts.defaultValue}
          placeholder={promptOpts.placeholder}
          confirmText={promptOpts.confirmText}
          cancelText={promptOpts.cancelText}
          onConfirm={handlePromptConfirm}
          onCancel={handlePromptCancel}
        />
      )}
    </>
  );
}










