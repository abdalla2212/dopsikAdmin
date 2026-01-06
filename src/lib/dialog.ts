/**
 * Dialog helper functions to replace window.confirm and window.prompt
 * with professional modal dialogs
 */

import { toastError } from './toast';

export interface ConfirmOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'info';
}

export interface PromptOptions {
  title?: string;
  message: string;
  defaultValue?: string;
  placeholder?: string;
  confirmText?: string;
  cancelText?: string;
}

// Global dialog state - will be managed by a provider
let confirmResolver: ((value: boolean) => void) | null = null;
let promptResolver: ((value: string | null) => void) | null = null;

let confirmOptions: ConfirmOptions | null = null;
let promptOptions: PromptOptions | null = null;

export const dialog = {
  confirm: (options: ConfirmOptions | string): Promise<boolean> => {
    return new Promise((resolve) => {
      if (typeof options === 'string') {
        confirmOptions = {
          message: options,
          title: 'تأكيد',
          variant: 'danger',
        };
      } else {
        confirmOptions = {
          title: 'تأكيد',
          variant: 'danger',
          ...options,
        };
      }
      confirmResolver = resolve;
      // Trigger custom event to show dialog
      window.dispatchEvent(new CustomEvent('show-confirm-dialog'));
    });
  },

  prompt: (options: PromptOptions | string, defaultValue?: string): Promise<string | null> => {
    return new Promise((resolve) => {
      if (typeof options === 'string') {
        promptOptions = {
          message: options,
          title: 'إدخال',
          defaultValue: defaultValue || '',
        };
      } else {
        promptOptions = {
          title: 'إدخال',
          ...options,
          defaultValue: options.defaultValue || defaultValue || '',
        };
      }
      promptResolver = resolve;
      // Trigger custom event to show dialog
      window.dispatchEvent(new CustomEvent('show-prompt-dialog'));
    });
  },
};

// Functions to be called by dialog components
export const resolveConfirm = (value: boolean) => {
  if (confirmResolver) {
    confirmResolver(value);
    confirmResolver = null;
    confirmOptions = null;
  }
};

export const resolvePrompt = (value: string | null) => {
  if (promptResolver) {
    promptResolver(value);
    promptResolver = null;
    promptOptions = null;
  }
};

export const getConfirmOptions = (): ConfirmOptions | null => confirmOptions;
export const getPromptOptions = (): PromptOptions | null => promptOptions;










