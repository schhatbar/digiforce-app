import { useMutation, type UseMutationOptions, type UseMutationResult } from "@tanstack/react-query";
import { useAppToast } from "@hooks/useAppToast";

type FeedbackOptions<TData, TError, TVariables, TContext> = UseMutationOptions<
  TData,
  TError,
  TVariables,
  TContext
> & {
  successMessage?: string;
  errorMessage?: string;
};

export function useMutationFeedback<TData, TError, TVariables, TContext = unknown>(
  options: FeedbackOptions<TData, TError, TVariables, TContext>
): UseMutationResult<TData, TError, TVariables, TContext> {
  const toast = useAppToast();
  const { successMessage, errorMessage, onSuccess, onError, ...rest } = options;

  return useMutation({
    ...rest,
    onSuccess: (data, variables, onMutateResult, context) => {
      if (successMessage) toast.success(successMessage);
      onSuccess?.(data, variables, onMutateResult, context);
    },
    onError: (error, variables, onMutateResult, context) => {
      if (errorMessage) toast.errorFrom(error, errorMessage);
      onError?.(error, variables, onMutateResult, context);
    }
  });
}
