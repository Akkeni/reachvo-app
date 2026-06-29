import IORedis from 'ioredis';

let _sharedConnection: IORedis | null = null;

const REDIS_CONFIG = {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
};

export function getRedisConnection(): IORedis {
  if (!_sharedConnection) {
    _sharedConnection = new IORedis(process.env.REDIS_URL!, REDIS_CONFIG);
    _sharedConnection.on('error', (err) => {
      // Log clean warning and prevent unhandled promise rejections / crashes
      console.warn('[Redis] Connection offline/error:', err.message);
    });
  }
  return _sharedConnection;
}

export function createDedicatedRedisConnection(): IORedis {
  const connection = new IORedis(process.env.REDIS_URL!, REDIS_CONFIG);
  connection.on('error', (err) => {
    console.warn('[Redis] Dedicated connection offline/error:', err.message);
  });
  return connection;
}
