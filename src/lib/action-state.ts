export type ActionState = {
  error: string;
  done: boolean;
  go?: string;
  secret?: string;
  id?: string;
};

export const idleState: ActionState = { error: "", done: false };
