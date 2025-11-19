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
  import { Exception } from "../../utils/src/exception";

  // -------------------------
  // Types for driver configs
  // -------------------------

  export interface FileSystemConfig {
    path: string;
  }

  export interface S3Config {
    bucket: string;
    region: string;
    accessKeyId: string;
    secretAccessKey: string;
  }

  export interface AzureConfig {
    connectionString: string;
    container: string;
  }

  export interface GCPConfig {
    bucket: string;
    projectId: string;
    keyFilename: string;
  }

  // -------------------------
  // Main factory config type
  // -------------------------

  export interface StorageFactoryConfig {
    driver: "filesystem" | "s3" | "azure" | "gcps";
    filesystem?: FileSystemConfig;
    s3?: S3Config;
    azure?: AzureConfig;
    gcps?: GCPConfig;
  }

  /**
   * method to manufacture storages
   */
  export function factory(config: StorageFactoryConfig): iStorage {
    const { driver } = config;

    switch (driver) {
      case "filesystem":
        if (!config.filesystem) {
          throw new Exception("Missing filesystem config");
        }
        return new FileSystemStorage(config.filesystem);

      case "s3":
        if (!config.s3) {
          throw new Exception("Missing S3 config");
        }
        return new S3Storage(config.s3);

      case "azure":
        if (!config.azure) {
          throw new Exception("Missing Azure config");
        }
        return new AzureStorage(config.azure);

      case "gcps":
        if (!config.gcps) {
          throw new Exception("Missing GCP Storage config");
        }
        return new GCPStorage(config.gcps);
    }

    throw new Exception(`Driver type '${driver}' not recognized`);
  }


// /*
//  |  Method is used to manage the storage for application.
//  */
// import { iStorage } from "./iStorage";
// export { Range, MetaHandler } from "./iStorage";

// export type Storage = iStorage;

// import { FileSystemStorage } from "./FileSystemStorage";
// import { S3Storage } from "./S3Storage";
// import { AzureStorage } from "./AzureStorage";
// import { GCPStorage } from "./GCPStorage";
// import { Exception } from "../../utils/src/exception";

// /**
//  * method to manufacture storages
//  */

// export function factory(config: object): iStorage {

//   const type = config["driver"];
//   const driverConfig = config[type];

//   switch (type) {
//     case 'filesystem':
//       return new FileSystemStorage(driverConfig);
//     case 's3':
//       return new S3Storage(driverConfig);
//     case 'azure':
//       return new AzureStorage(driverConfig);  
//     case 'gcps':
//       return new GCPStorage(driverConfig);  
//     // add new types
//   }

//   throw new Exception(`Driver type '${type}' not recognized`);
// }
