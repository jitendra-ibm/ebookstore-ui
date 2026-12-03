import TextField, { type TextFieldProps } from '@mui/material/TextField';
import { useController, type Control, type FieldValues, type Path } from 'react-hook-form';

type FormTextFieldProps<T extends FieldValues> = Omit<
  TextFieldProps,
  'name' | 'value' | 'onChange' | 'onBlur' | 'error' | 'inputRef' | 'defaultValue'
> & {
  name: Path<T>;
  control: Control<T>;
};

/** MUI TextField bound to react-hook-form: shows the field error and wires aria attributes. */
export function FormTextField<T extends FieldValues>({ name, control, helperText, ...props }: FormTextFieldProps<T>) {
  const { field, fieldState } = useController({ name, control });
  const errorId = `${name}-error`;

  return (
    <TextField
      {...props}
      {...field}
      value={field.value ?? ''}
      error={Boolean(fieldState.error)}
      helperText={fieldState.error?.message ?? helperText}
      slotProps={{
        ...props.slotProps,
        formHelperText: { id: errorId },
        htmlInput: {
          ...(props.slotProps?.htmlInput as object | undefined),
          'aria-describedby': errorId,
        },
      }}
    />
  );
}
