// Global "sign in to continue" prompt: any feature can call requireLogin()
// instead of showing a dead-end error, so the user always gets a next step.
export type LoginPromptReason = { title: string; description: string };
let listener: ((r: LoginPromptReason) => void) | null = null;
export const onLoginPrompt = (fn: typeof listener) => { listener = fn; };
export const requireLogin = (title: string, description: string) => {
  if (listener) listener({ title, description });
  else window.location.href = "/auth";
};
