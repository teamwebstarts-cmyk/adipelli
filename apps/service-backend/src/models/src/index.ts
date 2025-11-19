import { Connection, Model, InferSchemaType } from "mongoose";
import { organization } from "./organization";
import { user } from "./user";
import { store } from "./store";
import { product } from "./product";
import { inventory } from "./inventory";
import { cart } from "./cart";
import { purchase } from "./purchase";
import { warehouse } from "./warehouse";
import { adCampaign } from "./adCampaign";
import { event } from "./event";
import { media } from "./media";
import { notification } from "./notification";
import { session } from "./session";

export class Models {
 readonly organization;
  readonly user;
  readonly store;
  readonly product;
  readonly inventory;
  readonly cart;
  readonly purchase;
  readonly warehouse;
  readonly adCampaign;
  readonly event;
  readonly media;
  readonly notification;
  readonly session;
  

  constructor(readonly connection: Connection) {
   this.organization = organization(this.connection);
    this.user = user(this.connection);
    this.store = store(this.connection);
    this.product = product(this.connection);
    this.inventory = inventory(this.connection);
    this.cart = cart(this.connection);
    this.purchase = purchase(this.connection);
    this.warehouse = warehouse(this.connection);
    this.adCampaign = adCampaign(this.connection);
    this.event = event(this.connection);
    this.media = media(this.connection);
    this.notification = notification(this.connection);
    this.session = session(this.connection);
    
  }
}

export { InferSchemaType };
