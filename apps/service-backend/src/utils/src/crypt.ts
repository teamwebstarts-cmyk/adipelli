import bcrypt from "bcryptjs";

class Crypt {
  private readonly salt: number;

  constructor(salt = 10) {
    this.salt = salt;
  }
  
  async encrypt(val: string): Promise<string> {
    return await bcrypt.hash(val, this.salt);
  }

  async compare(val1: string, val2: string): Promise<boolean> {
    return await bcrypt.compare(val1, val2);
  }
}

export default Crypt;
