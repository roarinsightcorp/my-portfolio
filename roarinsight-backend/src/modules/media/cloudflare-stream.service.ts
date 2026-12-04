import {
  BadGatewayException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface StreamResult<T> {
  success: boolean;
  result: T;
}

@Injectable()
export class CloudflareStreamService {
  constructor(private readonly config: ConfigService) {}

  async createPrivateUpload(name: string) {
    const result = await this.request<{ uid: string; uploadURL: string }>(
      '/stream/direct_upload',
      {
        method: 'POST',
        body: JSON.stringify({
          maxDurationSeconds: 7200,
          meta: { name: name.slice(0, 255) },
          requireSignedURLs: true,
        }),
      },
    );
    if (!result.uid || !result.uploadURL) {
      throw new BadGatewayException('Video upload could not be initialized.');
    }
    return { uid: result.uid, uploadUrl: result.uploadURL };
  }

  async createPlaybackToken(videoUid: string) {
    const expiresAt = Math.floor(Date.now() / 1000) + 300;
    const result = await this.request<{ token: string }>(
      `/stream/${encodeURIComponent(videoUid)}/token`,
      {
        method: 'POST',
        body: JSON.stringify({ exp: expiresAt }),
      },
    );
    const host = this.requireConfig('CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN');
    if (!/^[a-z0-9.-]+\.cloudflarestream\.com$/i.test(host)) {
      throw new ServiceUnavailableException(
        'Private video playback is not configured.',
      );
    }
    return {
      playbackUrl: `https://${host}/${encodeURIComponent(result.token)}/iframe`,
      expiresAt: new Date(expiresAt * 1000).toISOString(),
    };
  }

  private async request<T>(path: string, init: RequestInit): Promise<T> {
    const accountId = this.requireConfig('CLOUDFLARE_ACCOUNT_ID');
    const token = this.requireConfig('CLOUDFLARE_STREAM_API_TOKEN');
    let response: Response;
    try {
      response = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}${path}`,
        {
          ...init,
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        },
      );
    } catch {
      throw new BadGatewayException('Cloudflare Stream is unavailable.');
    }
    if (!response.ok) {
      throw new BadGatewayException('Cloudflare Stream request failed.');
    }
    const payload = (await response.json()) as StreamResult<T>;
    if (!payload.success || !payload.result) {
      throw new BadGatewayException('Cloudflare Stream request failed.');
    }
    return payload.result;
  }

  private requireConfig(key: string) {
    const value = this.config.get<string>(key)?.trim();
    if (!value) {
      throw new ServiceUnavailableException(
        'Private video delivery is not configured.',
      );
    }
    return value;
  }
}
