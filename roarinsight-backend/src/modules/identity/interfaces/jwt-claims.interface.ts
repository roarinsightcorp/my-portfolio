export interface JwtClaims {
    sub: string;

    jti: string;

    iss?: string;

    aud?: string;

    iat?: number;

    exp?: number;
}