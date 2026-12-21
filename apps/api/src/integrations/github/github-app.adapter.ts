import { Injectable } from '@nestjs/common';
import { createGitHubAppJwt } from './github-crypto.util.js';

@Injectable()
export class GitHubAppAdapter {
  isConfigured(): boolean {
    return Boolean(process.env.GITHUB_APP_ID && process.env.GITHUB_APP_PRIVATE_KEY_BASE64);
  }

  getPrivateKeyPem(): string | null {
    const encoded = process.env.GITHUB_APP_PRIVATE_KEY_BASE64;
    if (!encoded) return null;
    return Buffer.from(encoded, 'base64').toString('utf8');
  }

  async getInstallationToken(externalInstallationId: string): Promise<string> {
    const appId = process.env.GITHUB_APP_ID;
    const pem = this.getPrivateKeyPem();
    if (!appId || !pem) {
      throw new Error('GitHub App credentials not configured');
    }

    const jwt = createGitHubAppJwt(appId, pem);
    const res = await fetch(
      `https://api.github.com/app/installations/${externalInstallationId}/access_tokens`,
      {
        method: 'POST',
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${jwt}`,
          'X-GitHub-Api-Version': '2022-11-28',
        },
      }
    );

    if (!res.ok) {
      throw new Error(`GitHub token request failed with HTTP ${res.status}`);
    }

    const data = (await res.json()) as { token: string };
    return data.token;
  }

  async fetchRepositoryMetadata(externalInstallationId: string, fullName: string) {
    const token = await this.getInstallationToken(externalInstallationId);
    const res = await fetch(`https://api.github.com/repos/${fullName}`, {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
      },
    });

    if (!res.ok) {
      const retryAfter = res.headers.get('retry-after');
      const rateRemaining = res.headers.get('x-ratelimit-remaining');
      throw new Error(
        `GitHub API HTTP ${res.status} (remaining=${rateRemaining ?? 'n/a'}, retryAfter=${retryAfter ?? 'n/a'})`
      );
    }

    return (await res.json()) as {
      id: number;
      full_name: string;
      default_branch: string;
      private: boolean;
      description: string | null;
    };
  }
}
