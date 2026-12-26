import { MongoMemoryServer } from 'mongodb-memory-server-core';

// Set MONGOMS_SYSTEM_BINARY and MONGOMS_VERSION to use an installed mongod instead of a download.
export default async function setup(project) {
  const mongo = await MongoMemoryServer.create();
  project.provide('mongoUri', mongo.getUri());
  return () => mongo.stop();
}
