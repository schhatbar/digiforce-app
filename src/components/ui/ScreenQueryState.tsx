import React from "react";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ErrorState } from "@components/ui/ErrorState";
import { EmptyState } from "@components/ui/EmptyState";

interface ScreenQueryStateProps {
  isLoading: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  isEmpty?: boolean;
  emptyTitle?: string;
  emptyMessage?: string;
  children: React.ReactNode;
}

export const ScreenQueryState: React.FC<ScreenQueryStateProps> = ({
  isLoading,
  isError,
  errorMessage,
  onRetry,
  isEmpty,
  emptyTitle = "Nothing here yet",
  emptyMessage = "Check back later.",
  children
}) => {
  if (isLoading) {
    return (
      <ScreenLayout edges={["top", "left", "right"]}>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  if (isError) {
    return (
      <ScreenLayout edges={["top", "left", "right"]}>
        <ErrorState message={errorMessage} onRetry={onRetry} />
      </ScreenLayout>
    );
  }

  if (isEmpty) {
    return (
      <ScreenLayout edges={["top", "left", "right"]}>
        <EmptyState title={emptyTitle} message={emptyMessage} />
      </ScreenLayout>
    );
  }

  return <>{children}</>;
};
