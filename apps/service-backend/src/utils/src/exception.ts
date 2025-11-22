import * as util from "util";

/*
 |-------------------------------------------------------------------
 |  Exception.ts - App-specific Exception objects transferred across modules
 |-------------------------------------------------------------------
 */
export class Exception extends Error {
  private _type: Exception.Type;
  private _data: any[];

  constructor(message: string, type: Exception.Type, ...data: any[]);
  constructor(message: string, ...data: any[]);
  constructor(message: string, ...data: any[]) {
    super(message);

    let type = Exception.Type.InternalError;
    
    if (data.length > 0 && typeof data[0] === typeof type) {
      type = data.shift() as Exception.Type;
    }

    let name = Exception.Type[type] || `Exception_${type}`;
    this.name = name;

    this._type = type;
    this._data = data;
  }

  get type(): Exception.Type {
    return this._type;
  }
  get data(): any[] {
    return this._data;
  }

  toJson() {
    return util.format(this);
  }

  toString() {
    return `${super.toString()}(${this.name}, ${Exception.toString(
      this.data
    )})`;
  }

  [util.inspect.custom](depth: any, options: any) {
    return {
      error: this.name,
      message: this.message,
      type: this.type,
      stack: this.stack,
      data: this.data,
    };
  }

  private static toString(data: any): any {
    if (Array.isArray(data))
      return data.map((el: any) => Exception.toString(el));
    if (data == null) return "";
    try {
      return data.toString();
    } catch (e) {
      return data;
    }
  }
}

/**
 * Different exception types
 */
export namespace Exception {
  export enum Type {
    InvalidParam,
    AlreadyExists,
    InternalError,
    NotFound,
    AuthFailed,
    InvalidData,
    SessionConflict,
  }

  /**
   * Temporary bridge method, to convert Message to Exception
   * @throwable: usually Exception, Error
   */
  export function toException(throwable: any): Exception {
    if (throwable instanceof Exception) return throwable as Exception;

    return new Exception(
      "Non-Specific error",
      Exception.Type.InternalError,
      throwable
    );
  }

  /**
   * return root cause (either error or message)
   * (essentially, leaf node of the chain)
   */
  export function getRootCause(e: any) {
    let rc;
    browseException(e, (e: any) => {
      if (e instanceof Error) {
        rc = e;
      }
    });
    return rc;
  }

  /**
   * Browse through a cascade of Exception/Message's
   * Breadth-first navigation
   * @e: exception/message/any other error object to be browsed
   * @browser: to be called once for each item in the cascade;
   *      if it returns any truthy value, the browsing is
   * terminated and the truthy value is returned
   */
  export function browseException(e: any, browser: (e: any) => any) {
    function browseData(data: any): any {
      if (!data) return;
      if (!Array.isArray(data)) data = [data];
      for (let f of data) {
        let rc = browseException(f, browser);
        if (rc) return rc;
      }
    }

    if (e instanceof Exception) {
      let rc = browser(e as Exception);
      if (rc) return rc;
      return browseData(e.data);
    } else {
      // any other type including error
      return browser(e);
    }
  }

  /**
   * build description for any error, stringing together descriptions
   * @throwable: instance of Error or Exception or Message
   * @delim: delim to join with; defaults to '=>'
   * @returns concatenated description string
   */
  export function buildDescription(throwable: any, delim = "=>"): string {
    let s = "",
      d = "";
    Exception.browseException(throwable, (e) => {
      let msg;
      if (e instanceof Error) msg = (e as Error).message;
      else if (typeof e === "string") msg = e;
      if (msg) {
        s = `${msg}${d}${s}`;
        d = delim;
      }
    });
    return s;
  }
}
