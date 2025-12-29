export type AccessProfile = {
  role: string;
  projectIds?: string[];
  offeringIds?: string[];
};

export type ClientDevice = {
  ip: string;
  userAgent: string;
  deviceId?: string;
};

export type Session = {
  sessionId: string;
  userId: string;
  accessProfile: AccessProfile;
  device: ClientDevice;
  expireAt: Date;
  createdAt: Date;
  user?: any;
};

export type AccessPayload = {
  sessionId: string;
  userId?: string;
  authType?: string;
}; 