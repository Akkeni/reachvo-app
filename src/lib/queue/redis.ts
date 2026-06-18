import IORedis from 'ioredis';

let _sharedConnection: IORedis | null = null;

const REDIS_CONFIG = {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
};

export function getRedisConnection(): IORedis {
  if (!_sharedConnection) {
    _sharedConnection = new IORedis(process.env.REDIS_URL!, REDIS_CONFIG);
  }
  return _sharedConnection;
}

export function createDedicatedRedisConnection(): IORedis {
  return new IORedis(process.env.REDIS_URL!, REDIS_CONFIG);
}
