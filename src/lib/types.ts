export type Role = "user" | "assistant";

export interface Message {
  id: string;
  role: Role;
  content: string;
  /** True when the message is an error shown in place of a reply. */
  error?: boolean;
}
