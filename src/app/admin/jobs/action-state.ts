export type JobActionState = {
  success: boolean;
  message: string | null;
  fieldErrors?: Record<string, string[]>;
};

export const initialJobActionState: JobActionState = {
  success: false,
  message: null,
};
