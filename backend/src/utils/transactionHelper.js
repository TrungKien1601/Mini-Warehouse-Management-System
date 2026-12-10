const mongoose = require("mongoose");

const replSetSupportCache = new WeakMap();

async function supportsTransactions() {
  const client = mongoose.connection?.getClient?.();
  if (!client || !mongoose.connection?.db) {
    return false;
  }

  if (replSetSupportCache.has(client)) {
    return replSetSupportCache.get(client);
  }

  try {
    const hello = await mongoose.connection.db.admin().command({ hello: 1 });
    const supported = Boolean(hello.setName || hello.msg === "isdbgrid");
    replSetSupportCache.set(client, supported);
    return supported;
  } catch {
    replSetSupportCache.set(client, false);
    return false;
  }
}

/**
 * Execute multi-document writes inside a MongoDB ACID transaction when running on a
 * Replica Set / Mongos (e.g. MongoDB Atlas), and gracefully fall back to direct
 * execution on standalone MongoDB instances.
 */
async function runInTransaction(work) {
  const canTransact = await supportsTransactions();
  if (!canTransact) {
    return work(null);
  }

  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

function withSessionOption(session) {
  return session ? { session } : {};
}

module.exports = {
  supportsTransactions,
  runInTransaction,
  withSessionOption,
};
