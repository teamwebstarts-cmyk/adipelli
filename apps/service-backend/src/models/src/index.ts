import { Connection, Model, InferSchemaType } from "mongoose";
import { organization } from "./organization";
import { user } from "./user";

export class Models {
 readonly organization;
  readonly user;
  

  constructor(readonly connection: Connection) {
   this.organization = organization(this.connection);
    this.user = user(this.connection);
    
  }
}

export { InferSchemaType };
