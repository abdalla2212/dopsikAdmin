import toast from 'react-hot-toast';

/**
 * Helper functions for showing toast notifications
 * Replaces alert() with professional toast notifications
 */

export const toastSuccess = (message: string) => {
  toast.success(message, {
    duration: 4000,
  });
};

export const toastError = (message: string) => {
  toast.error(message, {
    duration: 5000,
  });
};

export const toastInfo = (message: string) => {
  toast(message, {
    icon: 'ℹ️',
    duration: 4000,
  });
};

export const toastLoading = (message: string) => {
  return toast.loading(message);
};

export const toastPromise = <T,>(
  promise: Promise<T>,
  messages: {
    loading: string;
    success: string;
    error: string | ((error: unknown) => string);
  }
) => {
  return toast.promise(
    promise,
    {
      loading: messages.loading,
      success: messages.success,
      error: (err) => {
        if (typeof messages.error === 'function') {
          return messages.error(err);
        }
        return messages.error;
      },
    },
    {
      duration: 4000,
    }
  );
};










