import { iStorage, Range, MetaHandler } from "./iStorage";
import { BlobServiceClient } from '@azure/storage-blob';
import * as fs from 'fs';
import * as path from 'path';
import { Readable } from 'stream';
import logger from "@server/utils/logger";
import { Exception } from "@server/utils/exception";
import {mimeType} from "@server/utils/fileUtils";

export class AzureStorage implements iStorage {
  private container: string = null;

  /**
   * config: storage configuration
   */
  constructor(private readonly config) {
    // hideSensitiveFields(config, "connectionString");

    this.container = config['container'];

    // this.logger = Logger.getInstance(this, config);
  }

  public async add(file, folder: string, newName?: string): Promise<string> {
  const containerClient = this.makeContainerClient();
  const filename = newName ?? path.basename(file);
  const blobName = `${folder}/${filename}`;
  const blockBlobClient = containerClient.getBlockBlobClient(blobName);
  const stream = fs.createReadStream(file);

  try {
    const uploadBlobResponse = await blockBlobClient.uploadStream(stream);
    const contentType = mimeType(file) || "application/octet-stream"; // Fallback if mimeType returns false
    await blockBlobClient.setHTTPHeaders({ blobContentType: contentType });
    return blobName;
  } catch (error) {
    throw new Exception("azure.add error", error, file, folder);
  }
}

  /**
   * pipe stream to folder to a specified filename
   * @return key
   */
  public async put(stream: Readable, mimeType: string, folder: string, filename:
    string): Promise<string> {

    const containerClient = this.makeContainerClient();

    const blobName = `${folder}/${filename}`
    const blockBlobClient = containerClient.getBlockBlobClient(blobName);

    try {
      const uploadBlobResponse = await blockBlobClient.uploadStream(stream);
      await blockBlobClient.setHTTPHeaders({blobContentType :mimeType});
      return blobName;
    } catch (error) {
      throw new Exception("azure.put error", error.message, error, ...arguments);
    }
  }

  /**
   * read @path from storage; and pipe the specified range to stream
   */
  public async get(
    filepath: string,
    range: Range = null,
    handleMeta: MetaHandler = null
  ): Promise<Readable | null> {
    logger.info("Azure", "get", filepath, range);
    const containerClient = this.makeContainerClient();
  
    const blockBlobClient = containerClient.getBlockBlobClient(filepath);
    if (!(await blockBlobClient.exists())) {
      logger.info("didn't find object matching", ...arguments);
      return null;
    }
  
    try {
      const args = [];
      if (range) {
        args.push(range.start);
        if (range.end !== null) args.push(range.end - range.start + 1);
      }
  
      const downloadBlockBlobResponse = await blockBlobClient.download(...args);
      logger.info("Downloaded blob content...", filepath);
  
      const properties = await blockBlobClient.getProperties();
      handleMeta && handleMeta(properties["contentType"], properties["contentLength"]);
  
      // Convert ReadableStream to Node.js Readable
      return Readable.from(downloadBlockBlobResponse.readableStreamBody!);
    } catch (error) {
      throw new Exception("azure.get error", error.message, error, ...arguments);
    }
  }

  public async delete(filepath: string): Promise<boolean> {

    const containerClient = this.makeContainerClient();

    const blockBlobClient = containerClient.getBlockBlobClient(filepath);

    try {
      const deleted = await blockBlobClient.delete();
      logger.info("data removed", filepath, deleted);
      return true;
    } catch (err) {
      if (err.code === "BlobNotFound") {
        return false;
      } else {
        throw new Exception("Azure delete error", err.message, err, ...arguments)
      }
    }
  }

  //Method is used to delete the folder from s3
  public async deleteFolder(folder: string): Promise<boolean> {

    const containerClient = this.makeContainerClient();

    try {
      let iter = containerClient.listBlobsByHierarchy("/", { prefix: `${folder}/` });
      let entity = await iter.next();
      while (!entity.done) {
        let item = entity.value;
        if (item.kind === "prefix") {
          logger.info(`\tBlobPrefix: ${item.name}`);
        } else {
          logger.info(`\tBlobItem: name - ${item.name}`);
          const blockBlobClient = containerClient.getBlockBlobClient(item.name);
          blockBlobClient.delete();
          const deleted = await blockBlobClient.delete();
          logger.info(
            "Blob was deleted successfully. requestId: ",
            deleted
          );
        }
        entity = await iter.next();
      }
      return true;
    } catch (err) {
      if (err.code === "BlobNotFound") {
        return false;
      } else {
        throw new Exception("Azure delete error", err.message, err, ...arguments)
      }
    }
  }

  async listFolder(folder: string) {
    const containerClient = this.makeContainerClient();
    const prefix = `${folder}/`;

    const list = [];
    try {
      let iter = containerClient.listBlobsByHierarchy("/", { prefix });
      let entity = await iter.next();
      while (!entity.done) {
        const item = entity.value;
        if (item.kind === "prefix") {
          logger.debug("BlobPrefix", item.name);
        } else {
          logger.debug("BlobItem", item.name);
          list.push(item.name.replace(prefix, ''));
        }
        entity = await iter.next();
      }
    } catch (err) {
      throw new Exception("listing folder", err.message, err, ...arguments)
    }

    logger.info("list folder", folder, list);
    return list;
  }

  async fileExists(filepath: string) {
    const containerClient = this.makeContainerClient();

    const blockBlobClient = containerClient.getBlockBlobClient(filepath);
    const exists = await blockBlobClient.exists();

    logger.info("exists", ...arguments, exists);
    return exists;
  }

  private makeContainerClient() {
    const blobServiceClient = BlobServiceClient.fromConnectionString(
      this.config["connectionString"]
    );
    return blobServiceClient.getContainerClient(this.container);
  }
}
