export type ActionState = {
  error: string;
  done: boolean;
  go?: string;
  secret?: string;
  id?: string;
  note?: string;
  refresh?: boolean;
};

export const idleState: ActionState = { error: "", done: false };
