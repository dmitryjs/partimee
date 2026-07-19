export type RadarActionState = {
  success: boolean;
  message: string | null;
  fieldErrors?: Record<string, string[]>;
};

export const initialRadarActionState: RadarActionState = {
  success: false,
  message: null,
};
