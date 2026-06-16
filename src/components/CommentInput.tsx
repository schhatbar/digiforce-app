import React from "react";
import { Controller, useForm } from "react-hook-form";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { AppButton } from "@components/ui/AppButton";
import { theme } from "@theme/theme";

const schema = z.object({
  body: z.string().min(1, "Comment cannot be empty")
});

type FormValues = z.infer<typeof schema>;

interface CommentInputProps {
  onSubmit: (body: string) => Promise<void> | void;
  submitting?: boolean;
}

export const CommentInput: React.FC<CommentInputProps> = ({
  onSubmit,
  submitting = false
}) => {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { body: "" }
  });

  const onFormSubmit = async (values: FormValues) => {
    await onSubmit(values.body);
    reset({ body: "" });
  };

  return (
    <View style={styles.container}>
      <Controller
        control={control}
        name="body"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            style={[styles.input, errors.body != null && styles.inputError]}
            placeholder="Add a comment..."
            placeholderTextColor={theme.colors.textSecondary}
            multiline
            numberOfLines={3}
            onBlur={onBlur}
            onChangeText={onChange}
            value={value}
            editable={!submitting}
          />
        )}
      />
      {errors.body?.message != null ? (
        <Text style={styles.errorText}>{errors.body.message}</Text>
      ) : null}
      <AppButton
        label="Post comment"
        onPress={handleSubmit(onFormSubmit)}
        loading={submitting}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: theme.spacing(3)
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 8,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2),
    fontSize: 16,
    color: theme.colors.text,
    backgroundColor: theme.colors.surface,
    minHeight: 88,
    textAlignVertical: "top",
    marginBottom: theme.spacing(2)
  },
  inputError: {
    borderColor: theme.colors.error
  },
  errorText: {
    color: theme.colors.error,
    fontSize: 12,
    marginBottom: theme.spacing(2)
  }
});
