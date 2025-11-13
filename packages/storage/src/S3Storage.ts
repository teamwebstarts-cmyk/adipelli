import { iStorage, Range, MetaHandler } from "./iStorage";
import logger from "@server/utils/logger";
import { Exception } from "@server/utils/exception";
import * as AWS from 'aws-sdk';
import * as fs from 'fs';
import * as path from 'path';
import { Readable } from 'stream';
import {mimeType} from "@server/utils/fileUtils";

export class S3Storage implements iStorage {
  private config: any = null;
  private bucket: string = null;


  /**
   * config: storage configuration
   */
  constructor(config) {
    // this.config = hideSensitiveFields(config, "accessKeyId", "secretAccessKey");

    this.bucket = config['bucket'];

    // this.logger = Logger.getInstance(this, config);
  }

  public async add(file, folder: string, newName?: string):
    Promise<string> {

    const promise = new Promise<string>((resolve, reject) => {
      const s3 = this.makeS3();

      const filename = newName ?? path.basename(file)


      const key = `${folder}/${filename}`

      // var stream  =   file.data;
      // if(stream == undefined){
      var stream = fs.createReadStream(file);
      // }
      s3.upload({
        "Bucket": this.bucket,
        "Key": key,
        "Body": stream,
        "ACL": "private", //Change to private
        "ContentType": mimeType(file) as string
      }, function (err, data) {
        if (err) {
          reject(new Exception("s3.add error", err, file, folder));
          return;
        }

        resolve(key);
      });
    });

    return await promise;
  }

  /**
   * pipe stream to folder to a specified filename
   * @return key
   */
  public async put(stream: Readable, mimeType: string, folder: string, filename:
    string): Promise<string> {

    const promise = new Promise<string>((resolve, reject) => {

      const s3 = this.makeS3();

      let key = `${folder}/${filename}`

      s3.upload({
        "Bucket": this.bucket,
        "Key": key,
        "Body": stream,
        "ACL": "private", //Change to private
        "ContentType": mimeType,
      }, function (err, data) {
        if (err) {
          reject(new Exception("s3.put error", err, folder, filename, mimeType));
        }
        resolve(key);
      });
    });

    return await promise;
  }

  /**
   * read @path from storage; and pipe the specified range to stream
   */
  public async get(filepath: string, range: Range = null,
    handleMeta: MetaHandler = null): Promise<Readable | null> {
    logger.info("S3", "get", filepath, range);

    const promise = new Promise<Readable | null>((resolve, reject) => {
      const s3 = this.makeS3();

      var params2 = {
        Bucket: this.bucket,
        MaxKeys: 1,
        Prefix: filepath
      };

      s3.listObjectsV2(params2, (err, data) => {
        if (err) {
          reject(new Exception("s3.listObjectsV2 error", err, params2));
          return;
        }

        logger.info("s3.listObjectsV2", "size", data.Contents.length, filepath);
        if (data.Contents.length < 1) {
          logger.info("didnt find object matching", filepath, data.Contents.length);
          resolve(null);
          return;
        }

        const content = data.Contents[0];

        const params1 = {
          Bucket: this.bucket,
          Key: filepath,
          ... (range && {
            Range: `bytes=${range.start}${range.end ? `-${range.end}` : ""}`
          })
        }

        s3.getObject(params1)
          .on('httpHeaders', function (statusCode, headers) {
            logger.info("s3.getObject", statusCode, headers);
            handleMeta && handleMeta(headers['content-type'], content.Size);

            resolve(this.response.httpResponse.createUnbufferedStream());
          })
          .on('complete', function () {
            logger.info("s3.getObject", "complete");
          })
          .on('error', function (err) {
            reject(new Exception("getObject", err, params1));
          })
          .send()

        // s3.getObject(params).createReadStream().pipe(response);
      });
    });

    return await promise;
  }

  public async delete(filepath: string): Promise<boolean> {

    const s3 = this.makeS3();

    const promise = new Promise<boolean>((resolve, reject) => {
      s3.deleteObject({
        "Bucket": this.bucket,
        "Key": filepath,
      }, function (err, data) {
        if (err) {
          reject(new Exception("s3 delete error", err, filepath));
        } else {
          logger.info("data removed", data);
          // CAUTION: always returns true; see https://stackoverflow.com/questions/30697746/why-does-s3-deleteobject-not-fail-when-the-specified-key-doesnt-exist
          resolve(data.DeleteMarker);
        }
      });
    });

    return await promise;
  }

  //Method is used to delete the folder from s3
  public async deleteFolder(folder: string): Promise<boolean> {
    const s3 = this.makeS3();

    var params = {
      Bucket: this.bucket,
      Prefix: `${folder}/`
    };

    const promise = new Promise<boolean>((resolve, reject) => {
      s3.listObjects(params, function (err, data) {
        if (err) {
          reject(new Exception("s3.listObjects error", err, params));
          return;
        }
        logger.info("s3.listObjects", data.Contents);
        if (data.Contents.length == 0) {
          resolve(true)
        }

        var deleteParams: any = { Bucket: this.bucket };
        deleteParams.Delete = { Objects: [] };

        data.Contents.forEach(function (content) {
          deleteParams.Delete.Objects.push({ Key: content.Key });
        });

        s3.deleteObjects(deleteParams, function (err, data) {
          if (err) {
            reject(new Exception("s3.deleteObjects error", err, deleteParams));
          } else {
            resolve(true);
          }
        });
      });
    });

    return await promise;
  }

  async listFolder(folder: string) {
    const key = `${folder}/`;
    const objects = await this.listObjects(this.makeS3(), {
      Bucket: this.bucket,
      Prefix: key
    });

        // remove key part in each Key; then remove the item which is key
    const names = objects.map(o => o.Key.replace(key, '')).filter(name => name);
    logger.info("listFolder", folder, names);
    return names;
  }

  async fileExists(filepath: string) {
    const objects = await this.listObjects(this.makeS3(), {
      Bucket: this.bucket,
      MaxKeys: 1,
      Prefix: filepath
    });

    logger.info("fileExists", filepath, objects.length);
    return objects.length > 0;
  }

  private async listObjects(s3, params): Promise<Array<any>> {

    const promise = new Promise<Array<any>>((resolve, reject) =>
      s3.listObjects(params, function (err, data) {
        if (err) {
          reject(new Exception("s3.listObjects error", err, params));
          return;
        }
        logger.info("s3.listObjects", data.Contents);
        resolve(data.Contents);
      }));

    return await promise;
  }

  private makeS3() {
      return new AWS.S3(this.config);
    }
}
