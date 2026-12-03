// src/modules/identity/identity.service.ts

import { Injectable } from '@nestjs/common';

@Injectable()
export class IdentityService {
  /**
   * Identity module health check.
   *
   * This service acts as the public entry point for the
   * Identity bounded context. Additional cross-domain
   * operations can be added here over time.
   */
  health() {
    return {
      module: 'identity',
      status: 'ready',
    };
  }
}