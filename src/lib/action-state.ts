export type ActionState = {
  error: string;
  done: boolean;
  go?: string;
  secret?: string;
};

export const idleState: ActionState = { error: "", done: false };
