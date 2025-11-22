// ---- Interfaces ----
export interface ISession<_Id = string> {
  _id?: _Id;
  userId: _Id;
  deviceId?: string;
  jwtId: string;
  lastSeenAt?: Date;
}