import { randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { hash, verify } from '@node-rs/argon2';
import { ARGON2ID_PARAMS } from '@jobjam/shared';

@Injectable()
export class PasswordService {
  private dummyHash: Promise<string> | undefined;

  // argon2id is the library default (asserted in unit tests); `Algorithm` is an ambient const enum.
  hash(password: string): Promise<string> {
    return hash(password, ARGON2ID_PARAMS);
  }

  verify(passwordHash: string, password: string): Promise<boolean> {
    return verify(passwordHash, password);
  }

  /** Burns the same CPU time as a real check, so response timing does not reveal unknown emails. */
  async verifyAgainstDummy(password: string): Promise<false> {
    this.dummyHash ??= this.hash(randomBytes(16).toString('hex'));
    await verify(await this.dummyHash, password);
    return false;
  }
}
