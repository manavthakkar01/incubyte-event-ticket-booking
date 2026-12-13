/** Turns an axios error into a message a user can act on. */
export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  const apiMessage = error?.response?.data?.error?.message;
  if (apiMessage) return apiMessage;
  if (error?.request && !error?.response) {
    return 'Cannot reach the server. Check your connection and try again.';
  }
  return fallback;
};

export const getErrorCode = (error) => error?.response?.data?.error?.code;
