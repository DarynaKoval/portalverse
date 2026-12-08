import {
  BadGatewayException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";

type Resource = "character" | "episode" | "location";

type CacheEntry = {
  expiresAt: number;
  value: unknown;
};

@Injectable()
export class RickAndMortyService {
  private readonly apiUrl = "https://rickandmortyapi.com/api";
  private readonly logger = new Logger("RickAndMortyApi");
  // The show data almost never changes, so answers are kept for 30 minutes.
  private readonly cacheTtl = 30 * 60 * 1000;
  private readonly cache = new Map<string, CacheEntry>();
  private readonly pending = new Map<string, Promise<unknown>>();

  public async getPage(resource: Resource, query: Record<string, string>) {
    const params = new URLSearchParams(query);
    const queryString = params.toString();
    const url = `${this.apiUrl}/${resource}/${queryString ? `?${queryString}` : ""}`;
    return this.fetchCached(url);
  }

  public async getOne(resource: Resource, id: number) {
    return this.fetchCached(`${this.apiUrl}/${resource}/${id}`);
  }

  public async getMany(resource: Resource, ids: number[]) {
    const unique = [...new Set(ids)];
    const result = await this.fetchCached(
      `${this.apiUrl}/${resource}/${unique.join(",")}`,
    );
    // The public API returns an object (not an array) when only one id is asked
    return Array.isArray(result) ? result : [result];
  }

  private async fetchCached(url: string): Promise<unknown> {
    const now = Date.now();
    const cached = this.cache.get(url);

    if (cached && cached.expiresAt > now) return cached.value;
    if (cached) this.cache.delete(url);

    const pendingRequest = this.pending.get(url);
    if (pendingRequest) return pendingRequest;

    const request = this.fetchFromApi(url);
    this.pending.set(url, request);

    try {
      const value = await request;
      this.cache.set(url, {
        value,
        expiresAt: Date.now() + this.cacheTtl,
      });
      return value;
    } finally {
      this.pending.delete(url);
    }
  }

  // The public API sometimes answers "429 Too Many Requests" or times out when
  // many requests come quickly (infinite scroll, cast lists). We wait a bit and
  // try again (up to 4 attempts) instead of failing at once.
  // Requests to the public API go one after another with a small pause,
  // so we don't send a burst that the API answers with "429 Too Many Requests".
  private queue: Promise<unknown> = Promise.resolve();
  private readonly minGapMs = 250;

  private fetchFromApi(url: string): Promise<unknown> {
    const task = this.queue.then(async () => {
      try {
        return await this.fetchWithRetry(url);
      } finally {
        await this.sleep(this.minGapMs);
      }
    });
    this.queue = task.catch(() => undefined);
    return task;
  }

  private async fetchWithRetry(url: string): Promise<unknown> {
    const attempts = 4;

    for (let attempt = 1; attempt <= attempts; attempt++) {
      let response: Response;

      try {
        response = await fetch(url, {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(15_000),
        });
      } catch (error) {
        const log = attempt < attempts ? "debug" : "warn";
        this.logger[log](`Attempt ${attempt}: ${url} failed (${String(error)})`);
        if (attempt < attempts) {
          await this.sleep(700 * attempt);
          continue;
        }
        throw new BadGatewayException("Rick and Morty API is unavailable");
      }

      if (response.ok) return response.json();

      if (response.status === 404)
        throw new NotFoundException("Rick and Morty resource not found");

      // A single 429 that succeeds on the next try is normal, so we only
      // log it quietly (debug) and warn when the last attempt fails too.
      const log = attempt < attempts ? "debug" : "warn";
      this.logger[log](`Attempt ${attempt}: ${url} answered ${response.status}`);

      const retryable = response.status === 429 || response.status >= 500;
      if (retryable && attempt < attempts) {
        const retryAfter = Number(response.headers.get("retry-after"));
        await this.sleep(retryAfter > 0 ? retryAfter * 1000 : 1500 * attempt);
        continue;
      }

      if (response.status === 429)
        throw new ServiceUnavailableException(
          "Rick and Morty API rate limit reached. Please try again later.",
        );

      throw new BadGatewayException(`Rick and Morty API returned ${response.status}`);
    }

    throw new BadGatewayException("Rick and Morty API is unavailable");
  }

  private sleep(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
