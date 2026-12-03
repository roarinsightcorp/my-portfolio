// src/modules/identity/interfaces/refresh-token-payload.interface.ts

export interface RefreshTokenPayload {
  /**
   * User ID
   */
  sub: string;

  /**
   * Session ID
   */
  sid: string;

  /**
   * JWT ID
   */
  jti: string;

  /**
   * Issued At
   */
  iat?: number;

  /**
   * Expiration
   */
  exp?: number;

  /**
   * Issuer
   */
  iss?: string;

  /**
   * Audience
   */
  aud?: string;
}