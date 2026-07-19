export type SourceActionState = {
  success: boolean;
  message: string | null;
  fieldErrors?: Record<string, string[]>;
};

export const initialSourceActionState: SourceActionState = {
  success: false,
  message: null,
};
