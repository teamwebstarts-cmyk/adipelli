/*
 |  Method is used to manage the storage for application.
 */
import { iStorage } from "./iStorage";
export { Range, MetaHandler } from "./iStorage";

export type Storage = iStorage;

import { FileSystemStorage } from "./FileSystemStorage";
import { S3Storage } from "./S3Storage";
import { AzureStorage } from "./AzureStorage";
import { GCPStorage } from "./GCPStorage";
import { Exception } from "@server/utils/exception";

/**
 * method to manufacture storages
 */

export function factory(config: object): iStorage {

  const type = config["driver"];
  const driverConfig = config[type];

  switch (type) {
    case 'filesystem':
      return new FileSystemStorage(driverConfig);
    case 's3':
      return new S3Storage(driverConfig);
    case 'azure':
      return new AzureStorage(driverConfig);  
    case 'gcps':
      return new GCPStorage(driverConfig);  
    // add new types
  }

  throw new Exception(`Driver type '${type}' not recognized`);
}
