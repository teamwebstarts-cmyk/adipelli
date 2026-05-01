import { Connection, Model, InferSchemaType } from "mongoose";
import { organization } from "./organization";
import { user } from "./user";
import { store } from "./store";
import { product } from "./product";
import { pendingProduct } from "./pendingProduct";
import { inventory } from "./inventory";
import { cart } from "./cart";
import { purchase } from "./purchase";
import { warehouse } from "./warehouse";
import { adCampaign } from "./adCampaign";
import { event } from "./event";
import { notification } from "./notification";
import { session } from "./session";
import { category } from "./category"; // new model import
import { history } from "./history";
import { favorite } from "./favorite"; // new model import
import { coupon } from "./coupon";
import { couponRedemption } from "./couponRedemption";
import { deletedStore } from "./deletedStore";
import { review } from "./review";
import { gasStationPriceReport } from "./gasStationPriceReport";
import { inventoryHistory } from "./inventoryHistory";
import { issue } from "./issue";
import { company } from "./company";
import { streakRecord } from "./streakRecord";
import { receiptScan } from "./receiptScan";
import { storeProductConfig } from "./storeProductConfig";
import { task } from "./task";
import { taskProgress } from "./taskProgress";
import { referral } from "./referral";
import { wallet, walletTransaction, withdrawal } from "./wallet";
import { smartBasket } from "./smartBasket";

export class Models {
  readonly organization;
  readonly user;
  readonly store;
  readonly product;
  readonly pendingProduct;
  readonly inventory;
  readonly cart;
  readonly purchase;
  readonly warehouse;
  readonly adCampaign;
  readonly event;
  readonly notification;
  readonly session;
  readonly category;
  readonly history;
  readonly favorite;
  readonly coupon;
  readonly couponRedemption;
  readonly deletedStore;
  readonly review;
  readonly gasStationPriceReport;
  readonly inventoryHistory;
  readonly issue;
  readonly company;
  readonly streakRecord;
  readonly receiptScan;
  readonly storeProductConfig;
  readonly task;
  readonly taskProgress;
  readonly referral;
  readonly wallet;
  readonly walletTransaction;
  readonly withdrawal;
  readonly smartBasket;

  constructor(readonly connection: Connection) {
    this.organization = organization(this.connection);
    this.user = user(this.connection);
    this.store = store(this.connection);
    this.product = product(this.connection);
    this.pendingProduct = pendingProduct(this.connection);
    this.inventory = inventory(this.connection);
    this.cart = cart(this.connection);
    this.purchase = purchase(this.connection);
    this.warehouse = warehouse(this.connection);
    this.adCampaign = adCampaign(this.connection);
    this.event = event(this.connection);
    this.notification = notification(this.connection);
    this.session = session(this.connection);
    this.category = category(this.connection); // new model added
    this.history = history(this.connection);
    this.favorite = favorite(this.connection);
    this.coupon = coupon(this.connection);
    this.couponRedemption = couponRedemption(this.connection);
    this.deletedStore = deletedStore(this.connection);
    this.review = review(this.connection);
    this.gasStationPriceReport = gasStationPriceReport(this.connection);
    this.inventoryHistory = inventoryHistory(this.connection);
    this.issue = issue(this.connection);
    this.company = company(this.connection);
    this.streakRecord = streakRecord(this.connection);
    this.receiptScan = receiptScan(this.connection);
    this.storeProductConfig = storeProductConfig(this.connection);
    this.task = task(this.connection);
    this.taskProgress = taskProgress(this.connection);
    this.referral = referral(this.connection);
    this.wallet = wallet(this.connection);
    this.walletTransaction = walletTransaction(this.connection);
    this.withdrawal = withdrawal(this.connection);
    this.smartBasket = smartBasket(this.connection);
  }
}

export { InferSchemaType };
