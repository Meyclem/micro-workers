export interface UserContext {
  userId: string;
  email: string;
  name: string;
}

export interface SlotConfig {
  slotName: string;
  service: string;
  path: string;
  fallbackHtml: string;
}

export interface PageConfig {
  route: string;
  slots: SlotConfig[];
}
